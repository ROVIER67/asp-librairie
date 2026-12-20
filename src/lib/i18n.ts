// i18n minimaliste : dictionnaires typés, pas de dépendance.
// Le français est la référence ; en.ts doit avoir exactement les mêmes clés (vérifié par TypeScript).
import { fr, type Dict } from '@/messages/fr'
import { en } from '@/messages/en'
import type { Locale } from './types'

export const locales: Locale[] = ['fr', 'en']
export const defaultLocale: Locale = 'fr'
export const isLocale = (x: string): x is Locale => (locales as string[]).includes(x)

const dictionaries: Record<Locale, Dict> = { fr, en }
export const getDictionary = (locale: Locale): Dict => dictionaries[locale]
export type { Dict }

/** Remplace les {variables} d'un message. */
export function fmt(message: string, vars: Record<string, string | number> = {}): string {
  return message.replace(/\{(\w+)\}/g, (_, k: string) => String(vars[k] ?? `{${k}}`))
}

/** Choisit la traduction d'un contenu de la base (repli sur le français). */
export function pick(locale: Locale, fr: string, en: string | null | undefined): string {
  return locale === 'en' && en ? en : fr
}
