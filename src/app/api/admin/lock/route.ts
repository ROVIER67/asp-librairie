// POST /api/admin/lock : referme l'administration sur cet appareil.
import { NextResponse } from 'next/server'
import { ADMIN_COOKIE } from '@/lib/admin'

export async function POST() {
  const res = NextResponse.json({ ok: true })
  res.cookies.set(ADMIN_COOKIE, '', { httpOnly: true, secure: process.env.NODE_ENV === 'production', sameSite: 'strict', path: '/', maxAge: 0 })
  return res
}
