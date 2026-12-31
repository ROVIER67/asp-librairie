'use client'
// Corrigé d'une épreuve de séquence : l'élève envoie d'abord la photo de sa copie
// (compressée ici, dans le téléphone), puis le corrigé s'ouvre ; après lecture,
// il se donne une note sur 20 qui alimente son suivi.
import { useEffect, useRef, useState } from 'react'
import { useI18n } from './I18nProvider'

const MAX_FILES = 4
const MAX_SIDE = 1600
const MAX_BYTES = 1_400_000

// Certains navigateurs refusent createImageBitmap sur des photos qu'ils savent pourtant afficher.
async function loadImage(file: Blob): Promise<HTMLImageElement> {
  const url = URL.createObjectURL(file)
  try {
    const img = new Image()
    img.src = url
    await img.decode()
    return img
  } finally { setTimeout(() => URL.revokeObjectURL(url), 10_000) }
}

// Caméra de la page refusée une fois (permission bloquée, navigateur de WhatsApp ou Facebook) :
// on passe ensuite directement par l'appareil photo du téléphone, qui n'a pas besoin d'autorisation du site.
const CAMERA_KO = 'rtem_camera_ko'
function cameraRefused(): boolean {
  try { return localStorage.getItem(CAMERA_KO) === '1' } catch { return false }
}
function rememberCameraRefused() {
  try { localStorage.setItem(CAMERA_KO, '1') } catch { /* stockage indisponible */ }
}

async function compress(file: Blob): Promise<Blob> {
  const bitmap = await createImageBitmap(file).catch(() => loadImage(file))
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

  const [camera, setCamera] = useState(false)
  // Décidé après l'affichage, pour que le serveur et le téléphone rendent d'abord la même chose.
  const [pageCamera, setPageCamera] = useState(false)
  useEffect(() => { setPageCamera(canUseCamera() && !cameraRefused()) }, [])

  function closeCamera() { setCamera(false); setPageCamera(canUseCamera() && !cameraRefused()) }
  // Photos venues du téléphone : on ferme l'écran noir d'abord, pour que l'envoi et une éventuelle erreur se voient.
  function sendPicked(input: HTMLInputElement) {
    const files = Array.from(input.files ?? [])
    input.value = ''
    if (!files.length) return
    closeCamera(); send(files)
  }

  async function send(list: FileList | Blob[] | null) {
    const files = Array.from(list ?? []).slice(0, MAX_FILES)
    if (!files.length) return
    setBusy(true); setError(null)
    try {
      const form = new FormData()
      for (const [i, f] of files.entries()) form.append('photos', await compress(f), `copie-${i + 1}.jpg`)
      const res = await fetch(`/api/sequences/${id}/copie`, { method: 'POST', body: form })
      if (!res.ok) throw new Error((await res.json().catch(() => ({}))).error ?? 'upload_failed')
      setSent(true); closeCamera()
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
        <span className="mb-1 block text-sm font-semibold text-slate-800">👉 {s.camInstruction}</span>
        {pageCamera ? (
          <button type="button" onClick={() => setCamera(true)} disabled={busy}
            className={`btn-primary inline-flex items-center gap-2 px-4 py-2 text-left text-sm ${busy ? 'opacity-50' : ''}`}>
            {busy ? s.sending : `📸 ${s.sendCopy}`}
          </button>
        ) : (
          <label className={`btn-primary inline-flex cursor-pointer items-center gap-2 px-4 py-2 text-sm ${busy ? 'opacity-50' : ''}`}>
            {busy ? s.sending : `📸 ${s.sendCopy}`}
            <input type="file" accept="image/*" capture="environment" className="hidden" disabled={busy}
              onChange={(e) => sendPicked(e.target)} />
          </label>
        )}
        {camera && <CameraSheet busy={busy} error={error} onClose={closeCamera} onSend={(shots) => send(shots)} onPick={sendPicked}
          labels={{ phone: s.camPhone, gallery: s.fromGallery, take: s.camTake, send: s.camSend, cancel: s.camCancel, pages: s.camPages, denied: s.camDenied }} />}
        <span className="mt-1 block text-xs text-slate-500">
          {s.copyHintShort}{' '}
          <label className="cursor-pointer underline">
            {s.fromGallery}
            <input type="file" accept="image/*" multiple className="hidden" disabled={busy}
              onChange={(e) => sendPicked(e.target)} />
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
          <input inputMode="decimal" value={scoreInput} onChange={(e) => setScoreInput(e.target.value)} aria-label={s.scorePrompt}
            className="w-16 rounded-lg border border-slate-300 px-2 py-1 text-sm" />
          <span className="text-xs text-slate-600">/ 20</span>
          <button type="button" onClick={saveScore} disabled={busy || !scoreInput} className="rounded-lg bg-brand-600 px-3 py-1 text-xs font-semibold text-white disabled:opacity-50">{s.saveScore}</button>
        </span>
      )}
      {error && <span className="mt-1 block text-xs font-semibold text-red-600">{error}</span>}
    </span>
  )
}

