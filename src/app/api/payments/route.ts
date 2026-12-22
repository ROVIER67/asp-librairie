// POST /api/payments : initie un paiement Mobile Money pour un pass.
import { NextResponse } from 'next/server'
import { handler, jsonError, readJson, requireUser } from '@/lib/api'
import { getRepo } from '@/lib/data/repo'
import { startPayment } from '@/lib/payments/service'
import { normalizeCameroonPhone } from '@/lib/phone'

export const POST = handler(async (req: Request) => {
  const user = await requireUser()
  const body = await readJson<{ planId?: string; phone?: string; operator?: string; idempotencyKey?: string; locale?: string; via?: string }>(req)

  const plan = body.planId ? await (await getRepo()).getPlan(body.planId) : null
  if (!plan) return jsonError('plan_not_found', 404)
  const phone = normalizeCameroonPhone(body.phone ?? '')
  if (!phone) return jsonError('invalid_phone', 400)
  if (body.operator !== 'orange' && body.operator !== 'mtn') return jsonError('invalid_operator', 400)
  const key = String(body.idempotencyKey ?? '')
  if (key.length < 16 || key.length > 100) return jsonError('invalid_idempotency_key', 400)

  // « Payer autrement » : 2e moyen, proposé seulement quand Fapshi est le moyen principal
  const provider = body.via === 'chariow' && process.env.PAYMENT_PROVIDER === 'fapshi' ? 'chariow' : undefined
  const { payment, checkoutUrl } = await startPayment({ userId: user.id, plan, phone, operator: body.operator, idempotencyKey: `${user.id}:${key}`, locale: body.locale, provider })
  return NextResponse.json({ id: payment.id, status: payment.status, failureReason: payment.failureReason, checkoutUrl: checkoutUrl ?? null }, { status: 201 })
})
