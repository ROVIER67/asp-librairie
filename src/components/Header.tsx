import Link from 'next/link'
import { getCurrentUser } from '@/lib/auth/session'
import { getAdminUser } from '@/lib/admin'
import type { Dict } from '@/messages/fr'
import type { Locale } from '@/lib/types'
import { LogoutButton } from './LogoutButton'

export function Logo({ compact = false }: { compact?: boolean }) {
  return (
    <span className="flex items-center gap-2 font-extrabold tracking-tight">
      <span aria-hidden className="flex h-8 w-8 items-center justify-center rounded-lg bg-brand-600 text-sm text-white">R<span className="text-sun-400">+</span></span>
      <span className={`text-[15px] leading-none sm:inline sm:text-base ${compact ? 'hidden' : ''}`}>ReussirTonExamen<span className="text-brand-600">Max</span></span>
    </span>
  )
}

export async function Header({ locale, t }: { locale: Locale; t: Dict }) {
  const user = await getCurrentUser()
  const admin = user ? await getAdminUser() : null
  const other = locale === 'fr' ? 'en' : 'fr'
  return (
    <header className="sticky top-0 z-30 border-b border-slate-200 bg-white/95 backdrop-blur">
      <div className="mx-auto flex max-w-5xl items-center justify-between gap-3 px-4 py-3">
        <Link href={`/${locale}`} aria-label="ReussirTonExamenMax"><Logo compact={!!user} /></Link>
        <nav className="flex min-w-0 items-center gap-3 text-sm font-medium sm:gap-5">
          <Link href={`/${locale}/examens`} className="hidden text-slate-700 hover:text-brand-700 sm:inline">{t.nav.exams}</Link>
          {admin && <Link href={`/${locale}/admin`} className="whitespace-nowrap rounded-lg bg-slate-900 px-2.5 py-1 text-xs font-semibold text-white">Admin</Link>}
          {user && <Link href={`/${locale}/tableau-de-bord`} className="whitespace-nowrap text-slate-700 hover:text-brand-700">📈 <span className="hidden min-[360px]:inline">{t.nav.dashboard}</span></Link>}
          <Link href={`/${locale}/abonnement`} className="hidden text-slate-700 hover:text-brand-700 sm:inline">{t.nav.pricing}</Link>
          {user ? <LogoutButton /> : <Link href={`/${locale}/connexion`} className="whitespace-nowrap rounded-lg bg-brand-600 px-3 py-1.5 text-white">{t.nav.login}</Link>}
          <Link href={`/${other}`} className="text-xs text-slate-500 hover:text-slate-800" hrefLang={other}>{other.toUpperCase()}</Link>
        </nav>
      </div>
    </header>
  )
}
