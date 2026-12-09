// =====================================================================
// Progression adaptative des quiz (sans IA, règles simples et vérifiables).
//
// 4 niveaux : 1 Facile → 2 Moyen → 3 Difficile → 4 Niveau examen.
// - Le niveau de l'élève est calculé PAR MATIÈRE à partir de sa dernière
//   réponse à chaque question : un niveau est « maîtrisé » quand l'élève a
//   répondu à au moins MASTERY_MIN questions de ce niveau avec au moins
//   MASTERY_RATE de réussite. Niveau = 1 + niveaux maîtrisés d'affilée.
// - Renouvellement : l'élève reçoit d'abord des questions jamais vues ; quand
//   il n'en reste plus, les questions ratées reviennent, puis les réussies
//   (les plus anciennes d'abord). Pas de répétition tant qu'il reste du neuf.
// - Parmi ces questions, le tirage favorise celles du niveau de l'élève.
// - Dans un quiz, les questions sont présentées de la plus facile à la plus difficile.
// =====================================================================

export const LEVELS = [1, 2, 3, 4] as const
export type Level = (typeof LEVELS)[number]
export const MAX_LEVEL: Level = 4
export const MASTERY_MIN = 8
export const MASTERY_RATE = 0.8

export const LEVEL_LABELS: Record<Level, { fr: string; en: string }> = {
  1: { fr: 'Facile', en: 'Easy' },
  2: { fr: 'Moyen', en: 'Medium' },
  3: { fr: 'Difficile', en: 'Hard' },
  4: { fr: 'Niveau examen', en: 'Exam level' },
}

export interface Candidate { id: string; subjectId: string; difficulty: number }

/** Dernière réponse connue de l'élève à une question. */
export interface QuestionHistory {
  questionId: string
  subjectId: string
  difficulty: number
  lastCorrect: boolean
  lastAnsweredAt: string
  timesAnswered: number
}

export interface LevelProgress {
  level: Level
  /** Avancement vers le niveau suivant (null au niveau maximal). */
  answered: number
  correct: number
  needed: number
}

const clampLevel = (d: number): Level => Math.min(MAX_LEVEL, Math.max(1, Math.round(d))) as Level

/** Niveau d'une matière à partir de l'historique (dernière réponse par question). */
export function computeLevel(history: QuestionHistory[]): LevelProgress {
  const per = new Map<Level, { answered: number; correct: number }>()
  for (const h of history) {
    const d = clampLevel(h.difficulty)
    const cur = per.get(d) ?? { answered: 0, correct: 0 }
    cur.answered++
    if (h.lastCorrect) cur.correct++
    per.set(d, cur)
  }
  let level: Level = 1
  while (level < MAX_LEVEL) {
    const s = per.get(level)
    if (!s || s.answered < MASTERY_MIN || s.correct / s.answered < MASTERY_RATE) break
    level = (level + 1) as Level
  }
  const s = per.get(level) ?? { answered: 0, correct: 0 }
  return { level, answered: s.answered, correct: s.correct, needed: MASTERY_MIN }
}

/** Niveau de chaque matière présente dans l'historique. */
export function levelsBySubject(history: QuestionHistory[]): Map<string, LevelProgress> {
  const groups = new Map<string, QuestionHistory[]>()
  for (const h of history) groups.set(h.subjectId, [...(groups.get(h.subjectId) ?? []), h])
  return new Map([...groups].map(([s, hs]) => [s, computeLevel(hs)]))
}

/** Poids selon l'écart entre la difficulté de la question et le niveau de l'élève. */
export function difficultyWeight(difficulty: number, level: Level): number {
  const gap = clampLevel(difficulty) - level
  if (gap === 0) return 6
  if (gap === -1) return 2.5 // révision du niveau précédent
  if (gap === 1) return 1.5  // aperçu du niveau suivant
  return 0.25
}

/** Poids selon ce que l'élève a déjà fait de cette question. */
export function noveltyWeight(h: QuestionHistory | undefined, now = Date.now()): number {
  if (!h) return 10                     // jamais vue : priorité
  if (!h.lastCorrect) return 5          // ratée : à retravailler
  const days = Math.max(0, (now - new Date(h.lastAnsweredAt).getTime()) / 86_400_000)
  return Math.min(1 + days / 10, 4) * 0.1 // réussie : revient tard, d'autant plus vite qu'elle est ancienne
}

/**
 * Choisit `count` questions par tirage pondéré sans remise
 * (méthode d'Efraimidis–Spirakis), puis les range de la plus facile à la plus difficile.
 */
export function pickQuestions(
  candidates: Candidate[],
  history: QuestionHistory[],
  count: number,
  opts: { random?: () => number; now?: number } = {},
): string[] {
  const random = opts.random ?? Math.random
  const byQuestion = new Map(history.map((h) => [h.questionId, h]))
  const levels = levelsBySubject(history)
  // Renouvellement : d'abord les questions jamais vues ; quand il n'en reste plus assez,
  // on y ajoute les questions ratées ; les questions réussies ne reviennent qu'en dernier.
  const unseen = candidates.filter((c) => !byQuestion.has(c.id))
  const notMastered = candidates.filter((c) => !byQuestion.get(c.id)?.lastCorrect)
  const pool = unseen.length >= count ? unseen : notMastered.length >= count ? notMastered : candidates
  const keyed = pool.map((c) => {
    const level = levels.get(c.subjectId)?.level ?? 1
    const w = difficultyWeight(c.difficulty, level) * noveltyWeight(byQuestion.get(c.id), opts.now)
    return { c, key: Math.pow(random() || Number.MIN_VALUE, 1 / w) }
  })
  return keyed
    .sort((a, b) => b.key - a.key)
    .slice(0, count)
    .sort((a, b) => a.c.difficulty - b.c.difficulty)
    .map((x) => x.c.id)
}
