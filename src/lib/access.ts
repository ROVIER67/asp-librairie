// =====================================================================
// Règles d'accès freemium : fonction PURE (testée dans access.test.ts).
// Les données (pass actif, quota consommé…) sont fournies par l'appelant.
// =====================================================================
import type { AttemptMode, ExamPaper } from './types'

export const FREE_DAILY_QUESTIONS = Number(process.env.FREE_DAILY_QUESTIONS ?? 10)
export const PRACTICE_SIZE = 10

export interface AccessContext {
  hasActivePass: boolean
  mode: AttemptMode
  paper: ExamPaper | null
  /** L'élève a-t-il déjà commencé ce mini-test gratuit ? */
  freePaperAlreadyUsed: boolean
  /** Questions gratuites déjà servies aujourd'hui. */
  freeQuestionsUsedToday: number
  freeDailyLimit?: number
}

export type AccessDecision =
  | { allowed: true; plan: 'full'; questionCount: number }
  | { allowed: true; plan: 'free_paper' }
  | { allowed: true; plan: 'free_quota'; questionCount: number }
  | { allowed: false; reason: 'paper_requires_pass' | 'free_paper_used' | 'daily_quota_reached' | 'timed_requires_pass' }

export function decideAccess(ctx: AccessContext): AccessDecision {
  const limit = ctx.freeDailyLimit ?? FREE_DAILY_QUESTIONS

  if (ctx.hasActivePass) return { allowed: true, plan: 'full', questionCount: PRACTICE_SIZE }

  // Épreuve fixe : seuls les mini-tests gratuits, une fois par élève.
  if (ctx.paper) {
    if (!ctx.paper.isFree) return { allowed: false, reason: 'paper_requires_pass' }
    if (ctx.freePaperAlreadyUsed) return { allowed: false, reason: 'free_paper_used' }
    return { allowed: true, plan: 'free_paper' }
  }

  // Examen chronométré aléatoire : réservé aux abonnés.
  if (ctx.mode === 'timed') return { allowed: false, reason: 'timed_requires_pass' }

  // Entraînement libre : quota quotidien de questions gratuites.
  const remaining = limit - ctx.freeQuestionsUsedToday
  if (remaining <= 0) return { allowed: false, reason: 'daily_quota_reached' }
  return { allowed: true, plan: 'free_quota', questionCount: Math.min(PRACTICE_SIZE, remaining) }
}

/** Date du jour au Cameroun (UTC+1, sans heure d'été), format AAAA-MM-JJ. */
export function cameroonDay(date = new Date()): string {
  return new Date(date.getTime() + 60 * 60 * 1000).toISOString().slice(0, 10)
}

/** Un pass couvre-t-il cet examen MAINTENANT ? (un pass cumulé peut commencer plus tard) */
export function passCoversNow(
  passes: { status: string; startsAt: string; endsAt: string; trackId: string | null }[],
  trackId: string | null,
  now = Date.now(),
): boolean {
  return passes.some((p) =>
    p.status === 'active'
    && new Date(p.startsAt).getTime() <= now
    && now < new Date(p.endsAt).getTime()
    && (p.trackId === null || p.trackId === trackId))
}

/**
 * Le pass couvre-t-il ce parcours ? Le bonus Seconde C (level SECONDE) est ouvert à tout
 * abonné, quelle que soit sa série (décision de Rovier, 11 déc. 2026).
 */
export function passCoversTrack(
  passes: { status: string; startsAt: string; endsAt: string; trackId: string | null }[],
  track: { id: string; level: string },
  now = Date.now(),
): boolean {
  if (track.level === 'SECONDE') return passes.some((p) => passCoversNow([p], p.trackId, now))
  return passCoversNow(passes, track.id, now)
}
