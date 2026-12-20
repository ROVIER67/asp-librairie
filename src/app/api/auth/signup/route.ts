import { NextResponse } from 'next/server'
import { handler, jsonError, readJson } from '@/lib/api'
import { signUp } from '@/lib/auth/session'
import { normalizeCameroonPhone } from '@/lib/phone'

export const POST = handler(async (req: Request) => {
  const body = await readJson<{ phone?: string; password?: string; fullName?: string }>(req)
  const phone = normalizeCameroonPhone(body.phone ?? '')
  if (!phone) return jsonError('invalid_phone', 400)
  if ((body.password ?? '').length < 6) return jsonError('weak_password', 400)
  const fullName = (body.fullName ?? '').trim().slice(0, 80)
  if (fullName.length < 2) return jsonError('missing_name', 400)

  const r = await signUp({ phone, password: body.password!, fullName })
  return r.ok ? NextResponse.json({ user: r.user }) : jsonError(r.error, r.error === 'phone_taken' ? 409 : 500)
})
