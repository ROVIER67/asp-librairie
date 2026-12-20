'use client'
// Enregistre le service worker (PWA) et affiche un bandeau hors-ligne.
import { useEffect, useState } from 'react'
import { useI18n } from './I18nProvider'

export function RegisterSW() {
  const { t } = useI18n()
  const [offline, setOffline] = useState(false)

  useEffect(() => {
    if ('serviceWorker' in navigator && process.env.NODE_ENV === 'production') {
      navigator.serviceWorker.register('/sw.js').catch(() => {})
    }
    const update = () => setOffline(!navigator.onLine)
    update()
    window.addEventListener('online', update)
    window.addEventListener('offline', update)
    return () => {
      window.removeEventListener('online', update)
      window.removeEventListener('offline', update)
    }
  }, [])

  if (!offline) return null
  return <div role="status" className="bg-amber-100 px-4 py-2 text-center text-sm text-amber-900">{t.common.offline}</div>
}
