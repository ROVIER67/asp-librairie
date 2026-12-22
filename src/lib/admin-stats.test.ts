import { describe, it, expect, vi } from 'vitest'
vi.mock('server-only', () => ({}))
process.env.DATA_BACKEND = 'memory'
import { memoryStore } from './data/memory-repo'
import { getRepo } from './data/repo'
import { messageWhatsApp } from './relance'
import { nomOrigine, nomPage, regrouperVisites } from './visites'

const page = (visitorId: string, createdAt: string, path = '/fr', userId: string | null = null) => ({ visitorId, createdAt, path, userId, referrer: null })

describe('visites', () => {
  it('sépare deux visites du même navigateur après 30 minutes, la plus récente d’abord', () => {
    const v = regrouperVisites([
      page('a', '2026-12-21T10:00:00Z'), page('a', '2026-12-21T10:20:00Z', '/fr/abonnement', 'u1'), page('a', '2026-12-21T15:00:00Z'), page('b', '2026-12-21T12:00:00Z'),
    ])
    expect(v.map((x) => [x.visitorId, x.startedAt, x.pages])).toEqual([
      ['a', '2026-12-21T15:00:00Z', 1], ['b', '2026-12-21T12:00:00Z', 1], ['a', '2026-12-21T10:00:00Z', 2],
    ])
    expect(v[0].userId).toBe('u1')
    expect(v[1].userId).toBeNull()
  })
  it('nomme les pages et les origines', () => {
    const series = new Map([['bac-c', 'Baccalauréat C']])
    expect(nomPage('/', series)).toBe('Accueil')
    expect(nomPage('/fr/examens/bac-c/sequence/3', series)).toBe('Baccalauréat C, séquence 3')
    expect(nomOrigine('m.facebook.com')).toBe('Facebook')
    expect(nomOrigine('examens.asp-editions-africa.com')).toBe('Lien direct ou WhatsApp')
  })
})

describe('l’administrateur n’est pas compté', () => {
  it('ni dans les inscriptions, ni dans la liste, et ses visites s’effacent', async () => {
    const repo = await getRepo()
    const base = (await repo.getAdminOverview()).periods.total.signups
    const profil = (id: string, role: string) => memoryStore().profiles.set(id, { id, fullName: id, phone: `+2376${id}`, locale: 'fr', targetTrackId: null, role, createdAt: new Date().toISOString() } as never)
    profil('admin-x', 'admin'); profil('eleve-x', 'student')
    expect((await repo.getAdminOverview()).periods.total.signups).toBe(base + 1)
    expect((await repo.listAdminUsers({})).some((u) => u.id === 'admin-x')).toBe(false)
    await repo.recordVisit({ visitorId: 'visiteur-1', userId: 'eleve-x', path: '/fr', referrer: null })
    expect((await repo.listAdminVisits(100)).find((v) => v.visitorId === 'visiteur-1')?.fullName).toBe('eleve-x')
    await repo.markAdminDevice('visiteur-1')
    expect((await repo.listAdminVisits(100)).some((v) => v.visitorId === 'visiteur-1')).toBe(false)
  })
})

describe('message WhatsApp', () => {
  const site = 'https://exemple.test'
  it('parle du paiement raté avec sa date à l’heure du Cameroun', () => {
    const m = messageWhatsApp(null, { type: 'paiement', date: '2026-12-20T19:25:57Z', passe: 'Pass 2027 — Probatoire D', montant: 2500 }, site)
    expect(m).toContain('Le 20 décembre à 20h25')
    expect(m).toContain('Pass 2027 Probatoire D')
    expect(m).toContain("n'a pas abouti")
    expect(m).toContain('https://exemple.test/fr/abonnement')
    expect(m).not.toContain('—')
  })
  it('demande pourquoi l’élève n’a pas pris de Pass, et ne relance pas un client', () => {
    expect(messageWhatsApp('Awa', { type: 'sans_pass', date: '2026-12-21T19:07:20Z', prix: 2500 }, site)).toMatch(/^Bonjour Awa,[\s\S]*pas encore pris ton Pass[\s\S]*pourquoi/)
    expect(messageWhatsApp(null, { type: 'client' }, site)).not.toMatch(/pay/i)
  })
})
