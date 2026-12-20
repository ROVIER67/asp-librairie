// POST /api/attempts : démarre un entraînement ou une épreuve chronométrée.
import { NextResponse } from 'next/server'
import { handler, readJson, requireUser } from '@/lib/api'
import { startAttempt } from '@/lib/attempts'

export const POST = handler(async (req: Request) => {
  const user = await requireUser()
  const body = await readJson<{ trackId?: string; subjectId?: string; chapterId?: string; paperId?: string; mode?: string }>(req)
  const attempt = await startAttempt({
    userId: user.id,
    trackId: String(body.trackId ?? ''),
    subjectId: body.subjectId ?? null,
    chapterId: body.chapterId ?? null,
    paperId: body.paperId ?? null,
    mode: body.mode === 'timed' ? 'timed' : 'practice',
  })
  return NextResponse.json({ id: attempt.id }, { status: 201 })
})
