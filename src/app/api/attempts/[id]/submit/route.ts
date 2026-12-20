// POST /api/attempts/:id/submit : rend la copie, calcule la note (côté serveur).
import { NextResponse } from 'next/server'
import { handler, readJson, requireUser } from '@/lib/api'
import { submitAttempt, type AnswerPayload } from '@/lib/attempts'

export const POST = handler(async (req: Request, ctx: { params: Promise<{ id: string }> }) => {
  const user = await requireUser()
  const { id } = await ctx.params
  const body = await readJson<{ answers?: AnswerPayload[] }>(req)
  const attempt = await submitAttempt(user.id, id, (body.answers ?? []).slice(0, 200))
  return NextResponse.json({ id: attempt.id, score20: attempt.score20 })
})
