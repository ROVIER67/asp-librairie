// =====================================================================
// Adaptateur Fapshi (agrégateur camerounais : MTN MoMo + Orange Money).
// Même schéma que les autres applications d'African Scientific Publisher :
//   1) POST /initiate-pay        → lien de paiement Fapshi + transId
//   2) l'élève paie sur la page Fapshi, puis revient sur /abonnement
//   3) webhook { transId, status } → on re-vérifie TOUJOURS par
//      GET /payment-status/{transId} (le webhook n'est pas signé).
// Variables : FAPSHI_APIUSER, FAPSHI_APIKEY, FAPSHI_BASE (facultatif,
// https://sandbox.fapshi.com pour les tests).
// =====================================================================
import type { PaymentProvider, VerifyResult } from './provider'

const base = () => process.env.FAPSHI_BASE ?? 'https://live.fapshi.com'

function headers() {
  const apiuser = process.env.FAPSHI_APIUSER
  const apikey = process.env.FAPSHI_APIKEY
  if (!apiuser || !apikey) throw new Error('FAPSHI_APIUSER / FAPSHI_APIKEY manquants')
  return { apiuser, apikey, Accept: 'application/json', 'Content-Type': 'application/json' }
}

async function call<T>(path: string, init: RequestInit): Promise<T> {
  const res = await fetch(`${base()}${path}`, { ...init, headers: headers(), cache: 'no-store', signal: AbortSignal.timeout(15_000) })
  const body = await res.json().catch(() => ({}))
  if (!res.ok) throw new Error(`Fapshi ${res.status}: ${String((body as { message?: string }).message ?? '').slice(0, 200)}`)
  return body as T
}

export const FAPSHI_STATUS: Record<string, VerifyResult['status']> = {
  SUCCESSFUL: 'success',
  FAILED: 'failed',
  EXPIRED: 'failed',
  CREATED: 'pending',
  PENDING: 'pending',
}

export const fapshiProvider: PaymentProvider = {
  name: 'fapshi',

  async initiate(payment, { plan, returnUrl }) {
    try {
      const r = await call<{ link?: string; transId?: string }>('/initiate-pay', {
        method: 'POST',
        body: JSON.stringify({
          amount: payment.amountXaf,
          // Beaucoup d'élèves n'ont pas d'e-mail : une adresse fournie ici évite que la page
          // Fapshi la demande (champ facultatif, doc initiate-pay). L'élève ne donne que son numéro.
          email: process.env.FAPSHI_PAYER_EMAIL || 'eleves@examens.asp-editions-africa.com',
          redirectUrl: returnUrl,
          userId: payment.userId,
          externalId: payment.id,
          message: `ReussirTonExamenMax : ${plan.nameFr}`,
        }),
      })
      if (!r.link || !r.transId) return { providerTxId: '', status: 'failed', message: 'fapshi_no_link' }
      return { providerTxId: r.transId, status: 'pending', checkoutUrl: r.link }
    } catch (e) {
      return { providerTxId: '', status: 'failed', message: (e as Error).message }
    }
  },

  async verify(payment) {
    if (!payment.providerTxId) return { status: 'pending' }
    const r = await call<{ status?: string; amount?: number; externalId?: string }>(
      `/payment-status/${encodeURIComponent(payment.providerTxId)}`, { method: 'GET' })
    // Le transId doit bien correspondre à CE paiement
    if (r.externalId && r.externalId !== payment.id) return { status: 'failed', reason: 'reference_mismatch' }
    const raw = (r.status ?? '').toUpperCase()
    const status = FAPSHI_STATUS[raw] ?? 'pending'
    return { status, amountXaf: typeof r.amount === 'number' ? r.amount : undefined, reason: status === 'failed' ? raw.toLowerCase() : undefined }
  },

  async parseWebhook(rawBody) {
    const payload = JSON.parse(rawBody) as { transId?: string; status?: string }
    const providerTxId = payload.transId ?? null
    // Webhook non signé : on l'accepte comme simple « signal », la décision
    // vient de verify(). L'id inclut le statut pour ne pas écarter une mise
    // à jour légitime (CREATED → SUCCESSFUL) comme un rejeu.
    return { eventId: `fapshi:${providerTxId}:${payload.status ?? ''}`, providerTxId, signatureValid: true, payload }
  },
}
