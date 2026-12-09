// GET /api/me/progress : statistiques de progression (utile pour une future app native).
import { NextResponse } from 'next/server'
import { handler, requireUser } from '@/lib/api'
import { getRepo } from '@/lib/data/repo'

export const GET = handler(async () => {
  const user = await requireUser()
  const repo = await getRepo()
  const [chapters, subjects, recent] = await Promise.all([
    repo.getChapterStats(user.id), repo.getSubjectScores(user.id), repo.listRecentAttempts(user.id, 10),
  ])
  return NextResponse.json({ chapters, subjects, recent })
})
