// POST /api/sujets/:id/review : auto-évaluation des questions rédigées → note finale.
import { NextResponse } from 'next/server'
import { handler, readJson, requireUser } from '@/lib/api'
import { reviewSujet } from '@/lib/sujets/service'

export const POST = handler(async (req: Request, ctx: { params: Promise<{ id: string }> }) => {
  const user = await requireUser()
  const { id } = await ctx.params
  const body = await readJson<{ self?: unknown }>(req)
  const attempt = await reviewSujet(user.id, id, body.self)
  return NextResponse.json({ status: attempt.status, score20: attempt.score20 })
})
