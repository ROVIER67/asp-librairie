// =====================================================================
// Adaptateur NotchPay (agrégateur camerounais : Orange Money + MTN MoMo).
//
// ⚠️ À VÉRIFIER avant la mise en production avec la documentation officielle
//    (developer.notchpay.co) et le bac à sable NotchPay : chemins, noms de
//    champs, valeurs de « channel », statuts et en-tête de signature. Cet
//    adaptateur suit le schéma habituel de leur API mais n'a pas été testé
//    contre un compte réel.
//
// La sécurité ne repose PAS sur le webhook : quel que soit son contenu, on
// rappelle verify() de serveur à serveur avant d'activer un pass.
// =====================================================================
import { createHmac, timingSafeEqual } from 'node:crypto'
import type { PaymentProvider, VerifyResult } from './provider'

const BASE_URL = 'https://api.notchpay.co'

function headers() {
  const key = process.env.NOTCHPAY_PUBLIC_KEY
  if (!key) throw new Error('NOTCHPAY_PUBLIC_KEY manquant')
  return { Authorization: key, Accept: 'application/json', 'Content-Type': 'application/json' }
}

async function call<T>(path: string, init: RequestInit): Promise<T> {
  const res = await fetch(`${BASE_URL}${path}`, { ...init, headers: headers(), cache: 'no-store', signal: AbortSignal.timeout(15_000) })
  const body = await res.json().catch(() => ({}))
  if (!res.ok) throw new Error(`NotchPay ${res.status}: ${JSON.stringify(body).slice(0, 300)}`)
  return body as T
}

// Correspondance des statuts NotchPay (à confirmer) → statuts internes
const STATUS: Record<string, VerifyResult['status']> = {
  complete: 'success', completed: 'success', success: 'success',
  pending: 'pending', processing: 'pending',
  failed: 'failed', canceled: 'failed', cancelled: 'failed', expired: 'failed', rejected: 'failed',
}

export const notchpayProvider: PaymentProvider = {
  name: 'notchpay',

  async initiate(payment, { plan, callbackUrl }) {
    // 1) Création de la transaction : notre id de paiement sert de référence
    const init = await call<{ transaction?: { reference?: string } }>('/payments', {
      method: 'POST',
      body: JSON.stringify({
        amount: payment.amountXaf,
        currency: 'XAF',
        phone: payment.payerPhone,
        reference: payment.id,
        description: `ReussirTonExamenMax : ${plan.nameFr}`,
        callback: callbackUrl,
      }),
    })
    const reference = init.transaction?.reference ?? payment.id

    // 2) Débit direct du compte Mobile Money (demande de validation sur le téléphone)
    try {
      await call(`/payments/${encodeURIComponent(reference)}`, {
        method: 'POST',
        body: JSON.stringify({
          channel: payment.operator === 'orange' ? 'cm.orange' : 'cm.mtn',
          data: { phone: payment.payerPhone },
        }),
      })
    } catch (e) {
      return { providerTxId: reference, status: 'failed', message: (e as Error).message }
    }
    return { providerTxId: reference, status: 'pending' }
  },

  async verify(payment) {
    if (!payment.providerTxId) return { status: 'pending' }
    const r = await call<{ transaction?: { status?: string; amount?: number } }>(
      `/payments/${encodeURIComponent(payment.providerTxId)}`, { method: 'GET' })
    const status = STATUS[(r.transaction?.status ?? '').toLowerCase()] ?? 'pending'
    return { status, amountXaf: r.transaction?.amount, reason: status === 'failed' ? r.transaction?.status : undefined }
  },

  async parseWebhook(rawBody, hdrs) {
    const hashKey = process.env.NOTCHPAY_HASH_KEY ?? ''
    const received = hdrs.get('x-notch-signature') ?? ''
    const expected = createHmac('sha256', hashKey).update(rawBody).digest('hex')
    const signatureValid = !!hashKey && received.length === expected.length
      && timingSafeEqual(Buffer.from(received), Buffer.from(expected))

    const payload = JSON.parse(rawBody) as { id?: string; event?: string; data?: { reference?: string; id?: string } }
    const providerTxId = payload.data?.reference ?? null
    return { eventId: payload.id ?? `${payload.event}:${providerTxId}`, providerTxId, signatureValid, payload }
  },
}
