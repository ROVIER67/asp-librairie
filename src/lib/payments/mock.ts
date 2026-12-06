// =====================================================================
// Fournisseur SIMULÉ, pour développer et faire des démos sans argent réel.
// • Le paiement est confirmé automatiquement ~5 s après la demande.
// • Un numéro qui se termine par 000 simule un REFUS (solde insuffisant).
// =====================================================================
import { createHmac, randomUUID } from 'node:crypto'
import type { PaymentProvider } from './provider'

const CONFIRM_AFTER_MS = 5_000
const sign = (body: string) => createHmac('sha256', process.env.SESSION_SECRET ?? 'dev-secret-a-changer').update(body).digest('hex')

export const mockProvider: PaymentProvider = {
  name: 'mock',

  async initiate() {
    return { providerTxId: `mock_${randomUUID()}`, status: 'pending' }
  },

  async verify(payment) {
    if (Date.now() - new Date(payment.createdAt).getTime() < CONFIRM_AFTER_MS) return { status: 'pending' }
    if (payment.payerPhone.endsWith('000')) return { status: 'failed', reason: 'Solde insuffisant (simulation)' }
    return { status: 'success', amountXaf: payment.amountXaf }
  },

  async parseWebhook(rawBody, headers) {
    const payload = JSON.parse(rawBody) as { eventId?: string; reference?: string }
    return {
      eventId: payload.eventId ?? randomUUID(),
      providerTxId: payload.reference ?? null,
      signatureValid: headers.get('x-mock-signature') === sign(rawBody),
      payload,
    }
  },
}
