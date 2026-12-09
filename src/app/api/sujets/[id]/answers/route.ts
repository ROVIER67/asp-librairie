// PUT /api/sujets/:id/answers : sauvegarde intermédiaire de la copie.
import { NextResponse } from 'next/server'
import { handler, readJson, requireUser } from '@/lib/api'
import { saveSujetAnswers } from '@/lib/sujets/service'

export const PUT = handler(async (req: Request, ctx: { params: Promise<{ id: string }> }) => {
  const user = await requireUser()
  const { id } = await ctx.params
  const body = await readJson<{ answers?: unknown }>(req)
  await saveSujetAnswers(user.id, id, body.answers)
  return NextResponse.json({ ok: true })
})
