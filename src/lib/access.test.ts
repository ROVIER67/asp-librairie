import { describe, expect, it } from 'vitest'
import { cameroonDay, decideAccess, passCoversTrack } from './access'
import { guessOperator, normalizeCameroonPhone } from './phone'
import type { ExamPaper } from './types'

const paper = (isFree: boolean): ExamPaper => ({
  id: 'p', trackId: 't', subjectId: 's', titleFr: 'x', titleEn: null, durationMinutes: 10,
  pointsCorrect: 1, pointsWrong: 0, pointsBlank: 0, isFree, questionCount: 5, position: 0,
})

const base = { hasActivePass: false, mode: 'practice' as const, paper: null, freePaperAlreadyUsed: false, freeQuestionsUsedToday: 0, freeDailyLimit: 10 }

describe('decideAccess', () => {
  it('pass actif : accès complet', () => {
    expect(decideAccess({ ...base, hasActivePass: true, mode: 'timed', paper: paper(false) })).toMatchObject({ allowed: true, plan: 'full' })
  })
  it('épreuve payante sans pass', () => {
    expect(decideAccess({ ...base, paper: paper(false) })).toEqual({ allowed: false, reason: 'paper_requires_pass' })
  })
  it('mini-test gratuit une seule fois', () => {
    expect(decideAccess({ ...base, paper: paper(true) })).toEqual({ allowed: true, plan: 'free_paper' })
    expect(decideAccess({ ...base, paper: paper(true), freePaperAlreadyUsed: true })).toEqual({ allowed: false, reason: 'free_paper_used' })
  })
  it('chrono aléatoire réservé aux abonnés', () => {
    expect(decideAccess({ ...base, mode: 'timed' })).toEqual({ allowed: false, reason: 'timed_requires_pass' })
  })
  it('quota quotidien', () => {
    expect(decideAccess({ ...base, freeQuestionsUsedToday: 7 })).toEqual({ allowed: true, plan: 'free_quota', questionCount: 3 })
    expect(decideAccess({ ...base, freeQuestionsUsedToday: 10 })).toEqual({ allowed: false, reason: 'daily_quota_reached' })
  })
  it('jour camerounais (UTC+1)', () => {
    expect(cameroonDay(new Date('2027-03-01T23:30:00Z'))).toBe('2027-03-02')
  })
})

describe('téléphone', () => {
  it('normalise', () => {
    expect(normalizeCameroonPhone('6 77 12 34 56')).toBe('+237677123456')
    expect(normalizeCameroonPhone('+237 699-12-34-56')).toBe('+237699123456')
    expect(normalizeCameroonPhone('00237655123456')).toBe('+237655123456')
    expect(normalizeCameroonPhone('233123456')).toBeNull()
  })
  it('suggère l’opérateur', () => {
    expect(guessOperator('+237677123456')).toBe('mtn')
    expect(guessOperator('+237699123456')).toBe('orange')
  })
})

describe('passCoversTrack', () => {
  const now = Date.parse('2027-01-10T12:00:00Z')
  const pass = { status: 'active', startsAt: '2026-12-11T00:00:00Z', endsAt: '2027-08-31T23:00:00Z', trackId: 'bac-d' }
  it('ouvre la série achetée et le bonus Seconde C, pas les autres séries', () => {
    expect(passCoversTrack([pass], { id: 'bac-d', level: 'BAC' }, now)).toBe(true)
    expect(passCoversTrack([pass], { id: 'bac-c', level: 'BAC' }, now)).toBe(false)
    expect(passCoversTrack([pass], { id: 'seconde-c', level: 'SECONDE' }, now)).toBe(true)
    expect(passCoversTrack([], { id: 'seconde-c', level: 'SECONDE' }, now)).toBe(false)
  })
})
