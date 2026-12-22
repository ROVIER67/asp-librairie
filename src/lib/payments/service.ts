// =====================================================================
// Orchestration des paiements (indépendante du fournisseur).
// =====================================================================
import 'server-only'
import { getRepo } from '../data/repo'
import { mockProvider } from './mock'
import { notchpayProvider } from './notchpay'
import { fapshiProvider } from './fapshi'
import { chariowProvider } from './chariow'
import type { PaymentProvider } from './provider'
import { canStillBePaid } from './recheck'
import type { Operator, Payment, Plan, UserPass } from '../types'

const providers: Record<string, PaymentProvider> = { mock: mockProvider, notchpay: notchpayProvider, fapshi: fapshiProvider, chariow: chariowProvider }

export function getProvider(name = process.env.PAYMENT_PROVIDER ?? 'mock'): PaymentProvider {
  const p = providers[name]
  if (!p) throw new Error(`Fournisseur de paiement inconnu : ${name}`)
  return p
}

/** Un paiement « pending » plus vieux que ce délai passe en « expired ». */
export const PAYMENT_TTL_MS = 30 * 60_000

export async function startPayment(input: {
  userId: string; plan: Plan; phone: string; operator: Operator; idempotencyKey: string; locale?: string; provider?: string
}): Promise<{ payment: Payment; checkoutUrl?: string }> {
  const repo = await getRepo()

  // Double clic / renvoi réseau : on renvoie le même paiement
  const existing = await repo.findPaymentByIdempotencyKey(input.idempotencyKey)
  if (existing) {
    if (existing.userId !== input.userId) throw new Error('idempotency key reused')
    return { payment: existing }
  }

  const provider = getProvider(input.provider)
  const payment = await repo.createPayment({
    userId: input.userId, planId: input.plan.id, amountXaf: input.plan.priceXaf, provider: provider.name,
    operator: input.operator, payerPhone: input.phone, idempotencyKey: input.idempotencyKey,
  })

  const appUrl = process.env.APP_URL ?? 'http://localhost:3000'
  const locale = input.locale === 'en' ? 'en' : 'fr'
  try {
    const r = await provider.initiate(payment, {
      plan: input.plan,
      callbackUrl: `${appUrl}/api/webhooks/${provider.name}`,
      returnUrl: `${appUrl}/${locale}/abonnement?paiement=${payment.id}`,
    })
    if (r.status === 'failed') console.error('[payments] initiate refusé', r.message)
    const updated = await repo.updatePayment(payment.id, {
      providerTxId: r.providerTxId || null,
      status: r.status,
      failureReason: r.status === 'failed' ? 'initiation_failed' : null,
    })
    return { payment: updated, checkoutUrl: r.status === 'pending' ? r.checkoutUrl : undefined }
  } catch (e) {
    console.error('[payments] initiate', e)
    return { payment: await repo.updatePayment(payment.id, { status: 'failed', failureReason: 'provider_unreachable' }) }
  }
}

/**
 * Re-vérifie un paiement auprès de l'agrégateur et applique le résultat.
 * Appelée par : le webhook, l'écran d'attente (polling) et la tâche planifiée.
 * Sans effet sur un paiement finalisé, sauf si l'élève peut encore le régler (canStillBePaid).
 */
export async function refreshPayment(payment: Payment): Promise<{ payment: Payment; pass: UserPass | null }> {
  const repo = await getRepo()
  if (payment.status !== 'pending' && !canStillBePaid(payment)) return { payment, pass: null }

  let result
  try {
    result = await getProvider(payment.provider).verify(payment)
  } catch (e) {
    console.error('[payments] verify', e)
    return { payment, pass: null } // on réessaiera plus tard
  }

  if (result.status === 'success') {
    if (result.amountXaf !== undefined && result.amountXaf < payment.amountXaf) {
      const p = await repo.updatePayment(payment.id, { status: 'failed', failureReason: 'amount_mismatch' })
      return { payment: p, pass: null }
    }
    const pass = await repo.activatePassFromPayment(payment.id)
    return { payment: (await repo.getPayment(payment.id))!, pass }
  }

  if (result.status === 'failed') {
    return { payment: await repo.updatePayment(payment.id, { status: 'failed', failureReason: result.reason ?? 'declined' }), pass: null }
  }

  if (payment.status !== 'pending') return { payment, pass: null }
  if (Date.now() - new Date(payment.createdAt).getTime() > PAYMENT_TTL_MS) {
    return { payment: await repo.updatePayment(payment.id, { status: 'expired' }), pass: null }
  }
  return { payment, pass: null }
}
