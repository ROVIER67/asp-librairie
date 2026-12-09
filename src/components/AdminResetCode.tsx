'use client'
// Administration : génère un code de réinitialisation du mot de passe d'un élève
// et prépare le message WhatsApp à lui envoyer.
import { useState } from 'react'

export function ResetCodeButton({ userId, name, phone }: { userId: string; name: string | null; phone: string | null }) {
  const [busy, setBusy] = useState(false)
  const [result, setResult] = useState<{ code: string; expiresAt: string } | null>(null)
  const [error, setError] = useState<string | null>(null)

  async function generate() {
    const who = `${name ?? 'cet élève'}${phone ? ` (${phone})` : ''}`
    if (!window.confirm(`Générer un code de réinitialisation pour ${who} ?\n\nVérifie d’abord que la demande t’a été envoyée sur WhatsApp DEPUIS ce numéro.\nUn éventuel code précédent ne marchera plus.`)) return
    setBusy(true); setError(null)
    const res = await fetch(`/api/admin/users/${userId}/reset-code`, { method: 'POST' }).catch(() => null)
    setBusy(false)
    if (!res?.ok) return setError(res?.status === 403 ? 'Session admin expirée : actualise.' : 'Échec, réessaie.')
    setResult(await res.json())
  }

  if (result) {
    const link = `${window.location.origin}/fr/mot-de-passe-oublie`
    const until = new Date(result.expiresAt).toLocaleString('fr-FR', { timeZone: 'Africa/Douala', day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' })
    const text = `Bonjour${name ? ' ' + name : ''}, voici ton code ReussirTonExamenMax : ${result.code}\nIl est valable jusqu’au ${until}. Saisis-le ici avec ton nouveau mot de passe : ${link}`
    const digits = (phone ?? '').replace(/[^\d]/g, '')
    return (
      <div className="min-w-[220px] space-y-1 rounded-lg bg-amber-50 p-2 text-xs" role="status">
        <p>Code : <b className="text-base tracking-widest">{result.code}</b></p>
        <p className="text-slate-600">Valable jusqu’au {until}</p>
        <div className="flex flex-wrap gap-2">
          {digits && <a className="font-semibold text-emerald-700" target="_blank" rel="noreferrer" href={`https://wa.me/${digits}?text=${encodeURIComponent(text)}`}>💬 Envoyer sur WhatsApp</a>}
          <button type="button" className="font-semibold text-brand-700" onClick={() => navigator.clipboard?.writeText(text)}>Copier le message</button>
        </div>
      </div>
    )
  }
  return (
    <span>
      <button type="button" disabled={busy} onClick={generate} className="whitespace-nowrap text-xs font-semibold text-brand-700 hover:underline" title="Mot de passe oublié : générer un code pour l’élève">
        {busy ? '…' : '🔑 Code mot de passe'}
      </button>
      {error && <span className="block text-xs text-red-600">{error}</span>}
    </span>
  )
}
