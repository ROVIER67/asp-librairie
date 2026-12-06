// =====================================================================
// Épreuves complètes côté serveur : droits, chrono, sauvegarde, correction.
// Comme pour les quiz, toute décision (accès, note) est prise ICI.
// =====================================================================
import 'server-only'
import { getRepo } from '../data/repo'
import { passCoversNow } from '../access'
import { AttemptError } from '../attempts'
import { isPastDeadline } from '../scoring'
import { renderRich } from '../rich-text'
import { shuffledOrder } from '../data/seed-data'
import { getSujet } from '.'
import { allItems, scoreSujet } from './grading'
import type { SujetAnswers, SujetDef, SujetItem } from './types'
import type { SujetAttempt } from '../types'

const MAX_TEXT = 4000

async function loadOwned(userId: string, id: string) {
  const repo = await getRepo()
  const attempt = await repo.getSujetAttempt(id)
  if (!attempt || attempt.userId !== userId) throw new AttemptError('attempt_not_found', 404)
  const sujet = getSujet(attempt.sujetSlug)
  if (!sujet) throw new AttemptError('sujet_not_found', 404)
  return { repo, attempt, sujet }
}

/** Démarre (ou reprend) une épreuve complète. */
export async function startSujet(userId: string, slug: string, trackSlug?: string | null): Promise<SujetAttempt> {
  const sujet = getSujet(slug)
  if (!sujet) throw new AttemptError('sujet_not_found', 404)
  const repo = await getRepo()
  const track = await repo.getTrackBySlug(trackSlug && sujet.tracks.includes(trackSlug) ? trackSlug : sujet.tracks[0])

  // Une copie déjà commencée (et pas encore rendue) est reprise telle quelle.
  const open = (await repo.listSujetAttempts(userId, 50)).find((a) => a.sujetSlug === slug && a.status !== 'completed')
  if (open) return open

  const passes = await repo.getActivePasses(userId)
  if (!passCoversNow(passes, track?.id ?? null)) {
    if (!sujet.free) throw new AttemptError('sujet_requires_pass', 402)
    if (await repo.hasSujetAttempt(userId, slug)) throw new AttemptError('free_sujet_used', 402)
  }
  return repo.createSujetAttempt({
    userId, sujetSlug: slug, trackId: track?.id ?? null,
    expiresAt: new Date(Date.now() + sujet.durationMinutes * 60_000).toISOString(),
  })
}

/** Ne garde que des réponses valides pour les questions du sujet. */
export function sanitizeAnswers(sujet: SujetDef, raw: unknown): SujetAnswers {
  const out: SujetAnswers = {}
  if (!raw || typeof raw !== 'object') return out
  const items = new Map(allItems(sujet).map((i) => [i.id, i]))
  for (const [id, v] of Object.entries(raw as Record<string, unknown>)) {
    const item = items.get(id)
    if (!item) continue
    if (item.kind === 'choice') {
      if (Array.isArray(v)) out[id] = [...new Set(v.filter((x): x is number => Number.isInteger(x) && x >= 0 && x < item.options.length))]
    } else if (typeof v === 'string') {
      out[id] = v.slice(0, item.kind === 'open' ? MAX_TEXT : 200)
    }
  }
  return out
}

/** Sauvegarde intermédiaire (reprise après coupure réseau). */
export async function saveSujetAnswers(userId: string, id: string, raw: unknown): Promise<void> {
  const { repo, attempt, sujet } = await loadOwned(userId, id)
  if (attempt.status !== 'in_progress') throw new AttemptError('attempt_closed', 409)
  if (isPastDeadline(attempt.expiresAt)) throw new AttemptError('time_over', 409)
  await repo.updateSujetAttempt(id, { answers: { ...attempt.answers, ...sanitizeAnswers(sujet, raw) } })
}

/** Remise de la copie : correction automatique ; les questions rédigées passent en auto-évaluation. */
export async function submitSujet(userId: string, id: string, raw: unknown): Promise<SujetAttempt> {
  const { repo, attempt, sujet } = await loadOwned(userId, id)
  if (attempt.status !== 'in_progress') return attempt // double envoi
  // Après la fin du temps (+ délai de grâce), on garde seulement ce qui avait été sauvegardé.
  const answers = isPastDeadline(attempt.expiresAt) ? attempt.answers : { ...attempt.answers, ...sanitizeAnswers(sujet, raw) }
  const s = scoreSujet(sujet, answers)
  const now = new Date().toISOString()
  return repo.updateSujetAttempt(id, {
    answers, results: s.results, autoScore: s.autoScore, selfScore: s.hasOpen ? null : 0, maxScore: s.maxScore,
    score20: s.hasOpen ? null : s.score20, status: s.hasOpen ? 'to_review' : 'completed',
    submittedAt: now, completedAt: s.hasOpen ? null : now,
  })
}

