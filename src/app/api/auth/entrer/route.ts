// POST /api/auth/entrer : entrée par numéro seul (crée le compte si besoin).
import { NextResponse } from 'next/server'
import { handler, jsonError, readJson } from '@/lib/api'
import { normalizeCameroonPhone } from '@/lib/phone'
import { enterWithPhone } from '@/lib/auth/phone-entry'

export const POST = handler(async (req: Request) => {
  const body = await readJson<{ phone?: string; code?: string }>(req)
  const phone = normalizeCameroonPhone(body.phone ?? '')
  if (!phone) return jsonError('invalid_phone', 400)
  const code = (body.code ?? '').replace(/\s/g, '')
  if (code && !/^\d{6}$/.test(code)) return jsonError('invalid_code', 400)
  const r = await enterWithPhone(phone, code || undefined)
  if (r.ok) return NextResponse.json({ user: r.user, created: r.created })
  if (r.error === 'need_password' || r.error === 'need_code') return NextResponse.json({ error: r.error }, { status: 200 })
  await new Promise((res) => setTimeout(res, 800))
  return jsonError(r.error, r.error === 'server_error' ? 500 : r.error === 'too_many_attempts' ? 429 : 400)
})
