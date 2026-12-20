'use client'
// Démarre une tentative via l'API, puis redirige vers le test.
// 401 → connexion ; 402 → page d'abonnement avec la raison.
import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { useI18n } from './I18nProvider'

export function StartButton({
  trackId, subjectId, chapterId, paperId, mode = 'practice', label, className = 'btn-primary', disabled,
}: {
  trackId: string
  subjectId?: string | null
  chapterId?: string | null
  paperId?: string | null
  mode?: 'practice' | 'timed'
  label: string
  className?: string
  disabled?: boolean
}) {
  const { t, locale } = useI18n()
  const router = useRouter()
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)

  async function start() {
    setBusy(true)
    setError(null)
    try {
      const res = await fetch('/api/attempts', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ trackId, subjectId, chapterId, paperId, mode }),
      })
      const data = await res.json().catch(() => ({}))
      if (res.status === 401) return router.push(`/${locale}/connexion?next=${encodeURIComponent(location.pathname)}`)
      if (res.status === 402) return router.push(`/${locale}/abonnement?raison=${data.error}&serie=${trackId}`)
      if (!res.ok) throw new Error(data.error)
      router.push(`/${locale}/test/${data.id}`)
    } catch (e) {
      const code = (e as Error).message
      setError(code === 'no_questions' ? t.errors.no_questions : t.common.error)
      setBusy(false)
    }
  }

  return (
    <span className="inline-flex flex-col">
      <button type="button" className={className} disabled={busy || disabled} onClick={start}>
        {busy ? t.track.starting : label}
      </button>
      {error && <span className="mt-1 text-xs text-red-600">{error}</span>}
    </span>
  )
}
