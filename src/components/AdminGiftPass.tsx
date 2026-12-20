'use client'
// Administration : offrir un pass à un élève (test pilote) et annuler un pass offert.
import { useState } from 'react'
import { useRouter } from 'next/navigation'

export interface GiftPlan { id: string; name: string; duration: string }

const fmtDate = (iso: string) => new Date(iso).toLocaleDateString('fr-FR', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'Africa/Douala' })

export function GiftPassButton({ userId, name, phone, plans }: { userId: string; name: string | null; phone: string | null; plans: GiftPlan[] }) {
  const router = useRouter()
  const [open, setOpen] = useState(false)
  const [planId, setPlanId] = useState(plans[0]?.id ?? '')
  const [note, setNote] = useState('Test pilote')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [done, setDone] = useState<{ endsAt: string; planName: string } | null>(null)

  async function grant() {
    const plan = plans.find((p) => p.id === planId)
    if (!plan || !window.confirm(`Offrir le ${plan.name} (${plan.duration}) à ${name ?? 'cet élève'}${phone ? ` (${phone})` : ''} ?\n\nCe pass est gratuit : il ne compte pas dans les ventes.`)) return
    setBusy(true); setError(null)
    const res = await fetch(`/api/admin/users/${userId}/gift-pass`, {
      method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ planId, note }),
    }).catch(() => null)
    setBusy(false)
    if (!res?.ok) return setError(res?.status === 403 ? 'Session admin expirée : actualise.' : 'Échec, réessaie.')
    setDone(await res.json())
    router.refresh()
  }

  if (done) {
    const text = `Bonjour${name ? ' ' + name : ''} ! African Scientific Publisher t’offre le ${done.planName} sur ReussirTonExamenMax, valable jusqu’au ${fmtDate(done.endsAt)}. Connecte-toi pour en profiter : ${window.location.origin}/fr/connexion\nMerci de nous dire ce que tu en penses : ton avis nous aide à améliorer l’application !`
    const digits = (phone ?? '').replace(/[^\d]/g, '')
    return (
      <div className="min-w-[220px] space-y-1 rounded-lg bg-emerald-50 p-2 text-xs" role="status">
        <p>🎁 <b>{done.planName}</b> offert jusqu’au {fmtDate(done.endsAt)}</p>
        <div className="flex flex-wrap gap-2">
          {digits && <a className="font-semibold text-emerald-700" target="_blank" rel="noreferrer" href={`https://wa.me/${digits}?text=${encodeURIComponent(text)}`}>💬 Prévenir sur WhatsApp</a>}
          <button type="button" className="font-semibold text-brand-700" onClick={() => navigator.clipboard?.writeText(text)}>Copier le message</button>
        </div>
      </div>
    )
  }
  if (!open) {
    return (
      <button type="button" onClick={() => setOpen(true)} className="whitespace-nowrap text-xs font-semibold text-brand-700 hover:underline" title="Offrir un pass gratuit (test pilote)">
        🎁 Offrir un pass
      </button>
    )
  }
  return (
    <div className="min-w-[220px] space-y-2 rounded-lg border border-slate-200 bg-white p-2 text-xs">
      <select aria-label="Pass à offrir" className="w-full rounded border border-slate-300 p-1" value={planId} onChange={(e) => setPlanId(e.target.value)}>
        {plans.map((p) => <option key={p.id} value={p.id}>{p.name} ({p.duration})</option>)}
      </select>
      <input aria-label="Note" className="w-full rounded border border-slate-300 p-1" value={note} maxLength={120} onChange={(e) => setNote(e.target.value)} placeholder="Note (ex. pilote lycée de Mbalmayo)" />
      <div className="flex gap-2">
        <button type="button" disabled={busy} onClick={grant} className="rounded bg-brand-600 px-2 py-1 font-semibold text-white">{busy ? '…' : 'Offrir'}</button>
        <button type="button" onClick={() => setOpen(false)} className="px-2 py-1 text-slate-600">Annuler</button>
      </div>
      {error && <p className="text-red-600" role="alert">{error}</p>}
    </div>
  )
}

export function CancelGiftButton({ passId, name }: { passId: string; name: string | null }) {
  const router = useRouter()
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)
  async function cancel() {
    if (!window.confirm(`Annuler le pass offert à ${name ?? 'cet élève'} ? Il perd l’accès immédiatement.`)) return
    setBusy(true); setError(null)
    const res = await fetch(`/api/admin/passes/${passId}/cancel`, { method: 'POST' }).catch(() => null)
    setBusy(false)
    if (!res?.ok) return setError('Échec')
    router.refresh()
  }
  return (
    <span>
      <button type="button" disabled={busy} onClick={cancel} className="text-xs font-semibold text-red-700 hover:underline">{busy ? '…' : 'Annuler le pass'}</button>
      {error && <span className="ml-1 text-xs text-red-600">{error}</span>}
    </span>
  )
}
