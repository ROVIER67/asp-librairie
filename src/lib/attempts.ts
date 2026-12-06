// =====================================================================
// Moteur d'examen côté serveur : démarrer, sauvegarder, corriger, noter.
// Toute décision (droits, chrono, score) est prise ICI, jamais sur le téléphone.
// =====================================================================
import 'server-only'
import { getRepo, type Repo } from './data/repo'
import { cameroonDay, decideAccess, passCoversNow, type AccessDecision } from './access'
import { DEFAULT_SCORING, gradeQuestion, isPastDeadline, scoreAttempt } from './scoring'
import { pickQuestions } from './progression'
import { renderRich } from './rich-text'
import type { Attempt, AttemptAnswer, AttemptMode, FullQuestion, PublicQuestion } from './types'

export class AttemptError extends Error {
  constructor(public code: string, public status: number) { super(code) }
}

export interface StartInput {
  userId: string
  trackId: string
  subjectId?: string | null
  chapterId?: string | null
  paperId?: string | null
  mode: AttemptMode
}

export async function startAttempt(input: StartInput): Promise<Attempt> {
  const repo = await getRepo()
  const track = await repo.getTrack(input.trackId)
  if (!track) throw new AttemptError('track_not_found', 404)

  const paper = input.paperId ? await repo.getPaper(input.paperId) : null
  if (input.paperId && (!paper || paper.trackId !== track.id)) throw new AttemptError('paper_not_found', 404)
  const mode: AttemptMode = paper ? 'timed' : input.mode

  const [passes, freeUsed, freePaperUsed] = await Promise.all([
    repo.getActivePasses(input.userId),
    repo.getFreeUsage(input.userId, cameroonDay()),
    paper?.isFree ? repo.hasAttemptOnPaper(input.userId, paper.id) : Promise.resolve(false),
  ])

  const decision: AccessDecision = decideAccess({
    hasActivePass: passCoversNow(passes, track.id),
    mode,
    paper,
    freePaperAlreadyUsed: freePaperUsed,
    freeQuestionsUsedToday: freeUsed,
  })
  if (!decision.allowed) throw new AttemptError(decision.reason, 402)

  let questionIds: string[]
  if (paper) {
    questionIds = await repo.getPaperQuestionIds(paper.id)
  } else {
    const candidates = await repo.listCandidateQuestions({
      trackId: track.id, subjectId: input.subjectId, chapterId: input.chapterId, freeOnly: decision.plan === 'free_quota',
    })
    // Tirage adapté au niveau de l'élève, sans reposer ce qu'il a déjà réussi tant qu'il reste du neuf.
    const subjectIds = [...new Set(candidates.map((c) => c.subjectId))]
    const history = candidates.length ? await repo.getQuestionHistory(input.userId, subjectIds) : []
    questionIds = pickQuestions(candidates, history, 'questionCount' in decision ? decision.questionCount : 0)
  }
  if (!questionIds.length) throw new AttemptError('no_questions', 404)

  if (decision.plan === 'free_quota') await repo.consumeFreeQuota(input.userId, cameroonDay(), questionIds.length)

  const scoring = paper ?? DEFAULT_SCORING
  const durationMs = paper ? paper.durationMinutes * 60_000 : mode === 'timed' ? questionIds.length * 90_000 : 0

  return repo.createAttempt({
    userId: input.userId,
    trackId: track.id,
    subjectId: paper?.subjectId ?? input.subjectId ?? null,
    chapterId: input.chapterId ?? null,
    paperId: paper?.id ?? null,
    mode,
    questionIds,
    usedFreeQuota: decision.plan !== 'full',
    expiresAt: durationMs ? new Date(Date.now() + durationMs).toISOString() : null,
    pointsCorrect: scoring.pointsCorrect,
    pointsWrong: scoring.pointsWrong,
    pointsBlank: scoring.pointsBlank,
  })
}

async function loadOwned(repo: Repo, attemptId: string, userId: string): Promise<Attempt> {
  const attempt = await repo.getAttempt(attemptId)
  if (!attempt || attempt.userId !== userId) throw new AttemptError('attempt_not_found', 404)
  return attempt
}

export interface AnswerPayload {
  questionId: string
  selectedOptionIds: string[]
  timeSpentMs?: number | null
}

function sanitize(attempt: Attempt, answers: AnswerPayload[], locked: Set<string>): AttemptAnswer[] {
  const allowed = new Set(attempt.questionIds)
  const now = new Date().toISOString()
  return answers
    .filter((a) => allowed.has(a.questionId) && !locked.has(a.questionId) && Array.isArray(a.selectedOptionIds))
    .map((a) => ({
      questionId: a.questionId,
      selectedOptionIds: a.selectedOptionIds.filter((x) => typeof x === 'string').slice(0, 10),
      isCorrect: null,
      timeSpentMs: typeof a.timeSpentMs === 'number' ? Math.max(0, Math.round(a.timeSpentMs)) : null,
      answeredAt: now,
    }))
}

/** Sauvegarde intermédiaire (reprise après coupure réseau ou changement d'appareil). */
export async function saveAnswers(userId: string, attemptId: string, answers: AnswerPayload[]): Promise<void> {
  const repo = await getRepo()
  const attempt = await loadOwned(repo, attemptId, userId)
  if (attempt.status !== 'in_progress') throw new AttemptError('attempt_closed', 409)
  if (isPastDeadline(attempt.expiresAt)) throw new AttemptError('time_over', 409)
  const locked = new Set((await repo.listAnswers(attemptId)).filter((a) => a.isCorrect !== null).map((a) => a.questionId))
  await repo.upsertAnswers(attemptId, sanitize(attempt, answers, locked))
}

