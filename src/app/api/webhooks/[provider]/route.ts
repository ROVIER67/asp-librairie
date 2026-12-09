// POST /api/webhooks/:provider : confirmation envoyée par l'agrégateur.
// 1. journalise l'événement (rejeu ignoré)  2. vérifie la signature
// 3. re-vérifie le paiement de serveur à serveur  4. active le pass (idempotent)
import { NextResponse } from 'next/server'
import { getRepo } from '@/lib/data/repo'
import { getProvider, refreshPayment } from '@/lib/payments/service'

export async function POST(req: Request, ctx: { params: Promise<{ provider: string }> }) {
  const { provider: name } = await ctx.params
  let provider
  try { provider = getProvider(name) } catch { return NextResponse.json({ error: 'unknown_provider' }, { status: 404 }) }

  const raw = await req.text()
  let event
  try { event = await provider.parseWebhook(raw, req.headers) } catch { return NextResponse.json({ error: 'bad_payload' }, { status: 400 }) }

  const repo = await getRepo()
  const payment = event.providerTxId ? await repo.findPaymentByProviderTx(provider.name, event.providerTxId) : null
  const fresh = await repo.recordPaymentEvent({
    provider: provider.name, providerEventId: event.eventId, paymentId: payment?.id ?? null,
    signatureValid: event.signatureValid, payload: event.payload,
  })
  if (!event.signatureValid) return NextResponse.json({ error: 'invalid_signature' }, { status: 401 })
  if (!fresh) return NextResponse.json({ ok: true, duplicate: true })
  if (!payment) return NextResponse.json({ ok: true, ignored: 'unknown_payment' })

  const { payment: updated } = await refreshPayment(payment)
  return NextResponse.json({ ok: true, status: updated.status })
}
