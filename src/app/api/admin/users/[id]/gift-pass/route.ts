// POST /api/admin/users/:id/gift-pass {planId, note} : offre un pass sans paiement
// (test pilote, partenaires). Il ne compte pas dans les ventes.
import { NextResponse } from 'next/server'
import { getAdminUser, isAdminUnlocked } from '@/lib/admin'
import { getRepo } from '@/lib/data/repo'

export async function POST(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const admin = await getAdminUser()
  if (!admin) return NextResponse.json({ error: 'not_found' }, { status: 404 })
  if (!(await isAdminUnlocked(admin.id))) return NextResponse.json({ error: 'locked' }, { status: 403 })
  const { id } = await params
  const body = (await req.json().catch(() => ({}))) as { planId?: unknown; note?: unknown }
  if (!/^[0-9a-f-]{36}$/i.test(id) || typeof body.planId !== 'string') return NextResponse.json({ error: 'bad_request' }, { status: 400 })
  const note = typeof body.note === 'string' && body.note.trim() ? body.note.trim().slice(0, 120) : null

  const repo = await getRepo()
  const [profile, plan] = await Promise.all([repo.getProfile(id), repo.getPlan(body.planId)])
  if (!profile || !plan) return NextResponse.json({ error: 'not_found' }, { status: 404 })
  const pass = await repo.grantPass({ userId: id, planId: plan.id, grantedBy: admin.id, note })
  return NextResponse.json({ endsAt: pass.endsAt, planName: plan.nameFr }, { headers: { 'Cache-Control': 'no-store' } })
}
