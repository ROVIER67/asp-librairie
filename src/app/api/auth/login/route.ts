import { NextResponse } from 'next/server'
import { handler, jsonError, readJson } from '@/lib/api'
import { signIn } from '@/lib/auth/session'
import { normalizeCameroonPhone } from '@/lib/phone'

export const POST = handler(async (req: Request) => {
  const body = await readJson<{ phone?: string; password?: string; replaceDevice?: boolean | string }>(req)
  const phone = normalizeCameroonPhone(body.phone ?? '')
  if (!phone || !body.password) return jsonError('invalid_credentials', 401)
  const r = await signIn({ phone, password: body.password, replaceDevice: body.replaceDevice === true || body.replaceDevice === 'true' })
  if (r.ok) return NextResponse.json({ user: r.user })
  if (r.error === 'device_limit') return NextResponse.json(r, { status: 403 })
  return jsonError(r.error, 401)
})
