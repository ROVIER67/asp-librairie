// POST /api/admin/users/:id/reset-code : génère un code de réinitialisation du mot de passe
// (à envoyer à l'élève sur WhatsApp après avoir vérifié que la demande vient de son numéro).
import { NextResponse } from 'next/server'
import { getAdminUser, isAdminUnlocked } from '@/lib/admin'
import { getRepo } from '@/lib/data/repo'
import { issueResetCode } from '@/lib/auth/password-reset'

export async function POST(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  const admin = await getAdminUser()
  if (!admin) return NextResponse.json({ error: 'not_found' }, { status: 404 })
  if (!(await isAdminUnlocked(admin.id))) return NextResponse.json({ error: 'locked' }, { status: 403 })
  const { id } = await params
  if (!/^[0-9a-f-]{36}$/i.test(id)) return NextResponse.json({ error: 'bad_request' }, { status: 400 })
  const profile = await (await getRepo()).getProfile(id)
  if (!profile) return NextResponse.json({ error: 'not_found' }, { status: 404 })
  const { code, expiresAt } = await issueResetCode(id)
  return NextResponse.json({ code, expiresAt, phone: profile.phone, fullName: profile.fullName }, { headers: { 'Cache-Control': 'no-store' } })
}
