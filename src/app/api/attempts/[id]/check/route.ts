// POST /api/attempts/:id/check : correction immédiate (mode entraînement uniquement).
import { NextResponse } from 'next/server'
import { handler, readJson, requireUser } from '@/lib/api'
import { checkAnswer, type AnswerPayload } from '@/lib/attempts'

export const POST = handler(async (req: Request, ctx: { params: Promise<{ id: string }> }) => {
  const user = await requireUser()
  const { id } = await ctx.params
  const body = await readJson<AnswerPayload & { locale?: string }>(req)
  const correction = await checkAnswer(user.id, id, body, body.locale === 'en' ? 'en' : 'fr')
  return NextResponse.json(correction)
})
