// POST /api/admin/visiteurs/:id/moi : l'admin reconnaît un de ses propres
// navigateurs dans la liste des visites. Il n'est plus compté.
import { NextResponse } from 'next/server'
import { getAdminUser, isAdminUnlocked } from '@/lib/admin'
import { getRepo } from '@/lib/data/repo'

export async function POST(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  const admin = await getAdminUser()
  if (!admin) return NextResponse.json({ error: 'not_found' }, { status: 404 })
  if (!(await isAdminUnlocked(admin.id))) return NextResponse.json({ error: 'locked' }, { status: 403 })
  const { id } = await params
  if (!/^[A-Za-z0-9-]{8,64}$/.test(id)) return NextResponse.json({ error: 'bad_request' }, { status: 400 })
  await (await getRepo()).markAdminDevice(id)
  return NextResponse.json({ ok: true })
}
