// POST /api/admin/unlock : vérifie le mot de passe d'administration.
import { NextResponse } from 'next/server'
import {
  ADMIN_COOKIE, ADMIN_UNLOCK_SECONDS, adminLockedOut, adminUnlockToken, checkAdminPassword,
  clearAdminFailures, getAdminUser, recordAdminFailure,
} from '@/lib/admin'

export async function POST(req: Request) {
  const user = await getAdminUser()
  if (!user) return NextResponse.json({ error: 'not_found' }, { status: 404 })
  if (adminLockedOut(user.id)) return NextResponse.json({ error: 'locked' }, { status: 429 })

  const body = await req.json().catch(() => ({})) as { password?: unknown }
  const password = typeof body.password === 'string' ? body.password : ''
  if (!checkAdminPassword(password)) {
    recordAdminFailure(user.id)
    await new Promise((r) => setTimeout(r, 1000)) // ralentit les essais
    return NextResponse.json({ error: adminLockedOut(user.id) ? 'locked' : 'wrong_password' }, { status: 401 })
  }
  clearAdminFailures(user.id)
  const res = NextResponse.json({ ok: true })
  res.cookies.set(ADMIN_COOKIE, adminUnlockToken(user.id), {
    httpOnly: true, secure: process.env.NODE_ENV === 'production', sameSite: 'strict', path: '/', maxAge: ADMIN_UNLOCK_SECONDS,
  })
  return res
}
