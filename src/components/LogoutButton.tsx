'use client'
import { useRouter } from 'next/navigation'
import { useI18n } from './I18nProvider'

export function LogoutButton() {
  const { t, locale } = useI18n()
  const router = useRouter()
  return (
    <button
      className="whitespace-nowrap text-sm text-slate-500 hover:text-slate-800"
      aria-label={t.nav.logout}
      onClick={async () => {
        await fetch('/api/auth/logout', { method: 'POST' })
        router.push(`/${locale}`)
        router.refresh()
      }}
    >
      {t.nav.logout}
    </button>
  )
}
