// =====================================================================
// Calcul du score : fonction PURE, exécutée uniquement côté serveur.
// Testée dans scoring.test.ts.
// =====================================================================
import type { FullQuestion, Scoring } from './types'

export interface AnswerInput {
  questionId: string
  selectedOptionIds: string[]
}

export type Verdict = 'correct' | 'wrong' | 'blank'

export interface QuestionResult {
  questionId: string
  chapterId: string | null
  verdict: Verdict
  points: number
  selectedOptionIds: string[]
  correctOptionIds: string[]
}

export interface ScoreResult {
  results: QuestionResult[]
  correctCount: number
  wrongCount: number
  blankCount: number
  rawScore: number
  maxScore: number
  /** Note ramenée sur 20 (bornée entre 0 et 20), comme à l'examen. */
  score20: number
  /** Pourcentage de bonnes réponses (0 à 100). */
  successRate: number
}

export const DEFAULT_SCORING: Scoring = { pointsCorrect: 1, pointsWrong: 0, pointsBlank: 0 }

const round2 = (n: number) => Math.round(n * 100) / 100

/**
 * Évalue une seule question.
 * - Réponse unique : correcte si l'option choisie est la bonne.
 * - Réponses multiples : correcte seulement si l'ensemble choisi est EXACTEMENT
 *   l'ensemble des bonnes réponses (tout ou rien, comme dans la plupart des concours).
 * - Aucune option choisie : « blank » (sans réponse).
 * Les identifiants qui n'appartiennent pas à la question sont ignorés.
 */
export function gradeQuestion(question: FullQuestion, selected: string[]): Verdict {
  const validIds = new Set(question.options.map((o) => o.id))
  const chosen = new Set(selected.filter((id) => validIds.has(id)))
  if (chosen.size === 0) return 'blank'

  const correct = new Set(question.options.filter((o) => o.isCorrect).map((o) => o.id))
  if (question.type === 'single' && chosen.size > 1) return 'wrong'
  if (chosen.size !== correct.size) return 'wrong'
  for (const id of chosen) if (!correct.has(id)) return 'wrong'
  return 'correct'
}

/**
 * Calcule le score d'une tentative.
 * @param questions questions COMPLÈTES, dans l'ordre de la tentative
 * @param answers   réponses de l'élève (les questions sans réponse comptent comme « blank »)
 * @param scoring   barème (points négatifs possibles pour les concours)
 */
export function scoreAttempt(
  questions: FullQuestion[],
  answers: AnswerInput[],
  scoring: Scoring = DEFAULT_SCORING,
): ScoreResult {
  const byQuestion = new Map(answers.map((a) => [a.questionId, a.selectedOptionIds]))

  const results: QuestionResult[] = questions.map((q) => {
    const selected = byQuestion.get(q.id) ?? []
    const verdict = gradeQuestion(q, selected)
    const points =
      verdict === 'correct'
        ? scoring.pointsCorrect
        : verdict === 'wrong'
          ? scoring.pointsWrong
          : scoring.pointsBlank
    return {
      questionId: q.id,
      chapterId: q.chapterId,
      verdict,
      points,
      selectedOptionIds: selected,
      correctOptionIds: q.options.filter((o) => o.isCorrect).map((o) => o.id),
    }
  })

  const count = (v: Verdict) => results.filter((r) => r.verdict === v).length
  const correctCount = count('correct')
  const rawScore = round2(results.reduce((s, r) => s + r.points, 0))
  const maxScore = round2(questions.length * scoring.pointsCorrect)
  const score20 = maxScore > 0 ? round2(Math.min(20, Math.max(0, (rawScore / maxScore) * 20))) : 0

  return {
    results,
    correctCount,
    wrongCount: count('wrong'),
    blankCount: count('blank'),
    rawScore,
    maxScore,
    score20,
    successRate: questions.length ? Math.round((correctCount / questions.length) * 100) : 0,
  }
}

/** Appréciation affichée sous la note (barème scolaire camerounais). */
export function mention(score20: number): { fr: string; en: string } {
  if (score20 >= 16) return { fr: 'Très bien', en: 'Very good' }
  if (score20 >= 14) return { fr: 'Bien', en: 'Good' }
  if (score20 >= 12) return { fr: 'Assez bien', en: 'Fairly good' }
  if (score20 >= 10) return { fr: 'Passable', en: 'Pass' }
  return { fr: 'Insuffisant : on s’entraîne encore !', en: 'Not enough yet: keep practising!' }
}

/** Délai de grâce (réseau lent) accepté après la fin du chrono. */
export const TIMER_GRACE_MS = 30_000

export function isPastDeadline(expiresAt: string | null, now = Date.now()): boolean {
  return expiresAt !== null && now > new Date(expiresAt).getTime() + TIMER_GRACE_MS
}
