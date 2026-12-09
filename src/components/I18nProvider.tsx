'use client'
import { createContext, useContext } from 'react'
import type { Dict } from '@/messages/fr'
import type { Locale } from '@/lib/types'

const Ctx = createContext<{ t: Dict; locale: Locale } | null>(null)

export function I18nProvider({ t, locale, children }: { t: Dict; locale: Locale; children: React.ReactNode }) {
  return <Ctx.Provider value={{ t, locale }}>{children}</Ctx.Provider>
}

export function useI18n() {
  const v = useContext(Ctx)
  if (!v) throw new Error('useI18n hors de I18nProvider')
  return v
}

export function fmt(message: string, vars: Record<string, string | number> = {}): string {
  return message.replace(/\{(\w+)\}/g, (_, k: string) => String(vars[k] ?? `{${k}}`))
}
