import { describe, expect, it } from 'vitest'
import katex from 'katex'
import { gradeItem, normalizeText, parseNumber, scoreSujet, validateSujet } from './grading'
import { SUJETS } from '.'
import type { NumberItem, OpenItem, SujetDef } from './types'
import { buildSeed } from '../data/seed-data'

describe('parseNumber', () => {
  it.each([
    ['1,5', 1.5], ['1.5', 1.5], [' -2 ', -2], ['1 500', 1500], ['3/2', 1.5], ['−4', -4],
    ['2,5e-3', 0.0025], ['2,5×10^-3', 0.0025], ['2.5x10^(-3)', 0.0025], ['.5', 0.5],
  ])('%s → %s', (raw, expected) => {
    expect(parseNumber(raw)).toBeCloseTo(expected, 10)
  })
  it.each(['', 'abc', '1/0', '1,2,3', '2.105x'])('« %s » est illisible', (raw) => {
    expect(parseNumber(raw)).toBeNull()
  })
  it('ne confond pas 2.105 avec une puissance de 10', () => {
    expect(parseNumber('2.105')).toBe(2.105)
  })
})

describe('gradeItem', () => {
  const num: NumberItem = { id: 'n', kind: 'number', points: 2, answer: 4 / 3, tolerance: { abs: 0.005 }, prompt: '', solution: '' }
  it('accepte une fraction ou une valeur approchée dans la tolérance', () => {
    expect(gradeItem(num, '4/3').verdict).toBe('correct')
    expect(gradeItem(num, '1,33').verdict).toBe('correct')
    expect(gradeItem(num, '1,3').verdict).toBe('wrong')
    expect(gradeItem(num, '   ').verdict).toBe('blank')
  })
  it('tolérance relative par défaut de 1 %', () => {
    const item: NumberItem = { ...num, answer: 200, tolerance: undefined }
    expect(gradeItem(item, '201').verdict).toBe('correct')
    expect(gradeItem(item, '203').verdict).toBe('wrong')
  })
  it('QCM à plusieurs réponses : tout ou rien', () => {
    const item = { id: 'c', kind: 'choice' as const, points: 1, options: ['a', 'b', 'c'], correct: [0, 2], prompt: '', solution: '' }
    expect(gradeItem(item, [2, 0]).points).toBe(1)
    expect(gradeItem(item, [0]).points).toBe(0)
    expect(gradeItem(item, [0, 1, 2]).points).toBe(0)
  })
  it('réponse courte : ni majuscules, ni accents, ni espaces', () => {
    const item = { id: 't', kind: 'text' as const, points: 1, accepted: ['Révolution française'], prompt: '', solution: '' }
    expect(gradeItem(item, 'revolution  FRANCAISE.').verdict).toBe('correct')
    expect(normalizeText('  Été ! ')).toBe('ete')
  })
})

describe('scoreSujet', () => {
  const open: OpenItem = { id: 'o', kind: 'open', points: 2, prompt: '', solution: '', criteria: [{ label: 'a', points: 1.5 }, { label: 'b', points: 0.5 }] }
  const sujet: SujetDef = {
    slug: 't', title: 't', exam: 'BEPC', tracks: ['bepc'], subject: 'mathematiques', durationMinutes: 10,
    exercises: [{ title: 'e', items: [{ id: 'n', kind: 'number', points: 2, answer: 3, prompt: '', solution: '' }, open] }],
  }
  it('sépare la partie automatique et la partie auto-évaluée', () => {
    const s = scoreSujet(sujet, { n: '3' }, { o: [0] })
    expect(s.autoScore).toBe(2)
    expect(s.selfScore).toBe(1.5)
    expect(s.score20).toBe(17.5)
    expect(s.hasOpen).toBe(true)
  })
  it('ignore les critères inventés (indices hors barème, doublons)', () => {
    expect(scoreSujet(sujet, {}, { o: [0, 0, 1, 7, -1] }).selfScore).toBe(2)
  })
})

describe('catalogue des épreuves complètes', () => {
  const seed = buildSeed()
  it.each(SUJETS.map((s) => [s.slug, s] as const))('%s est cohérent', (_, s) => {
    expect(validateSujet(s)).toEqual([])
    expect(seed.subjects.some((x) => x.slug === s.subject)).toBe(true)
    for (const t of s.tracks) expect(seed.tracks.some((x) => x.slug === t)).toBe(true)
    // La matière du sujet doit être enseignée dans chaque examen visé.
    for (const t of s.tracks) {
      const track = seed.tracks.find((x) => x.slug === t)!
      const subjectId = seed.subjects.find((x) => x.slug === s.subject)!.id
      expect(seed.trackSubjects.some((ts) => ts.trackId === track.id && ts.subjectId === subjectId), `${s.slug} / ${t}`).toBe(true)
    }
  })
  it('slugs uniques', () => {
    const slugs = SUJETS.map((s) => s.slug)
    expect(new Set(slugs).size).toBe(slugs.length)
  })
  it('toutes les formules LaTeX sont valides', () => {
    const errors: string[] = []
    for (const s of SUJETS) {
      const texts = [s.instructions ?? '', ...s.exercises.flatMap((e) => [e.statement ?? '', ...e.items.flatMap((i) => [
        i.prompt, i.solution, ...(i.kind === 'choice' ? i.options : []), ...(i.kind === 'open' ? i.criteria.map((c) => c.label) : []),
      ])])]
      for (const t of texts) {
        if ((t.match(/\$/g) ?? []).length % 2) errors.push(`${s.slug} : nombre impair de $ dans « ${t.slice(0, 40)} »`)
        for (const m of t.matchAll(/\$([^$]+)\$/g)) {
          try { katex.renderToString(m[1], { throwOnError: true }) } catch (e) { errors.push(`${s.slug} : ${(e as Error).message.slice(0, 80)}`) }
        }
      }
    }
    expect(errors).toEqual([])
  })
  it('la bonne réponse de chaque question numérique est acceptée par le correcteur', () => {
    for (const s of SUJETS) for (const e of s.exercises) for (const i of e.items) {
      if (i.kind === 'number') expect(gradeItem(i, String(i.answer)).verdict, `${s.slug}/${i.id}`).toBe('correct')
    }
  })
})
