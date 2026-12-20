'use client'
// Compte les pages vues (une ligne par page ouverte), avec un identifiant
// aléatoire gardé dans le navigateur pour compter les visiteurs uniques.
import { useEffect } from 'react'
import { usePathname } from 'next/navigation'

export function VisitTracker() {
  const pathname = usePathname()
  useEffect(() => {
    try {
      let id = localStorage.getItem('rtem_vid')
      if (!id) { id = crypto.randomUUID(); localStorage.setItem('rtem_vid', id) }
      // Le site d'origine (WhatsApp, Facebook…) n'est envoyé qu'une fois par visite
      const first = !sessionStorage.getItem('rtem_ref')
      sessionStorage.setItem('rtem_ref', '1')
      const body = JSON.stringify({ visitorId: id, path: pathname, referrer: first ? document.referrer : '' })
      if (!navigator.sendBeacon?.('/api/track', new Blob([body], { type: 'application/json' }))) {
        fetch('/api/track', { method: 'POST', body, keepalive: true }).catch(() => {})
      }
    } catch { /* stockage indisponible : visite non comptée */ }
  }, [pathname])
  return null
}
