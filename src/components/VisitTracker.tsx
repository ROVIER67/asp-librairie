'use client'
// Compte les pages vues (une ligne par page ouverte), avec un identifiant
// aléatoire gardé dans le navigateur pour compter les visiteurs uniques.
// La visite n'est comptée qu'après un vrai geste (toucher, clic, défilement,
// touche) : les robots et les aperçus de lien qui ouvrent la page sans
// rien faire ne sont pas comptés (demande de Rovier, 20 déc. 2026).
import { useEffect } from 'react'
import { usePathname } from 'next/navigation'

const GESTES = ['pointerdown', 'touchstart', 'keydown', 'scroll', 'wheel'] as const
let humain = false

function envoyer(path: string) {
  try {
    let id = localStorage.getItem('rtem_vid')
    if (!id) { id = crypto.randomUUID(); localStorage.setItem('rtem_vid', id) }
    // Le site d'origine (WhatsApp, Facebook…) n'est envoyé qu'une fois par visite
    const first = !sessionStorage.getItem('rtem_ref')
    sessionStorage.setItem('rtem_ref', '1')
    const body = JSON.stringify({ visitorId: id, path, referrer: first ? document.referrer : '' })
    if (!navigator.sendBeacon?.('/api/track', new Blob([body], { type: 'application/json' }))) {
      fetch('/api/track', { method: 'POST', body, keepalive: true }).catch(() => {})
    }
  } catch { /* stockage indisponible : visite non comptée */ }
}

export function VisitTracker() {
  const pathname = usePathname()
  useEffect(() => {
    if (navigator.webdriver) return
    // Page admin : signalée tout de suite, pour que cet appareil soit retenu
    // comme celui de l'administrateur (le serveur ne la compte jamais).
    if (/^\/(fr|en)\/admin/.test(pathname)) envoyer(pathname)
    if (humain) { envoyer(pathname); return }
    const surGeste = () => {
      humain = true
      GESTES.forEach((g) => window.removeEventListener(g, surGeste))
      envoyer(pathname)
    }
    GESTES.forEach((g) => window.addEventListener(g, surGeste, { passive: true }))
    return () => GESTES.forEach((g) => window.removeEventListener(g, surGeste))
  }, [pathname])
  return null
}
