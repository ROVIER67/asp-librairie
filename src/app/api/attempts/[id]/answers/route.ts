// PUT /api/attempts/:id/answers : sauvegarde intermédiaire (lot de réponses).
import { NextResponse } from 'next/server'
import { handler, readJson, requireUser } from '@/lib/api'
import { saveAnswers, type AnswerPayload } from '@/lib/attempts'

export const PUT = handler(async (req: Request, ctx: { params: Promise<{ id: string }> }) => {
  const user = await requireUser()
  const { id } = await ctx.params
  const body = await readJson<{ answers?: AnswerPayload[] }>(req)
  await saveAnswers(user.id, id, (body.answers ?? []).slice(0, 200))
  return NextResponse.json({ ok: true })
})