/** Auto-évaluation des questions rédigées, puis note finale. */
export async function reviewSujet(userId: string, id: string, raw: unknown): Promise<SujetAttempt> {
  const { repo, attempt, sujet } = await loadOwned(userId, id)
  if (attempt.status === 'completed') return attempt
  if (attempt.status !== 'to_review') throw new AttemptError('attempt_not_submitted', 409)
  const self: Record<string, number[]> = {}
  if (raw && typeof raw === 'object') {
    for (const [k, v] of Object.entries(raw as Record<string, unknown>)) {
      if (Array.isArray(v)) self[k] = v.filter((x): x is number => Number.isInteger(x))
    }
  }
  const s = scoreSujet(sujet, attempt.answers, self)
  return repo.updateSujetAttempt(id, {
    selfAssessment: self, results: s.results, autoScore: s.autoScore, selfScore: s.selfScore,
    maxScore: s.maxScore, score20: s.score20, status: 'completed', completedAt: new Date().toISOString(),
  })
}

// ---------------------------------------------------------------------
// Rendu HTML (formules KaTeX côté serveur)
// ---------------------------------------------------------------------
export interface RenderedItem {
  id: string
  kind: SujetItem['kind']
  points: number
  promptHtml: string
  unit?: string
  /** Propositions dans l'ordre d'AFFICHAGE (mélangé de façon stable)… */
  optionsHtml?: string[]
  /** …et indice d'origine de chacune : c'est lui qui est enregistré comme réponse. */
  optionIndex?: number[]
  multiple?: boolean
}
export interface RenderedExercise { title: string; statementHtml: string | null; points: number; items: RenderedItem[] }
export interface RenderedSujet { slug: string; title: string; instructionsHtml: string | null; durationMinutes: number; exercises: RenderedExercise[] }

export interface CorrectedItem extends RenderedItem {
  solutionHtml: string
  correctOptions?: number[]
  /** Réponse attendue lisible (questions numériques et courtes). */
  expected?: string
  criteriaHtml?: { html: string; points: number }[]
}

const fmtNumber = (n: number) => String(Math.round(n * 10_000) / 10_000).replace('.', ',')

function renderItem(slug: string, item: SujetItem): RenderedItem {
  // L'auteur écrit souvent la bonne réponse en premier : on mélange l'affichage (toujours dans le même ordre).
  const order = item.kind === 'choice' ? shuffledOrder(item.options.length, `sujet:${slug}:${item.id}`) : []
  return {
    id: item.id, kind: item.kind, points: item.points, promptHtml: renderRich(item.prompt),
    ...(item.kind === 'number' && item.unit ? { unit: item.unit } : {}),
    ...(item.kind === 'choice' ? { optionsHtml: order.map((i) => renderRich(item.options[i])), optionIndex: order, multiple: item.correct.length > 1 } : {}),
  }
}

/** Version SANS corrigé, envoyée au téléphone pendant l'épreuve. */
export function renderSujet(sujet: SujetDef): RenderedSujet {
  return {
    slug: sujet.slug, title: sujet.title, durationMinutes: sujet.durationMinutes,
    instructionsHtml: sujet.instructions ? renderRich(sujet.instructions) : null,
    exercises: sujet.exercises.map((e) => ({
      title: e.title, statementHtml: e.statement ? renderRich(e.statement) : null,
      points: e.items.reduce((a, i) => a + i.points, 0), items: e.items.map((i) => renderItem(sujet.slug, i)),
    })),
  }
}

/** Corrigé complet (après la remise de la copie). */
export function renderCorrection(sujet: SujetDef): { exercises: (Omit<RenderedExercise, 'items'> & { items: CorrectedItem[] })[] } {
  return {
    exercises: sujet.exercises.map((e) => ({
      title: e.title, statementHtml: e.statement ? renderRich(e.statement) : null,
      points: e.items.reduce((a, i) => a + i.points, 0),
      items: e.items.map((item): CorrectedItem => ({
        ...renderItem(sujet.slug, item),
        solutionHtml: renderRich(item.solution),
        ...(item.kind === 'choice' ? { correctOptions: item.correct } : {}),
        ...(item.kind === 'number' ? { expected: `${item.display ?? fmtNumber(item.answer)}${item.unit ? ` ${item.unit}` : ''}` } : {}),
        ...(item.kind === 'text' ? { expected: item.accepted[0] } : {}),
        ...(item.kind === 'open' ? { criteriaHtml: item.criteria.map((c) => ({ html: renderRich(c.label), points: c.points })) } : {}),
      })),
    })),
  }
}
