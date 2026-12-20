import 'server-only'
import { notFound } from 'next/navigation'
import { getDictionary, isLocale } from './i18n'
import type { Locale } from './types'

export type LocaleParams = Promise<{ locale: string }>

export async function resolveLocale(params: Promise<{ locale: string }>): Promise<{ locale: Locale; t: ReturnType<typeof getDictionary> }> {
  const { locale } = await params
  if (!isLocale(locale)) notFound()
  return { locale, t: getDictionary(locale) }
}
