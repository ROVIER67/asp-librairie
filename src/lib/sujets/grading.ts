// =====================================================================
// Correction automatique des épreuves complètes : fonctions PURES, testées.
// =====================================================================
import type { ItemResult, NumberItem, SujetAnswer, SujetAnswers, SujetDef, SujetItem, TextItem } from './types'

/**
 * Lit un nombre tapé sur un téléphone : « 1,5 », « 1.5 », « -2 », « 1 500 »,
 * « 3/2 », « 2,5e-3 », « 2,5×10^-3 », « 2,5.10^-3 ». Renvoie null si illisible.
 */
export function parseNumber(raw: string): number | null {
  let s = raw.trim().replace(/[\s  ]/g, '').replace(/−/g, '-').replace(/,/g, '.')
  if (!s) return null
  // Notation scientifique écrite à la main : 2.5×10^-3, 2.5x10^-3, 2.5*10^-3, 2.5.10^-3
  s = s.replace(/^([-+]?\d*\.?\d+)(?:[×x*]|\.)10\^\(?([-+]?\d+)\)?$/i, '$1e$2')
  const frac = s.match(/^([-+]?\d*\.?\d+)\/([-+]?\d*\.?\d+)$/)
  if (frac) {
    const d = Number(frac[2])
    return d === 0 ? null : Number(frac[1]) / d
  }
  if (!/^[-+]?(\d+\.?\d*|\.\d+)(e[-+]?\d+)?$/i.test(s)) return null
  const n = Number(s)
  return Number.isFinite(n) ? n : null
}

export function numberMatches(item: NumberItem, value: number): boolean {
  const tol = item.tolerance
  const allowed = !tol
    ? Math.max(Math.abs(item.answer) * 0.01, 1e-9)
    : 'abs' in tol ? tol.abs : Math.abs(item.answer) * tol.rel
  return Math.abs(value - item.answer) <= allowed + 1e-12
}

/** Minuscules, sans accents, sans espaces ni ponctuation finale. */
export function normalizeText(s: string): string {
  return s.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase()
    .replace(/[’']/g, "'").replace(/[\s.;:!?]+$/g, '').replace(/\s+/g, ' ').trim()
}

export function textMatches(item: TextItem, value: string): boolean {
  // Espaces, tirets et apostrophes ignorés : « butan-2-one » = « butan 2 one », « d’éthyle » = « d ethyle ».
  const squash = (x: string) => normalizeText(x).replace(/[\s'\-]/g, '')
  const v = squash(value)
  return item.accepted.some((a) => squash(a) === v)
}

export function isBlank(a: SujetAnswer | undefined): boolean {
  return a === undefined || (Array.isArray(a) ? a.length === 0 : a.trim() === '')
}

/** Correction d'une question auto-corrigée (les questions « open » renvoient verdict 'self'). */
export function gradeItem(item: SujetItem, answer: SujetAnswer | undefined): ItemResult {
  const max = item.points
  if (item.kind === 'open') return { points: 0, max, verdict: 'self' }
  if (isBlank(answer)) return { points: 0, max, verdict: 'blank' }
  let ok = false
  if (item.kind === 'choice') {
    const sel = new Set((Array.isArray(answer) ? answer : []).filter((x) => Number.isInteger(x)))
    ok = sel.size === item.correct.length && item.correct.every((c) => sel.has(c))
  } else if (typeof answer === 'string') {
    if (item.kind === 'number') {
      const n = parseNumber(answer)
      ok = n !== null && numberMatches(item, n)
    } else {
      ok = textMatches(item, answer)
    }
  }
  return { points: ok ? max : 0, max, verdict: ok ? 'correct' : 'wrong' }
}

export const allItems = (s: SujetDef) => s.exercises.flatMap((e) => e.items)
export const totalPoints = (s: SujetDef) => allItems(s).reduce((a, i) => a + i.points, 0)

/** Points d'une question rédigée selon les critères cochés par l'élève (indices valides seulement). */
export function selfPoints(item: SujetItem, checked: number[] | undefined): number {
  if (item.kind !== 'open' || !checked) return 0
  const idx = new Set(checked.filter((i) => Number.isInteger(i) && i >= 0 && i < item.criteria.length))
  return Math.min(item.points, [...idx].reduce((a, i) => a + item.criteria[i].points, 0))
}

export interface SujetScore {
  results: Record<string, ItemResult>
  autoScore: number
  selfScore: number
  maxScore: number
  score20: number
  hasOpen: boolean
}

const round2 = (x: number) => Math.round(x * 100) / 100

/** Note complète : partie automatique + partie auto-évaluée (si fournie). */
export function scoreSujet(sujet: SujetDef, answers: SujetAnswers, self: Record<string, number[]> = {}): SujetScore {
  const results: Record<string, ItemResult> = {}
  let autoScore = 0
  let selfScore = 0
  let hasOpen = false
  for (const item of allItems(sujet)) {
    const r = gradeItem(item, answers[item.id])
    if (item.kind === 'open') {
      hasOpen = true
      r.points = selfPoints(item, self[item.id])
      selfScore += r.points
    } else autoScore += r.points
    results[item.id] = r
  }
  const maxScore = totalPoints(sujet)
  return {
    results, autoScore: round2(autoScore), selfScore: round2(selfScore), maxScore,
    score20: maxScore ? round2(((autoScore + selfScore) / maxScore) * 20) : 0, hasOpen,
  }
}

/** Vérifie la cohérence d'un sujet (utilisé par les tests). Renvoie la liste des problèmes. */
export function validateSujet(s: SujetDef): string[] {
  const errors: string[] = []
  if (Math.abs(totalPoints(s) - 20) > 1e-9) errors.push(`${s.slug} : total ${totalPoints(s)} ≠ 20 points`)
  const ids = allItems(s).map((i) => i.id)
  if (new Set(ids).size !== ids.length) errors.push(`${s.slug} : identifiants de questions en double`)
  for (const item of allItems(s)) {
    const where = `${s.slug}/${item.id}`
    if (item.points <= 0) errors.push(`${where} : points ≤ 0`)
    if (item.solution.length < 20) errors.push(`${where} : corrigé trop court`)
    if (item.kind === 'choice') {
      if (item.options.length < 2) errors.push(`${where} : moins de 2 propositions`)
      if (!item.correct.length || item.correct.some((c) => c < 0 || c >= item.options.length)) errors.push(`${where} : bonne réponse invalide`)
    }
    if (item.kind === 'text' && !item.accepted.length) errors.push(`${where} : aucune réponse acceptée`)
    if (item.kind === 'open') {
      const sum = item.criteria.reduce((a, c) => a + c.points, 0)
      if (Math.abs(sum - item.points) > 1e-9) errors.push(`${where} : barème (${sum}) ≠ points (${item.points})`)
    }
  }
  return errors
}
