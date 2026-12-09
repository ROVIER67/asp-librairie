// GET /api/me/pass : statut d'accès (pass actif, quota gratuit du jour).
import { NextResponse } from 'next/server'
import { handler, requireUser } from '@/lib/api'
import { getRepo } from '@/lib/data/repo'
import { cameroonDay, FREE_DAILY_QUESTIONS } from '@/lib/access'

export const GET = handler(async () => {
  const user = await requireUser()
  const repo = await getRepo()
  const [passes, used] = await Promise.all([repo.getActivePasses(user.id), repo.getFreeUsage(user.id, cameroonDay())])
  return NextResponse.json({
    active: passes.some((p) => new Date(p.startsAt).getTime() <= Date.now()),
    passes,
    freeQuestionsUsedToday: used,
    freeDailyLimit: FREE_DAILY_QUESTIONS,
  })
})
