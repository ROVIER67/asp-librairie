import { describe, it, expect, vi } from 'vitest'
vi.mock('server-only', () => ({}))
process.env.DATA_BACKEND = 'memory'
import { memoryStore } from './memory-repo'
import { getRepo } from './repo'

const USER = 'aaaaaaaa-0000-4000-8000-0000000000g1'.replace('g', '0')
const ADMIN = 'aaaaaaaa-0000-4000-8000-0000000000a1'

describe('pass offerts', () => {
  it('offre un pass, le cumule, le liste, et seul un pass offert peut être annulé', async () => {
    const repo = await getRepo()
    memoryStore().profiles.set(USER, { id: USER, fullName: 'Élève Pilote', phone: '+237677000222', locale: 'fr', targetTrackId: null, role: 'student', createdAt: new Date().toISOString() } as never)
    const plans = memoryStore().seed.plans // offres retirées de la vente comprises
    const week = plans.find((p) => p.code === 'WEEK')!
    const month = plans.find((p) => p.code === 'MONTH')!

    const p1 = await repo.grantPass({ userId: USER, planId: week.id, grantedBy: ADMIN, note: 'Test pilote' })
    expect(p1.paymentId).toBeNull()
    const days = (new Date(p1.endsAt).getTime() - new Date(p1.startsAt).getTime()) / 86_400_000
    expect(Math.round(days)).toBe(7)
    expect(await repo.getActivePasses(USER)).toHaveLength(1)

    const p2 = await repo.grantPass({ userId: USER, planId: month.id, grantedBy: ADMIN, note: null })
    expect(p2.startsAt).toBe(p1.endsAt) // cumulé à la suite

    const list = await repo.listGiftedPasses()
    const mine = list.filter((g) => g.userId === USER)
    expect(mine.map((g) => g.planName).sort()).toEqual([month.nameFr, week.nameFr].sort())
    expect(mine.find((g) => g.id === p1.id)?.note).toBe('Test pilote')
    expect(mine[0].fullName).toBe('Élève Pilote')

    expect(await repo.cancelGiftedPass(p1.id)).toBe(true)
    expect((await repo.getActivePasses(USER)).map((p) => p.id)).toEqual([p2.id])
    expect((await repo.listGiftedPasses()).find((g) => g.id === p1.id)?.status).toBe('cancelled')

    // Un pass payé ne peut pas être annulé par ce biais
    memoryStore().passes.push({ id: 'paid-1', userId: USER, planId: week.id, paymentId: 'pay-1', trackId: null, startsAt: p2.startsAt, endsAt: p2.endsAt, status: 'active' })
    expect(await repo.cancelGiftedPass('paid-1')).toBe(false)
    expect(await repo.cancelGiftedPass('inconnu')).toBe(false)
  })
})
