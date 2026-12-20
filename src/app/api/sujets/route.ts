// POST /api/sujets : démarre (ou reprend) une épreuve complète.
import { NextResponse } from 'next/server'
import { handler, readJson, requireUser } from '@/lib/api'
import { startSujet } from '@/lib/sujets/service'

export const POST = handler(async (req: Request) => {
  const user = await requireUser()
  const body = await readJson<{ slug?: string; track?: string }>(req)
  const attempt = await startSujet(user.id, String(body.slug ?? ''), body.track ?? null)
  return NextResponse.json({ id: attempt.id }, { status: 201 })
})
