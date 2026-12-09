// POST /api/sujets/:id/submit : remise de la copie et correction automatique.
import { NextResponse } from 'next/server'
import { handler, readJson, requireUser } from '@/lib/api'
import { submitSujet } from '@/lib/sujets/service'

export const POST = handler(async (req: Request, ctx: { params: Promise<{ id: string }> }) => {
  const user = await requireUser()
  const { id } = await ctx.params
  const body = await readJson<{ answers?: unknown }>(req)
  const attempt = await submitSujet(user.id, id, body.answers)
  return NextResponse.json({ status: attempt.status, score20: attempt.score20 })
})
