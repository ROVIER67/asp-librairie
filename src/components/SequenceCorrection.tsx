'use client'
// Corrigé d'une épreuve de séquence : l'élève envoie d'abord la photo de sa copie
// (compressée ici, dans le téléphone), puis le corrigé s'ouvre ; après lecture,
// il se donne une note sur 20 qui alimente son suivi.
import { useState } from 'react'
import { useI18n } from './I18nProvider'

const MAX_FILES = 4
const MAX_SIDE = 1600
const MAX_BYTES = 1_400_000

async function compress(file: File): Promise<Blob> {
  const bitmap = await createImageBitmap(file)
  const scale = Math.min(1, MAX_SIDE / Math.max(bitmap.width, bitmap.height))
  const canvas = document.createElement('canvas')
  canvas.width = Math.round(bitmap.width * scale)
  canvas.height = Math.round(bitmap.height * scale)
  canvas.getContext('2d')!.drawImage(bitmap, 0, 0, canvas.width, canvas.height)
  for (const q of [0.7, 0.55, 0.4]) {
    const blob = await new Promise<Blob | null>((r) => canvas.toBlob(r, 'image/jpeg', q))
    if (blob && blob.size <= MAX_BYTES) return blob
  }
  throw new Error('photo_too_big')
}

export function SequenceCorrection({
  id, sent: sentInitially, score: scoreInitially, returnTo,
}: { id: string; sent: boolean; score: number | null; returnTo: string }) {
  const { t } = useI18n()
  const s = t.sequences
  const [sent, setSent] = useState(sentInitially)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [score, setScore] = useState<number | null>(scoreInitially)
  const [scoreInput, setScoreInput] = useState('')

  async function send(list: FileList | null) {
    const files = Array.from(list ?? []).slice(0, MAX_FILES)
    if (!files.length) return
    setBusy(true); setError(null)
    try {
      const form = new FormData()
      for (const [i, f] of files.entries()) form.append('photos', await compress(f), `copie-${i + 1}.jpg`)
      const res = await fetch(`/api/sequences/${id}/copie`, { method: 'POST', body: form })
      if (!res.ok) throw new Error((await res.json().catch(() => ({}))).error ?? 'upload_failed')
      setSent(true)
    } catch (e) {
      setError((e as Error).message === 'photo_too_big' ? s.errorTooBig : s.errorUpload)
    } finally { setBusy(false) }
  }

  async function saveScore() {
    const n = Number(scoreInput.replace(',', '.'))
    if (!Number.isFinite(n) || n < 0 || n > 20) { setError(s.errorScore); return }
    setBusy(true); setError(null)
    const res = await fetch(`/api/sequences/${id}/note`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ score20: n }) })
    setBusy(false)
    if (res.ok) setScore(Math.round(n * 4) / 4); else setError(s.errorUpload)
  }

  if (!sent) {
    // Bouton principal : ouvre directement l'appareil photo (sans « multiple », sinon Android
    // affiche le sélecteur de fichiers) ; la photo part dès qu'elle est prise.
    return (
      <span id={`copie-${id}`} className="block w-full">
        <label className={`inline-flex cursor-pointer items-center gap-1 text-sm font-semibold text-brand-700 ${busy ? 'opacity-50' : ''}`}>
          {busy ? s.sending : `📸 ${s.sendCopy}`}
          <input type="file" accept="image/*" capture="environment" className="hidden" disabled={busy}
            onChange={(e) => { send(e.target.files); e.target.value = '' }} />
        </label>
        <span className="mt-1 block text-xs text-slate-500">
          {s.copyHintShort}{' '}
          <label className="cursor-pointer underline">
            {s.fromGallery}
            <input type="file" accept="image/*" multiple className="hidden" disabled={busy}
              onChange={(e) => { send(e.target.files); e.target.value = '' }} />
          </label>
        </span>
        {error && <span className="mt-1 block text-xs font-semibold text-red-600">{error}</span>}
      </span>
    )
  }

  return (
    <span className="block w-full text-sm">
      <a href={`/api/sequences/${id}/correction?retour=${encodeURIComponent(returnTo)}`} target="_blank" rel="noopener" className="font-semibold text-brand-700">✅ {s.correction}</a>
      {score !== null ? (
        <span className="ml-3 text-xs font-semibold text-slate-600">{s.myScore.replace('{n}', String(score).replace('.', ','))}</span>
      ) : (
        <span className="mt-2 flex flex-wrap items-center gap-2">
          <span className="text-xs text-slate-600">{s.scorePrompt}</span>
          <input inputMode="decimal" value={scoreInput} onChange={(e) => setScoreInput(e.target.value)} placeholder="12,5"
            className="w-16 rounded-lg border border-slate-300 px-2 py-1 text-sm" />
          <span className="text-xs text-slate-600">/ 20</span>
          <button type="button" onClick={saveScore} disabled={busy || !scoreInput} className="rounded-lg bg-brand-600 px-3 py-1 text-xs font-semibold text-white disabled:opacity-50">{s.saveScore}</button>
        </span>
      )}
      {error && <span className="mt-1 block text-xs font-semibold text-red-600">{error}</span>}
    </span>
  )
}
