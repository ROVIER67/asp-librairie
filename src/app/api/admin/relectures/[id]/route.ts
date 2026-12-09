// POST /api/admin/relectures/:id : décision de l'administrateur sur une relecture
// (accepted = à reporter dans le sujet, rejected = écartée, applied = reportée, pending = à revoir).
import { NextResponse } from 'next/server'
import { getAdminUser, isAdminUnlocked } from '@/lib/admin'
import { getRepo } from '@/lib/data/repo'
import type { SujetReviewStatus } from '@/lib/types'

const STATUSES: SujetReviewStatus[] = ['pending', 'accepted', 'rejected', 'applied']

export async function POST(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const user = await getAdminUser()
  if (!user) return NextResponse.json({ error: 'not_found' }, { status: 404 })
  if (!(await isAdminUnlocked(user.id))) return NextResponse.json({ error: 'locked' }, { status: 403 })
  const { id } = await params
  const body = await req.json().catch(() => ({})) as { status?: unknown }
  const status = STATUSES.find((s) => s === body.status)
  if (!status || !/^[0-9a-f-]{36}$/i.test(id)) return NextResponse.json({ error: 'bad_request' }, { status: 400 })
  const ok = await (await getRepo()).setSujetReviewStatus(id, status)
  return ok ? NextResponse.json({ ok: true }) : NextResponse.json({ error: 'not_found' }, { status: 404 })
}
