// Regroupe les pages vues en visites (une visite = les pages ouvertes par un
// même navigateur sans interruption de plus de 30 minutes), pour l'admin.
import type { AdminVisitRow } from './types'

export interface PageVue { visitorId: string; userId: string | null; path: string; referrer: string | null; createdAt: string }
export type Visite = Omit<AdminVisitRow, 'phone' | 'fullName'> & { userId: string | null }

const PAUSE_MS = 30 * 60_000

export function regrouperVisites(pages: PageVue[]): Visite[] {
  const tri = [...pages].sort((a, b) => new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime())
  const compte = new Map<string, string>() // visiteur → compte connu, même s'il s'est connecté plus tard
  for (const p of tri) if (p.userId) compte.set(p.visitorId, p.userId)
  const enCours = new Map<string, Visite>()
  const toutes: Visite[] = []
  for (const p of tri) {
    let v = enCours.get(p.visitorId)
    if (!v || new Date(p.createdAt).getTime() - new Date(v.endedAt).getTime() > PAUSE_MS) {
      v = { visitorId: p.visitorId, userId: compte.get(p.visitorId) ?? null, startedAt: p.createdAt, endedAt: p.createdAt, pages: 0, referrer: null, paths: [] }
      enCours.set(p.visitorId, v)
      toutes.push(v)
    }
    v.endedAt = p.createdAt
    v.pages++
    v.referrer ??= p.referrer
    if (!v.paths.includes(p.path)) v.paths.push(p.path)
  }
  return toutes.reverse()
}

/** Nom lisible d'une page du site. */
export function nomPage(path: string, series: Map<string, string>): string {
  const [, , a, b, c, d] = path.split('/')
  if (!a) return 'Accueil'
  if (a === 'examens') {
    if (!b) return 'Choix de la série'
    const serie = series.get(b) ?? b
    if (c === 'officiels') return `${serie}, sujets officiels`
    if (c === 'sequence') return `${serie}, séquence ${d ?? ''}`.trim()
    return serie
  }
  const noms: Record<string, string> = {
    abonnement: 'Page du Pass', connexion: 'Connexion', inscription: 'Inscription', test: 'Test', epreuve: 'Épreuve', resultats: 'Résultats',
    'tableau-de-bord': 'Tableau de bord', 'mot-de-passe-oublie': 'Mot de passe oublié',
  }
  return noms[a] ?? a
}

export function nomOrigine(referrer: string | null): string {
  if (!referrer || referrer.endsWith('asp-editions-africa.com')) return 'Lien direct ou WhatsApp'
  if (/facebook|fb\./.test(referrer)) return 'Facebook'
  if (/whatsapp|wa\.me/.test(referrer)) return 'WhatsApp'
  if (/google/.test(referrer)) return 'Google'
  if (/tiktok/.test(referrer)) return 'TikTok'
  return referrer
}
