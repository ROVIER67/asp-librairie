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
  it('direct-pay activé : la demande part sur le téléphone, sans page Fapshi', async () => {
    const f = mockFetch({ message: 'ok', transId: 'TXD' })
    const r = await fapshiProvider.initiate(payment, { plan, callbackUrl: 'cb', returnUrl: 'r' })
    expect(r).toEqual({ providerTxId: 'TXD', status: 'pending' })
    const [url, init] = f.mock.calls[0] as unknown as [string, RequestInit]
    expect(url).toBe('https://live.fapshi.com/direct-pay')
    expect(JSON.parse(String(init.body))).toMatchObject({ amount: 2000, phone: '670000001', medium: 'mobile money', externalId: payment.id })
  })

  it('direct-pay pas encore activé (4xx) : on passe à la page Fapshi', async () => {
    const f = vi.fn()
      .mockResolvedValueOnce({ ok: false, status: 403, json: async () => ({ message: 'direct pay disabled' }) })
      .mockResolvedValueOnce({ ok: true, status: 200, json: async () => ({ link: 'https://checkout.fapshi.com/x', transId: 'TX9' }) })
    vi.stubGlobal('fetch', f)
    const r = await fapshiProvider.initiate(payment, { plan, callbackUrl: 'cb', returnUrl: 'https://app/fr/abonnement?paiement=1' })
    expect(r).toEqual({ providerTxId: 'TX9', status: 'pending', checkoutUrl: 'https://checkout.fapshi.com/x' })
    const [url, init] = f.mock.calls[1] as unknown as [string, RequestInit]
    expect(url).toBe('https://live.fapshi.com/initiate-pay')
    expect((init.headers as Record<string, string>).apiuser).toBe('user')
    expect(JSON.parse(String(init.body))).toMatchObject({ amount: 2000, externalId: payment.id, redirectUrl: 'https://app/fr/abonnement?paiement=1' })
    expect(JSON.parse(String(init.body)).email).toMatch(/@/)
  })

  it('direct-pay en panne (5xx) : échec net, pas de 2e tentative', async () => {
    const f = vi.fn().mockResolvedValue({ ok: false, status: 502, json: async () => ({}) })
    vi.stubGlobal('fetch', f)
    const r = await fapshiProvider.initiate(payment, { plan, callbackUrl: 'cb', returnUrl: 'r' })
    expect(r.status).toBe('failed')
    expect(f).toHaveBeenCalledTimes(1)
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
