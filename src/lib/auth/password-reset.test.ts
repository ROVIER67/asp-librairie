import { describe, it, expect, vi, beforeAll } from 'vitest'
vi.mock('server-only', () => ({}))
process.env.DATA_BACKEND = 'memory'
import { memoryStore } from '../data/memory-repo'
import { getRepo } from '../data/repo'
import { issueResetCode, newResetCode, resetPasswordWithCode, RESET_MAX_ATTEMPTS } from './password-reset'

const PHONE = '+237677000111'
let userId = ''

beforeAll(async () => {
  userId = 'aaaaaaaa-0000-4000-8000-000000000001'
  memoryStore().users.set(PHONE, { id: userId, phone: PHONE, passwordHash: 'x:y' })
})

describe('mot de passe oublié', () => {
  it('génère des codes à 6 chiffres', () => {
    for (let i = 0; i < 50; i++) expect(newResetCode()).toMatch(/^\d{6}$/)
  })

  it('change le mot de passe avec le bon code, une seule fois, et ferme les sessions', async () => {
    const repo = await getRepo()
    const session = await repo.createSession(userId, 'bbbbbbbb-0000-4000-8000-000000000001')
    const { code } = await issueResetCode(userId)
    expect(await resetPasswordWithCode('+237699999999', code, 'nouveau1')).toEqual({ ok: false, error: 'invalid_code' }) // autre numéro
    expect(await resetPasswordWithCode(PHONE, code, 'nouveau1')).toEqual({ ok: true })
    expect(memoryStore().users.get(PHONE)!.passwordHash).not.toBe('x:y')
    expect((await repo.getSession(session.id))?.revokedReason).toBe('password_reset')
    expect(await resetPasswordWithCode(PHONE, code, 'encore12')).toEqual({ ok: false, error: 'invalid_code' }) // code déjà utilisé
  })

  it('un nouveau code annule l’ancien', async () => {
    const first = await issueResetCode(userId)
    const second = await issueResetCode(userId)
    if (first.code !== second.code) expect((await resetPasswordWithCode(PHONE, first.code, 'nouveau1')).ok).toBe(false)
    expect((await resetPasswordWithCode(PHONE, second.code, 'nouveau1')).ok).toBe(true)
  })

  it(`bloque le code après ${RESET_MAX_ATTEMPTS} essais faux`, async () => {
    const { code } = await issueResetCode(userId)
    const wrong = code === '000000' ? '111111' : '000000'
    const errors = []
    for (let i = 0; i < RESET_MAX_ATTEMPTS; i++) errors.push((await resetPasswordWithCode(PHONE, wrong, 'nouveau1')) as { error: string })
    expect(errors.at(-1)!.error).toBe('too_many_attempts')
    expect(await resetPasswordWithCode(PHONE, code, 'nouveau1')).toEqual({ ok: false, error: 'too_many_attempts' }) // même le bon code
  })
})
