import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { fapshiProvider } from './fapshi'
import type { Payment, Plan } from '../types'

const payment: Payment = {
  id: '11111111-1111-1111-1111-111111111111', userId: 'u1', planId: 'p1', amountXaf: 2000, provider: 'fapshi',
  providerTxId: 'TX123', operator: 'mtn', payerPhone: '670000001', status: 'pending', failureReason: null,
  idempotencyKey: 'k', createdAt: new Date().toISOString(), confirmedAt: null,
}
const plan = { nameFr: 'Pass Mois' } as Plan

function mockFetch(body: unknown, ok = true) {
  const f = vi.fn(async () => ({ ok, status: ok ? 200 : 400, json: async () => body }))
  vi.stubGlobal('fetch', f)
  return f
}

beforeEach(() => { process.env.FAPSHI_APIUSER = 'user'; process.env.FAPSHI_APIKEY = 'key' })
afterEach(() => { vi.unstubAllGlobals() })

describe('fapshi', () => {
  it('initiate renvoie le lien de paiement et le transId', async () => {
    const f = mockFetch({ link: 'https://checkout.fapshi.com/x', transId: 'TX9' })
    const r = await fapshiProvider.initiate(payment, { plan, callbackUrl: 'cb', returnUrl: 'https://app/fr/abonnement?paiement=1' })
    expect(r).toEqual({ providerTxId: 'TX9', status: 'pending', checkoutUrl: 'https://checkout.fapshi.com/x' })
    const [url, init] = f.mock.calls[0] as unknown as [string, RequestInit]
    expect(url).toBe('https://live.fapshi.com/initiate-pay')
    expect((init.headers as Record<string, string>).apiuser).toBe('user')
    expect(JSON.parse(String(init.body))).toMatchObject({ amount: 2000, externalId: payment.id, redirectUrl: 'https://app/fr/abonnement?paiement=1' })
    expect(JSON.parse(String(init.body)).email).toMatch(/@/)
  })

  it('initiate échoue proprement si Fapshi refuse', async () => {
    mockFetch({ message: 'bad' }, false)
    const r = await fapshiProvider.initiate(payment, { plan, callbackUrl: 'cb', returnUrl: 'r' })
    expect(r.status).toBe('failed')
  })

  it('verify : SUCCESSFUL → success avec montant', async () => {
    mockFetch({ status: 'SUCCESSFUL', amount: 2000, externalId: payment.id })
    expect(await fapshiProvider.verify(payment)).toEqual({ status: 'success', amountXaf: 2000, reason: undefined })
  })

  it('verify : EXPIRED → failed, CREATED → pending', async () => {
    mockFetch({ status: 'EXPIRED' })
    expect((await fapshiProvider.verify(payment)).status).toBe('failed')
    mockFetch({ status: 'CREATED' })
    expect((await fapshiProvider.verify(payment)).status).toBe('pending')
  })

  it('verify refuse un transId rattaché à un autre paiement', async () => {
    mockFetch({ status: 'SUCCESSFUL', amount: 2000, externalId: 'autre' })
    expect(await fapshiProvider.verify(payment)).toMatchObject({ status: 'failed', reason: 'reference_mismatch' })
  })

  it('parseWebhook lit le transId et distingue les statuts', async () => {
    const a = await fapshiProvider.parseWebhook(JSON.stringify({ transId: 'TX1', status: 'CREATED' }), new Headers())
    const b = await fapshiProvider.parseWebhook(JSON.stringify({ transId: 'TX1', status: 'SUCCESSFUL' }), new Headers())
    expect(a.providerTxId).toBe('TX1')
    expect(a.eventId).not.toBe(b.eventId)
  })
})
