// GET /api/payments/:id : statut du paiement (interrogé toutes les 3 s par l'écran d'attente).
// Si le paiement est encore en attente, on re-vérifie auprès de l'agrégateur
// (au cas où le webhook serait en retard ou perdu).
import { NextResponse } from 'next/server'
import { handler, jsonError, requireUser } from '@/lib/api'
import { getRepo } from '@/lib/data/repo'
import { refreshPayment } from '@/lib/payments/service'

export const GET = handler(async (_req: Request, ctx: { params: Promise<{ id: string }> }) => {
  const user = await requireUser()
  const { id } = await ctx.params
  const repo = await getRepo()
  const found = await repo.getPayment(id)
  if (!found || found.userId !== user.id) return jsonError('payment_not_found', 404)

  const { payment } = await refreshPayment(found)
  const passes = payment.status === 'success' ? await repo.getActivePasses(user.id) : []
  const pass = passes.find((p) => p.paymentId === payment.id) ?? null
  return NextResponse.json({ id: payment.id, status: payment.status, failureReason: payment.failureReason, passEndsAt: pass?.endsAt ?? null })
})
