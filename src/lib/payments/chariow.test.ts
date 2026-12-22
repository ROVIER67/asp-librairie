import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { chariowProvider } from './chariow'
import { canStillBePaid } from './recheck'
import type { Payment, Plan } from '../types'

const payment: Payment = {
  id: '11111111-1111-1111-1111-111111111111', userId: 'u1', planId: 'p1', amountXaf: 2500, provider: 'chariow',
  providerTxId: 'SALE123456', operator: 'orange', payerPhone: '+237690000001', status: 'pending', failureReason: null,
  idempotencyKey: 'k', createdAt: new Date().toISOString(), confirmedAt: null,
}
const mock = (body: unknown, ok = true) => {
  const f = vi.fn(async () => ({ ok, status: ok ? 200 : 502, json: async () => body }))
  vi.stubGlobal('fetch', f)
  return f
}
beforeEach(() => { vi.stubEnv('NEXT_PUBLIC_SUPABASE_URL', 'https://x.supabase.co'); vi.stubEnv('SUPABASE_SERVICE_ROLE_KEY', 'cle') })
afterEach(() => { vi.unstubAllGlobals(); vi.unstubAllEnvs() })

describe('chariow', () => {
  it('initiate renvoie le lien et la vente', async () => {
    mock({ vente: 'SALE1', lien: 'https://pay' })
    expect(await chariowProvider.initiate(payment, { plan: {} as Plan, callbackUrl: '', returnUrl: 'r' })).toEqual({ providerTxId: 'SALE1', status: 'pending', checkoutUrl: 'https://pay' })
  })
  it('initiate échoue proprement', async () => {
    mock({ erreur: 'produit_absent' }, false)
    expect((await chariowProvider.initiate(payment, { plan: {} as Plan, callbackUrl: '', returnUrl: 'r' })).status).toBe('failed')
  })
  it('vente payée : montant transmis', async () => {
    mock({ statut: 'completed', montant: 2500, bon_produit: true })
    expect(await chariowProvider.verify(payment)).toEqual({ status: 'success', amountXaf: 2500 })
  })
  it('autre produit ou montant inconnu : jamais de pass', async () => {
    mock({ statut: 'completed', montant: 2500, bon_produit: false })
    expect((await chariowProvider.verify(payment)).status).toBe('failed')
    mock({ statut: 'completed', montant: null, bon_produit: true })
    expect((await chariowProvider.verify(payment)).amountXaf).toBe(0)
  })
  it('bouton caché tant que le produit n’est pas prêt', async () => {
    vi.stubEnv('PAYMENT_PROVIDER', 'fapshi')
    vi.resetModules()
    const { chariowReady } = await import('./chariow')
    const f = mock({ produit_pret: false })
    expect(await chariowReady()).toBe(false)
    expect(await chariowReady()).toBe(false)
    expect(f).toHaveBeenCalledOnce()
    vi.resetModules()
    mock({ produit_pret: true })
    expect(await (await import('./chariow')).chariowReady()).toBe(true)
  })
  it('en attente, puis échec encore vérifiable', async () => {
    mock({ statut: 'awaiting_payment', montant: 2500, bon_produit: true })
    expect((await chariowProvider.verify(payment)).status).toBe('pending')
    mock({ statut: 'abandoned', montant: 2500, bon_produit: true })
    const r = await chariowProvider.verify(payment)
    expect(canStillBePaid({ ...payment, status: 'failed', failureReason: r.reason! })).toBe(true)
  })
})
