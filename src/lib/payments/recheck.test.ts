import { beforeEach, describe, expect, it, vi } from 'vitest'
import type { Payment } from '../types'

vi.mock('server-only', () => ({}))
const repo = {
  updatePayment: vi.fn(async (_id: string, patch: Partial<Payment>) => ({ ...base, ...patch })),
  activatePassFromPayment: vi.fn(async () => ({ id: 'pass1' })),
  getPayment: vi.fn(async () => ({ ...base, status: 'success' })),
}
vi.mock('../data/repo', () => ({ getRepo: async () => repo }))
import { refreshPayment } from './service'
import { canStillBePaid, FAPSHI_LINK_MS } from './recheck'

const base: Payment = {
  id: 'p1', userId: 'u1', planId: 'pl', amountXaf: 2500, provider: 'fapshi', providerTxId: 'TX', operator: 'orange',
  payerPhone: '690000001', status: 'failed', failureReason: 'failed', idempotencyKey: 'k',
  createdAt: new Date(Date.now() - 3600_000).toISOString(), confirmedAt: null,
}
const fapshi = (status: string) => vi.stubGlobal('fetch', vi.fn(async () => ({ ok: true, status: 200, json: async () => ({ status, amount: 2500, externalId: 'p1' }) })))

beforeEach(() => { vi.clearAllMocks(); process.env.FAPSHI_APIUSER = 'u'; process.env.FAPSHI_APIKEY = 'k' })

describe('paiement réussi après une première tentative ratée', () => {
  it('failed puis SUCCESSFUL : le pass est activé', async () => {
    fapshi('SUCCESSFUL')
    const r = await refreshPayment(base)
    expect(repo.activatePassFromPayment).toHaveBeenCalledWith('p1')
    expect(r.payment.status).toBe('success')
  })
  it('expired chez nous puis SUCCESSFUL : le pass est activé', async () => {
    fapshi('SUCCESSFUL')
    await refreshPayment({ ...base, status: 'expired', failureReason: null })
    expect(repo.activatePassFromPayment).toHaveBeenCalledOnce()
  })
  it('toujours FAILED ou en attente : aucun pass', async () => {
    fapshi('FAILED'); await refreshPayment(base)
    fapshi('PENDING'); const r = await refreshPayment(base)
    expect(r.payment.status).toBe('failed')
    expect(repo.activatePassFromPayment).not.toHaveBeenCalled()
  })
  it('refus définitifs et liens trop vieux : plus de vérification', () => {
    expect(canStillBePaid({ ...base, failureReason: 'amount_mismatch' })).toBe(false)
    expect(canStillBePaid({ ...base, failureReason: 'expired' })).toBe(false)
    expect(canStillBePaid({ ...base, status: 'success' })).toBe(false)
    expect(canStillBePaid({ ...base, createdAt: new Date(Date.now() - FAPSHI_LINK_MS - 1000).toISOString() })).toBe(false)
  })
})
