'use client'
// Relectures des enseignants : envoi du fichier Excel rempli et décisions de l'administrateur.
import { useRef, useState } from 'react'
import { useRouter } from 'next/navigation'
import type { SujetReviewStatus } from '@/lib/types'

interface ImportResult {
  stats: { lignesLues: number; ok: number; aCorriger: number; aDiscuter: number }
  saved: { created: number; updated: number; unchanged: number }
  errors: string[]
  errorCount: number
}

export function ReviewImportForm() {
  const router = useRouter()
  const input = useRef<HTMLInputElement>(null)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [result, setResult] = useState<ImportResult | null>(null)

  async function submit(e: React.FormEvent) {
    e.preventDefault()
    const file = input.current?.files?.[0]
    if (!file) return setError('Choisis d’abord le fichier Excel rempli.')
    setBusy(true); setError(null); setResult(null)
    try {
      const body = new FormData()
      body.append('file', file)
      const res = await fetch('/api/admin/relectures/import', { method: 'POST', body })
      const data = await res.json().catch(() => ({}))
      if (!res.ok) { setError(data.error === 'locked' ? 'Session d’administration expirée : actualise la page.' : data.error ?? 'Import impossible.'); return }
      setResult(data as ImportResult)
      if (input.current) input.current.value = ''
      router.refresh()
    } catch {
      setError('Erreur réseau. Réessaie.')
    } finally {
      setBusy(false)
    }
  }

  return (
    <form onSubmit={submit} className="space-y-3">
      <div className="flex flex-wrap items-center gap-2">
        <input ref={input} type="file" name="file" accept=".xlsx,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"
          className="max-w-full text-sm file:mr-3 file:rounded-lg file:border-0 file:bg-slate-100 file:px-3 file:py-2 file:text-sm file:font-medium" />
        <button className="btn-primary text-sm" disabled={busy}>{busy ? 'Import en cours…' : '⬆ Importer les relectures'}</button>
      </div>
      {error && <p className="text-sm text-red-600" role="alert">{error}</p>}
      {result && (
        <div className="rounded-lg bg-slate-50 p-3 text-sm" role="status">
          <p className="font-semibold">
            Import terminé : {result.stats.aCorriger} « À corriger », {result.stats.aDiscuter} « À discuter », {result.stats.ok} « OK »
            {' '}sur {result.stats.lignesLues} questions du fichier.
          </p>
          <p className="text-slate-600">
            {result.saved.created} nouvelles relectures, {result.saved.updated} mises à jour, {result.saved.unchanged} déjà enregistrées à l’identique.
          </p>
          {result.errorCount > 0 && (
            <details className="mt-1 text-amber-700">
              <summary>{result.errorCount} ligne(s) ignorée(s)</summary>
              <ul className="mt-1 list-disc pl-5">{result.errors.map((e, i) => <li key={i}>{e}</li>)}</ul>
            </details>
          )}
        </div>
      )}
    </form>
  )
}

const ACTIONS: Record<SujetReviewStatus, { status: SujetReviewStatus; label: string; className: string }[]> = {
  pending: [
    { status: 'accepted', label: '✓ Valider', className: 'btn-primary' },
    { status: 'rejected', label: '✕ Rejeter', className: 'btn-ghost' },
  ],
  accepted: [
    { status: 'applied', label: '✓ Marquer comme reportée', className: 'btn-primary' },
    { status: 'pending', label: 'Annuler', className: 'btn-ghost' },
  ],
  rejected: [{ status: 'pending', label: 'Réexaminer', className: 'btn-ghost' }],
  applied: [{ status: 'accepted', label: 'Annuler', className: 'btn-ghost' }],
}

export function ReviewDecision({ id, status }: { id: string; status: SujetReviewStatus }) {
  const router = useRouter()
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState(false)
  async function decide(next: SujetReviewStatus) {
    setBusy(true); setError(false)
    const res = await fetch(`/api/admin/relectures/${id}`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ status: next }) }).catch(() => null)
    setBusy(false)
    if (res?.ok) router.refresh(); else setError(true)
  }
  return (
    <div className="flex flex-wrap items-center gap-2">
      {ACTIONS[status].map((a) => (
        <button key={a.status} type="button" disabled={busy} onClick={() => decide(a.status)} className={`${a.className} px-3 py-1.5 text-sm`}>{a.label}</button>
      ))}
      {error && <span className="text-xs text-red-600">Échec, réessaie.</span>}
    </div>
  )
}
