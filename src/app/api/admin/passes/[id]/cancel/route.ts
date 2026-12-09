// POST /api/admin/passes/:id/cancel : annule un pass offert (jamais un pass payé).
import { NextResponse } from 'next/server'
import { getAdminUser, isAdminUnlocked } from '@/lib/admin'
import { getRepo } from '@/lib/data/repo'

export async function POST(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  const admin = await getAdminUser()
  if (!admin) return NextResponse.json({ error: 'not_found' }, { status: 404 })
  if (!(await isAdminUnlocked(admin.id))) return NextResponse.json({ error: 'locked' }, { status: 403 })
  const { id } = await params
  if (!/^[0-9a-f-]{36}$/i.test(id)) return NextResponse.json({ error: 'bad_request' }, { status: 400 })
  const ok = await (await getRepo()).cancelGiftedPass(id)
  return ok ? NextResponse.json({ ok: true }) : NextResponse.json({ error: 'not_found' }, { status: 404 })
}
