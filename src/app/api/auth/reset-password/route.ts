// POST /api/auth/reset-password : nouveau mot de passe avec le code reçu du support.
import { NextResponse } from 'next/server'
import { handler, jsonError, readJson } from '@/lib/api'
import { normalizeCameroonPhone } from '@/lib/phone'
import { resetPasswordWithCode } from '@/lib/auth/password-reset'

export const POST = handler(async (req: Request) => {
  const body = await readJson<{ phone?: string; code?: string; password?: string }>(req)
  const phone = normalizeCameroonPhone(body.phone ?? '')
  if (!phone) return jsonError('invalid_phone', 400)
  const code = (body.code ?? '').replace(/\s/g, '')
  if (!/^\d{6}$/.test(code)) return jsonError('invalid_code', 400)
  if ((body.password ?? '').length < 6) return jsonError('weak_password', 400)

  const r = await resetPasswordWithCode(phone, code, body.password!)
  if (r.ok) return NextResponse.json({ ok: true })
  await new Promise((res) => setTimeout(res, 800)) // ralentit les essais
  return jsonError(r.error, r.error === 'server_error' ? 500 : r.error === 'too_many_attempts' ? 429 : 400)
})
