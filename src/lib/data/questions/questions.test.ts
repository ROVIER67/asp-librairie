// Contrôle qualité automatique de la banque de questions.
// Ne remplace PAS la relecture par un enseignant, mais attrape les erreurs de saisie.
import { describe, expect, it } from 'vitest'
import katex from 'katex'
import { QUESTIONS } from '.'
import { buildSeed, questionSeries } from '../seed-data'

const seed = buildSeed()
const label = (i: number) => `#${i} « ${QUESTIONS[i].stem.slice(0, 50)} »`

function mathSegments(text: string): string[] {
  return [...text.matchAll(/\$([^$]+)\$/g)].map((m) => m[1])
}

describe('banque de questions', () => {
  it('chaque question est bien formée', () => {
    const errors: string[] = []
    QUESTIONS.forEach((q, i) => {
      if (q.options.length < 3) errors.push(`${label(i)} : moins de 3 propositions`)
      if (new Set(q.options.map((o) => o.trim())).size !== q.options.length) errors.push(`${label(i)} : propositions en double`)
      if (!q.correct.length) errors.push(`${label(i)} : aucune bonne réponse`)
      if (q.correct.some((c) => c < 0 || c >= q.options.length)) errors.push(`${label(i)} : indice de bonne réponse invalide`)
      if (new Set(q.correct).size !== q.correct.length) errors.push(`${label(i)} : bonne réponse en double`)
      if (q.correct.length > 1 && !/plusieurs/i.test(q.stem)) errors.push(`${label(i)} : plusieurs bonnes réponses mais l’énoncé ne le signale pas`)
      if (!q.classes.length) errors.push(`${label(i)} : aucune classe (3e, 1re, Tle)`)
      if (q.explanation.length < 40) errors.push(`${label(i)} : explication trop courte`)
      const chapter = seed.chapters.find((c) => c.slug === q.chapter && seed.subjects.find((s) => s.id === c.subjectId)?.slug === q.subject)
      if (!chapter) errors.push(`${label(i)} : chapitre « ${q.chapter} » inconnu pour ${q.subject}`)
    })
    expect(errors).toEqual([])
  })

  it('aucun énoncé en double', () => {
    const stems = QUESTIONS.map((q) => `${q.subject}:${q.stem}`)
    expect(stems.filter((s, i) => stems.indexOf(s) !== i)).toEqual([])
  })

  it('toutes les formules LaTeX sont valides', () => {
    const errors: string[] = []
    QUESTIONS.forEach((q, i) => {
      for (const text of [q.stem, q.explanation, ...q.options]) {
        if ((text.match(/\$/g) ?? []).length % 2) errors.push(`${label(i)} : nombre impair de $`)
        for (const m of mathSegments(text)) {
          try { katex.renderToString(m, { throwOnError: true }) } catch (e) { errors.push(`${label(i)} : ${(e as Error).message.slice(0, 80)}`) }
        }
      }
    })
    expect(errors).toEqual([])
  })

  it('les bonnes réponses sont réparties entre A, B, C et D après mélange', () => {
    const counts = [0, 0, 0, 0]
    for (const q of seed.questions) q.options.forEach((o) => { if (o.isCorrect && o.position < 4) counts[o.position]++ })
    const total = counts.reduce((a, b) => a + b, 0)
    for (const c of counts) expect(c / total).toBeGreaterThan(0.15)
  })

  it('chaque matière de chaque examen a assez de questions (dont des gratuites)', () => {
    const problems: string[] = []
    for (const ts of seed.trackSubjects) {
      const ids = new Set(seed.questionTracks.filter((x) => x.trackId === ts.trackId).map((x) => x.questionId))
      const qs = seed.questions.filter((q) => q.subjectId === ts.subjectId && ids.has(q.id))
      const track = seed.tracks.find((t) => t.id === ts.trackId)!.slug
      const subject = seed.subjects.find((s) => s.id === ts.subjectId)!.slug
      if (qs.length < 30) problems.push(`${track}/${subject} : ${qs.length} questions (30 au moins)`)
      if (qs.filter((q) => q.isFree).length < 3) problems.push(`${track}/${subject} : ${qs.filter((q) => q.isFree).length} gratuites`)
    }
    expect(problems).toEqual([])
  })

  // Respect des programmes : chaque examen ne reçoit que les notions de sa classe et de sa série.
  const inTrack = (slug: string) => {
    const t = seed.tracks.find((x) => x.slug === slug)!
    const ids = new Set(seed.questionTracks.filter((x) => x.trackId === t.id).map((x) => x.questionId))
    return QUESTIONS.filter((_, i) => ids.has(seed.questions[i].id))
  }

  it('le BEPC ne contient que des notions de 3e', () => {
    expect(inTrack('bepc').filter((q) => !q.classes.includes('3e')).map((q) => q.stem)).toEqual([])
  })

  it('le Probatoire ne contient aucune notion de Terminale seule (complexes, logarithme, intégrales…)', () => {
    for (const slug of ['probatoire-c', 'probatoire-d']) {
      const qs = inTrack(slug)
      expect(qs.filter((q) => !q.classes.includes('1re')).map((q) => q.stem)).toEqual([])
      expect(qs.filter((q) => q.chapter === 'complexes')).toEqual([])
    }
  })

  it('le Bac A4 ne reçoit que des mathématiques de la série A', () => {
    const maths = inTrack('bac-a4').filter((q) => q.subject === 'mathematiques')
    expect(maths.filter((q) => !questionSeries(q).includes('A')).map((q) => q.stem)).toEqual([])
    expect(maths.length).toBeGreaterThanOrEqual(10)
  })

  it('les questions de collège ne sont pas proposées au Bac', () => {
    expect(inTrack('bac-c').filter((q) => !q.classes.includes('Tle')).map((q) => q.stem)).toEqual([])
    expect(inTrack('bac-d').filter((q) => !q.classes.includes('Tle')).map((q) => q.stem)).toEqual([])
  })

  it('les examens du lycée proposent des questions difficiles (niveaux 3 et 4) dans les matières principales', () => {
    const problems: string[] = []
    const main: Record<string, string[]> = {
      'probatoire-c': ['mathematiques', 'physique', 'chimie'], 'probatoire-d': ['mathematiques', 'physique', 'chimie'],
      'bac-c': ['mathematiques', 'physique', 'chimie', 'svt'], 'bac-d': ['mathematiques', 'physique', 'chimie', 'svt'],
      'bac-a4': ['philosophie', 'francais', 'anglais'], bepc: ['mathematiques', 'physique', 'francais'],
    }
    for (const [track, subjects] of Object.entries(main)) {
      for (const subject of subjects) {
        const n = inTrack(track).filter((q) => q.subject === subject && (q.difficulty ?? 2) >= 3).length
        if (n < 4) problems.push(`${track}/${subject} : ${n} questions difficiles`)
      }
    }
    expect(problems).toEqual([])
  })
})
