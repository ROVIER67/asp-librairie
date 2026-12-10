import type { Locale } from './types'

const tz = 'Africa/Douala'
const intl = (l: Locale) => (l === 'fr' ? 'fr-FR' : 'en-GB')

export const formatXaf = (amount: number, l: Locale) => `${new Intl.NumberFormat(intl(l)).format(amount)} FCFA`

export const formatDate = (iso: string, l: Locale) =>
  new Intl.DateTimeFormat(intl(l), { day: 'numeric', month: 'long', year: 'numeric', timeZone: tz }).format(new Date(iso))

export const formatDateTime = (iso: string, l: Locale) =>
  new Intl.DateTimeFormat(intl(l), { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit', timeZone: tz }).format(new Date(iso))

export const formatScore = (n: number, l: Locale) =>
  new Intl.NumberFormat(intl(l), { maximumFractionDigits: 2 }).format(n)

/** Nombre de jours (arrondi supérieur) avant une date AAAA-MM-JJ. */
export function daysUntil(isoDate: string, now = new Date()): number {
  return Math.ceil((new Date(`${isoDate}T08:00:00+01:00`).getTime() - now.getTime()) / 86_400_000)
}

/** Mélange de Fisher-Yates (copie). */
export function shuffle<T>(items: T[]): T[] {
  const a = [...items]
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1))
    ;[a[i], a[j]] = [a[j], a[i]]
  }
  return a
}

/** Fin d'un pass : la borne est exclusive (minuit du lendemain), on affiche le dernier jour inclus. */
export const formatPassEnd = (iso: string, l: Locale) => formatDate(new Date(new Date(iso).getTime() - 1000).toISOString(), l)
