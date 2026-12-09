// =====================================================================
// Interface commune aux agrégateurs Mobile Money.
// Pour ajouter un fournisseur (CinetPay, Campay, Monetbil…) : implémenter
// cette interface et l'enregistrer dans getProvider().
// =====================================================================
import type { Payment, Plan } from '../types'

export interface InitiateResult {
  providerTxId: string
  status: 'pending' | 'failed'
  message?: string
  /** Page de paiement hébergée (Fapshi) vers laquelle rediriger l'élève. */
  checkoutUrl?: string
}

export interface VerifyResult {
  status: 'success' | 'pending' | 'failed'
  /** Montant réellement payé selon l'agrégateur (contrôlé avant activation). */
  amountXaf?: number
  reason?: string
}

export interface WebhookEvent {
  /** Identifiant unique de l'événement (sert à ignorer les rejeux). */
  eventId: string
  providerTxId: string | null
  signatureValid: boolean
  payload: unknown
}

export interface PaymentProvider {
  readonly name: string
  /** Déclenche la demande de paiement (sur le téléphone ou via une page hébergée). */
  initiate(payment: Payment, ctx: { plan: Plan; callbackUrl: string; returnUrl: string }): Promise<InitiateResult>
  /** Interroge l'agrégateur de serveur à serveur : SEULE source de vérité. */
  verify(payment: Payment): Promise<VerifyResult>
  /** Lit et authentifie un webhook (corps brut + en-têtes). */
  parseWebhook(rawBody: string, headers: Headers): Promise<WebhookEvent>
}
