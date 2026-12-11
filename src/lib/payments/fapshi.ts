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

class FapshiError extends Error {
  constructor(readonly status: number, message: string) { super(message) }
}

async function call<T>(path: string, init: RequestInit): Promise<T> {
  const res = await fetch(`${base()}${path}`, { ...init, headers: headers(), cache: 'no-store', signal: AbortSignal.timeout(15_000) })
  const body = await res.json().catch(() => ({}))
  if (!res.ok) throw new FapshiError(res.status, `Fapshi ${res.status}: ${String((body as { message?: string }).message ?? '').slice(0, 200)}`)
  return body as T
}

/** 6XXXXXXXX à partir de +2376XXXXXXXX. */
const localPhone = (p: string) => p.replace(/\D/g, '').replace(/^237(?=6\d{8}$)/, '')

/**
 * Paiement direct (« direct-pay ») : la demande part sur le téléphone de l'élève,
 * sans passer par la page Fapshi (en anglais, avec un champ e-mail).
 * Fapshi le bloque par défaut en mode live tant qu'il n'a pas été activé par leur support.
 * Renvoie null si Fapshi refuse AVANT d'envoyer la demande (4xx) : on passe alors à la page Fapshi.
 */
async function tryDirectPay(payment: Parameters<PaymentProvider['initiate']>[0], message: string): Promise<{ transId: string } | null> {
  if (process.env.FAPSHI_DIRECT_PAY === '0') return null
  try {
    const r = await call<{ transId?: string }>('/direct-pay', {
      method: 'POST',
      body: JSON.stringify({
        amount: payment.amountXaf,
        phone: localPhone(payment.payerPhone),
        ...(payment.operator ? { medium: payment.operator === 'orange' ? 'orange money' : 'mobile money' } : {}),
        userId: payment.userId,
        externalId: payment.id,
        message,
      }),
    })
    return r.transId ? { transId: r.transId } : null
  } catch (e) {
    // 4xx = refus net (direct-pay pas encore activé, numéro refusé…) : aucune demande envoyée.
    if (e instanceof FapshiError && e.status >= 400 && e.status < 500) {
      console.warn('FAPSHI_DIRECT_PAY_REFUS', e.message)
      return null
    }
    throw e // délai dépassé ou 5xx : on ne relance pas, pour ne jamais faire payer deux fois
  }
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
      const direct = await tryDirectPay(payment, `ReussirTonExamenMax : ${plan.nameFr}`)
      if (direct) return { providerTxId: direct.transId, status: 'pending' }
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
