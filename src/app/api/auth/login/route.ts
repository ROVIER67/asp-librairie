import { NextResponse } from 'next/server'
import { handler, jsonError, readJson } from '@/lib/api'
import { signIn } from '@/lib/auth/session'
import { normalizeCameroonPhone } from '@/lib/phone'

export const POST = handler(async (req: Request) => {
  const body = await readJson<{ phone?: string; password?: string }>(req)
  const phone = normalizeCameroonPhone(body.phone ?? '')
  if (!phone || !body.password) return jsonError('invalid_credentials', 401)
  const r = await signIn({ phone, password: body.password })
  return r.ok ? NextResponse.json({ user: r.user }) : jsonError(r.error, 401)
})