export interface Correction {
  verdict: 'correct' | 'wrong' | 'blank'
  correctOptionIds: string[]
  explanationHtml: string
}

/** Mode entraînement : correction immédiate d'une question (réponse ensuite verrouillée). */
export async function checkAnswer(userId: string, attemptId: string, answer: AnswerPayload, locale: 'fr' | 'en'): Promise<Correction> {
  const repo = await getRepo()
  const attempt = await loadOwned(repo, attemptId, userId)
  if (attempt.mode !== 'practice') throw new AttemptError('not_practice', 400)
  if (attempt.status !== 'in_progress') throw new AttemptError('attempt_closed', 409)
  if (!attempt.questionIds.includes(answer.questionId)) throw new AttemptError('question_not_in_attempt', 400)

  const [question] = await repo.getQuestions([answer.questionId])
  const previous = (await repo.listAnswers(attemptId)).find((a) => a.questionId === answer.questionId && a.isCorrect !== null)
  const selected = previous?.selectedOptionIds ?? answer.selectedOptionIds
  const verdict = gradeQuestion(question, selected)

  if (!previous) {
    const [clean] = sanitize(attempt, [answer], new Set())
    await repo.upsertAnswers(attemptId, [{ ...clean, isCorrect: verdict === 'correct' }])
  }
  return toCorrection(question, verdict, locale)
}

function toCorrection(q: FullQuestion, verdict: Correction['verdict'], locale: 'fr' | 'en'): Correction {
  return {
    verdict,
    correctOptionIds: q.options.filter((o) => o.isCorrect).map((o) => o.id),
    explanationHtml: renderRich(locale === 'en' && q.explanationEn ? q.explanationEn : q.explanationFr),
  }
}

/** Soumission finale : fusionne les dernières réponses, calcule et enregistre la note. */
export async function submitAttempt(userId: string, attemptId: string, finalAnswers: AnswerPayload[] = []): Promise<Attempt> {
  const repo = await getRepo()
  const attempt = await loadOwned(repo, attemptId, userId)
  if (attempt.status === 'submitted') return attempt // idempotent (double envoi)

  const stored = await repo.listAnswers(attemptId)
  const locked = new Set(stored.filter((a) => a.isCorrect !== null).map((a) => a.questionId))
  // Après la fin du chrono (+ délai de grâce), les réponses tardives sont ignorées.
  const late = isPastDeadline(attempt.expiresAt)
  const merged = new Map(stored.map((a) => [a.questionId, a]))
  if (!late) for (const a of sanitize(attempt, finalAnswers, locked)) merged.set(a.questionId, a)

  const questions = await repo.getQuestions(attempt.questionIds)
  const result = scoreAttempt(
    questions,
    [...merged.values()].map((a) => ({ questionId: a.questionId, selectedOptionIds: a.selectedOptionIds })),
    attempt,
  )

  const now = new Date().toISOString()
  return repo.completeAttempt(attemptId, {
    correctCount: result.correctCount,
    wrongCount: result.wrongCount,
    blankCount: result.blankCount,
    rawScore: result.rawScore,
    maxScore: result.maxScore,
    score20: result.score20,
    answers: result.results.map((r) => ({
      questionId: r.questionId,
      selectedOptionIds: r.selectedOptionIds,
      isCorrect: r.verdict === 'correct',
      timeSpentMs: merged.get(r.questionId)?.timeSpentMs ?? null,
      answeredAt: merged.get(r.questionId)?.answeredAt ?? now,
    })),
  })
}

// ---------------------------------------------------------------------
// Préparation des questions pour l'affichage (HTML rendu côté serveur)
// ---------------------------------------------------------------------
export interface RenderedOption { id: string; html: string }
export interface RenderedQuestion {
  id: string
  type: PublicQuestion['type']
  chapterId: string | null
  sourceLabel: string | null
  difficulty: number
  stemHtml: string
  options: RenderedOption[]
}

/** Version SANS bonnes réponses, envoyée au téléphone pendant le test. */
export function renderPublicQuestion(q: FullQuestion, locale: 'fr' | 'en'): RenderedQuestion {
  return {
    id: q.id,
    type: q.type,
    chapterId: q.chapterId,
    sourceLabel: q.sourceLabel,
    difficulty: q.difficulty,
    stemHtml: renderRich(locale === 'en' && q.stemEn ? q.stemEn : q.stemFr),
    options: q.options.map((o) => ({ id: o.id, html: renderRich(locale === 'en' && o.textEn ? o.textEn : o.textFr) })),
  }
}

export interface ReviewedQuestion extends RenderedQuestion {
  correctOptionIds: string[]
  explanationHtml: string
}

/** Version AVEC corrections (après soumission, ou démo publique). */
export function renderReviewedQuestion(q: FullQuestion, locale: 'fr' | 'en'): ReviewedQuestion {
  return {
    ...renderPublicQuestion(q, locale),
    correctOptionIds: q.options.filter((o) => o.isCorrect).map((o) => o.id),
    explanationHtml: renderRich(locale === 'en' && q.explanationEn ? q.explanationEn : q.explanationFr),
  }
}
