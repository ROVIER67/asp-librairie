'use client'
// Administration : « C'est moi » retire du compteur un navigateur de l'admin
// que le site n'a pas reconnu (ex. lien ouvert depuis Facebook ou WhatsApp).
import { useState } from 'react'
import { useRouter } from 'next/navigation'

export function VisitMineButton({ visitorId, when }: { visitorId: string; when: string }) {
  const router = useRouter()
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)
  async function mark() {
    if (!window.confirm(`La visite du ${when}, c'était vous ?\n\nToutes les visites de cet appareil seront effacées du compteur et il ne sera plus jamais compté. On ne peut pas revenir en arrière.`)) return
    setBusy(true); setError(null)
    const res = await fetch(`/api/admin/visiteurs/${visitorId}/moi`, { method: 'POST' }).catch(() => null)
    setBusy(false)
    if (!res?.ok) return setError(res?.status === 403 ? 'Session admin expirée : actualisez.' : 'Échec, réessayez.')
    router.refresh()
  }
  return (
    <span>
      <button type="button" disabled={busy} onClick={mark} className="whitespace-nowrap rounded-full border border-slate-300 px-2.5 py-0.5 text-xs font-semibold text-slate-700">{busy ? '…' : "C'est moi"}</button>
      {error && <span className="block text-xs text-red-600">{error}</span>}
    </span>
  )
}