function canUseCamera(): boolean {
  return typeof navigator !== 'undefined' && !!navigator.mediaDevices?.getUserMedia
}

/** Appareil photo dans la page : aucun écran de fichiers, l'élève vise sa copie et appuie. */
function CameraSheet({ busy, error, onClose, onSend, onPick, labels }: {
  busy: boolean
  error: string | null
  onClose: () => void
  onSend: (shots: Blob[]) => void
  onPick: (input: HTMLInputElement) => void
  labels: { phone: string; gallery: string; take: string; send: string; cancel: string; pages: string; denied: string }
}) {
  const video = useRef<HTMLVideoElement>(null)
  const [shots, setShots] = useState<Blob[]>([])
  const [failed, setFailed] = useState(false)

  useEffect(() => {
    let stream: MediaStream | null = null
    navigator.mediaDevices.getUserMedia({ video: { facingMode: { ideal: 'environment' }, width: { ideal: 1920 } }, audio: false })
      .then((st) => { stream = st; if (video.current) { video.current.srcObject = st; video.current.play().catch(() => {}) } })
      .catch(() => { rememberCameraRefused(); setFailed(true) })
    return () => stream?.getTracks().forEach((tr) => tr.stop())
  }, [])

  function take() {
    const v = video.current
    if (!v || !v.videoWidth) return
    const c = document.createElement('canvas')
    c.width = v.videoWidth; c.height = v.videoHeight
    c.getContext('2d')!.drawImage(v, 0, 0)
    c.toBlob((b) => { if (b) setShots((xs) => [...xs, b].slice(0, MAX_FILES)) }, 'image/jpeg', 0.85)
  }

  return (
    <span className="fixed inset-0 z-50 flex flex-col bg-black">
      {failed ? (
        <span className="m-auto flex max-w-xs flex-col items-center gap-5 p-6 text-center text-white">
          <span className="text-base">{labels.denied}</span>
          <label className="btn-primary inline-flex w-full cursor-pointer items-center justify-center px-4 py-3 text-base">
            📸 {labels.phone}
            <input type="file" accept="image/*" capture="environment" className="hidden" onChange={(e) => onPick(e.target)} />
          </label>
          <label className="w-full cursor-pointer rounded-xl border border-white px-4 py-3 text-base font-semibold">
            {labels.gallery}
            <input type="file" accept="image/*" multiple className="hidden" onChange={(e) => onPick(e.target)} />
          </label>
        </span>
      ) : (
        <video ref={video} playsInline muted className="min-h-0 flex-1 object-contain" />
      )}
      <span className="flex items-center justify-between gap-3 bg-black p-4 text-white">
        <button type="button" onClick={onClose} className="text-sm">{labels.cancel}</button>
        {!failed && (
          <button type="button" onClick={take} disabled={busy || shots.length >= MAX_FILES} aria-label={labels.take}
            className="h-16 w-16 rounded-full border-4 border-white bg-white/30 disabled:opacity-40" />
        )}
        {!failed && (
          <button type="button" onClick={() => onSend(shots)} disabled={busy || shots.length === 0}
            className="rounded-xl bg-brand-600 px-4 py-2 text-sm font-semibold disabled:opacity-40">
            {labels.send.replace('{n}', String(shots.length))}
          </button>
        )}
      </span>
      {error && <span className="bg-black px-4 pb-2 text-center text-sm font-semibold text-red-300">{error}</span>}
      {!failed && <span className="bg-black pb-4 text-center text-xs text-white/70">{labels.pages.replace('{n}', String(shots.length)).replace('{max}', String(MAX_FILES))}</span>}
    </span>
  )
}
