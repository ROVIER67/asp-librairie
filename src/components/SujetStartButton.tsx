'use client'
// Démarre (ou reprend) une épreuve complète, puis ouvre la copie.
import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { useI18n } from './I18nProvider'

export function SujetStartButton({ slug, track, label, className = 'btn-sun px-4 py-2 text-sm' }: {
  slug: string
  track: string
  label: string
  className?: string
}) {
  const { t, locale } = useI18n()
  const router = useRouter()
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState(false)

  async function start() {
    setBusy(true)
    setError(false)
    try {
      const res = await fetch('/api/sujets', {
        method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ slug, track }),
      })
      const data = await res.json().catch(() => ({}))
      if (res.status === 401) return router.push(`/${locale}/connexion?next=${encodeURIComponent(location.pathname)}`)
      if (res.status === 402) return router.push(`/${locale}/abonnement?raison=${data.error}&serie=${track}`)
      if (!res.ok) throw new Error(data.error)
      router.push(`/${locale}/epreuve/${data.id}`)
    } catch {
      setError(true)
      setBusy(false)
    }
  }

  return (
    <span className="inline-flex flex-col">
      <button type="button" className={className} disabled={busy} onClick={start}>{busy ? t.track.starting : label}</button>
      {error && <span className="mt-1 text-xs text-red-600">{t.common.error}</span>}
    </span>
  )
}
