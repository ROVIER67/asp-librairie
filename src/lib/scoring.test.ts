import { describe, expect, it } from 'vitest'
import { gradeQuestion, isPastDeadline, mention, scoreAttempt } from './scoring'
import type { FullQuestion } from './types'

function q(id: string, correct: string[], type: 'single' | 'multiple' = 'single'): FullQuestion {
  return {
    id,
    subjectId: 's',
    chapterId: 'ch-' + id,
    type,
    stemFr: id,
    stemEn: null,
    mediaUrl: null,
    difficulty: 2,
    sourceLabel: null,
    explanationFr: '',
    explanationEn: null,
    isFree: true,
    options: ['a', 'b', 'c', 'd'].map((o, i) => ({
      id: `${id}${o}`,
      position: i,
      textFr: o,
      textEn: null,
      isCorrect: correct.includes(o),
    })),
  }
}

describe('gradeQuestion', () => {
  it('réponse unique', () => {
    const question = q('q1', ['b'])
    expect(gradeQuestion(question, ['q1b'])).toBe('correct')
    expect(gradeQuestion(question, ['q1a'])).toBe('wrong')
    expect(gradeQuestion(question, [])).toBe('blank')
    expect(gradeQuestion(question, ['q1a', 'q1b'])).toBe('wrong')
  })

  it('réponses multiples : tout ou rien', () => {
    const question = q('q2', ['a', 'c'], 'multiple')
    expect(gradeQuestion(question, ['q2c', 'q2a'])).toBe('correct')
    expect(gradeQuestion(question, ['q2a'])).toBe('wrong')
    expect(gradeQuestion(question, ['q2a', 'q2c', 'q2d'])).toBe('wrong')
  })

  it('ignore les identifiants étrangers à la question', () => {
    expect(gradeQuestion(q('q3', ['a']), ['autre'])).toBe('blank')
  })
})

describe('scoreAttempt', () => {
  const questions = [q('q1', ['a']), q('q2', ['b']), q('q3', ['c']), q('q4', ['d'])]

  it('barème simple, note sur 20', () => {
    const r = scoreAttempt(questions, [
      { questionId: 'q1', selectedOptionIds: ['q1a'] },
      { questionId: 'q2', selectedOptionIds: ['q2b'] },
      { questionId: 'q3', selectedOptionIds: ['q3a'] },
    ])
    expect(r).toMatchObject({ correctCount: 2, wrongCount: 1, blankCount: 1, rawScore: 2, maxScore: 4, score20: 10, successRate: 50 })
  })

  it('points négatifs (concours) et plancher à 0', () => {
    const scoring = { pointsCorrect: 1, pointsWrong: -0.25, pointsBlank: 0 }
    const r = scoreAttempt(questions, [
      { questionId: 'q1', selectedOptionIds: ['q1a'] },
      { questionId: 'q2', selectedOptionIds: ['q2a'] },
    ], scoring)
    expect(r.rawScore).toBe(0.75)
    expect(r.score20).toBe(3.75)

    const allWrong = scoreAttempt(questions, questions.map((x) => ({ questionId: x.id, selectedOptionIds: [x.id + (x.id === 'q1' ? 'b' : 'a')] })), scoring)
    expect(allWrong.rawScore).toBe(-1)
    expect(allWrong.score20).toBe(0)
  })

  it('tentative vide', () => {
    expect(scoreAttempt([], []).score20).toBe(0)
  })
})

describe('divers', () => {
  it('mention', () => {
    expect(mention(16.5).fr).toBe('Très bien')
    expect(mention(10).fr).toBe('Passable')
  })
  it('chrono avec délai de grâce de 30 s', () => {
    const end = new Date('2027-01-01T10:00:00Z')
    expect(isPastDeadline(end.toISOString(), end.getTime() + 20_000)).toBe(false)
    expect(isPastDeadline(end.toISOString(), end.getTime() + 31_000)).toBe(true)
    expect(isPastDeadline(null)).toBe(false)
  })
})
