'use client'
// Formulaire du mot de passe d'administration, et bouton « Verrouiller ».
import { useState } from 'react'
import { useRouter } from 'next/navigation'

export function AdminUnlockForm({ configured }: { configured: boolean }) {
  const router = useRouter()
  const [password, setPassword] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)

  if (!configured) {
    return (
      <div className="card mx-auto max-w-md text-center">
        <p className="text-4xl">🔐</p>
        <h1 className="mt-2 text-xl font-bold">Mot de passe d’administration non configuré</h1>
        <p className="mt-2 text-sm text-slate-600">Ajoute la variable <code>ADMIN_PASSWORD</code> (8 caractères minimum) dans Railway, puis redéploie.</p>
      </div>
    )
  }

  async function submit(e: React.FormEvent) {
    e.preventDefault()
    setBusy(true); setError(null)
    try {
      const res = await fetch('/api/admin/unlock', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ password }) })
      if (res.ok) return router.refresh()
      const data = await res.json().catch(() => ({}))
      setError(data.error === 'locked' ? 'Trop d’essais. Réessaie dans 15 minutes.' : 'Mot de passe incorrect.')
      setPassword('')
    } catch {
      setError('Erreur réseau. Réessaie.')
    } finally {
      setBusy(false)
    }
  }

  return (
    <form onSubmit={submit} className="card mx-auto max-w-sm space-y-4">
      <div className="text-center">
        <p className="text-4xl">🔐</p>
        <h1 className="mt-2 text-xl font-bold">Administration</h1>
        <p className="text-sm text-slate-600">Saisis le mot de passe d’administration.</p>
      </div>
      <input className="input" type="password" autoComplete="current-password" value={password} onChange={(e) => setPassword(e.target.value)} placeholder="Mot de passe" required autoFocus />
      {error && <p className="text-sm text-red-600" role="alert">{error}</p>}
      <button className="btn-primary w-full" disabled={busy}>{busy ? '…' : 'Ouvrir'}</button>
      <p className="text-center text-xs text-slate-500">L’accès se referme automatiquement après 30 minutes.</p>
    </form>
  )
}

export function AdminLockButton() {
  const router = useRouter()
  return (
    <button className="btn-ghost text-sm" onClick={async () => { await fetch('/api/admin/lock', { method: 'POST' }); router.refresh() }}>
      🔒 Verrouiller
    </button>
  )
}
