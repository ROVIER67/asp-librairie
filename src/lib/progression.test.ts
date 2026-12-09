import { describe, expect, it } from 'vitest'
import { computeLevel, pickQuestions, type Candidate, type QuestionHistory } from './progression'

const NOW = Date.parse('2026-12-06T12:00:00Z')
const h = (i: number, difficulty: number, lastCorrect: boolean, daysAgo = 1, subjectId = 'maths'): QuestionHistory => ({
  questionId: `q${difficulty}-${i}`, subjectId, difficulty, lastCorrect,
  lastAnsweredAt: new Date(NOW - daysAgo * 86_400_000).toISOString(), timesAnswered: 1,
})
const pool = (subjectId = 'maths'): Candidate[] =>
  [1, 2, 3, 4].flatMap((d) => Array.from({ length: 20 }, (_, i) => ({ id: `q${d}-${i}`, subjectId, difficulty: d })))

/** Générateur pseudo-aléatoire reproductible */
function rng(seed: number) {
  return () => { seed = (seed * 1664525 + 1013904223) % 2 ** 32; return seed / 2 ** 32 }
}

describe('computeLevel', () => {
  it('commence au niveau Facile', () => {
    expect(computeLevel([]).level).toBe(1)
  })
  it('monte quand un niveau est maîtrisé (8 réponses, 80 %)', () => {
    const hist = [...Array.from({ length: 8 }, (_, i) => h(i, 1, true)), h(8, 1, false)]
    expect(computeLevel(hist).level).toBe(2)
  })
  it('ne monte pas sous 80 % ou avec trop peu de réponses', () => {
    expect(computeLevel(Array.from({ length: 7 }, (_, i) => h(i, 1, true))).level).toBe(1)
    const hist = [...Array.from({ length: 7 }, (_, i) => h(i, 1, true)), h(7, 1, false), h(8, 1, false)]
    expect(computeLevel(hist).level).toBe(1)
  })
  it('enchaîne les niveaux maîtrisés jusqu’au Niveau examen', () => {
    const hist = [1, 2, 3].flatMap((d) => Array.from({ length: 8 }, (_, i) => h(i, d, true)))
    expect(computeLevel(hist).level).toBe(4)
  })
})

describe('pickQuestions', () => {
  it('donne surtout des questions faciles à un débutant, rangées par difficulté', () => {
    const ids = pickQuestions(pool(), [], 10, { random: rng(1), now: NOW })
    expect(ids).toHaveLength(10)
    const diffs = ids.map((id) => Number(id[1]))
    expect(diffs).toEqual([...diffs].sort())
    expect(diffs.filter((d) => d <= 2).length).toBeGreaterThanOrEqual(8)
  })
  it('vise le niveau de l’élève', () => {
    const hist = [1, 2].flatMap((d) => Array.from({ length: 8 }, (_, i) => h(i, d, true)))
    let level3 = 0
    for (let s = 0; s < 20; s++) level3 += pickQuestions(pool(), hist, 10, { random: rng(s), now: NOW }).filter((id) => id.startsWith('q3')).length
    expect(level3 / 200).toBeGreaterThan(0.5)
  })
  it('ne repose pas une question réussie tant qu’il reste des questions jamais vues', () => {
    const candidates = pool().filter((c) => c.difficulty === 1)
    const hist = Array.from({ length: 15 }, (_, i) => h(i, 1, true))
    for (let s = 0; s < 20; s++) {
      const ids = pickQuestions(candidates, hist, 5, { random: rng(s), now: NOW })
      expect(ids.every((id) => Number(id.split('-')[1]) >= 15)).toBe(true)
    }
  })
  it('repose en priorité les questions ratées quand tout a été vu', () => {
    const candidates = pool().filter((c) => c.difficulty === 1).slice(0, 10)
    const hist = Array.from({ length: 10 }, (_, i) => h(i, 1, i >= 7)) // q1-0..6 ratées
    let wrong = 0
    for (let s = 0; s < 20; s++) wrong += pickQuestions(candidates, hist, 5, { random: rng(s), now: NOW }).filter((id) => Number(id.split('-')[1]) < 7).length
    expect(wrong / 100).toBeGreaterThan(0.9)
  })
})
