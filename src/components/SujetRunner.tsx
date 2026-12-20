'use client'
// =====================================================================
// Copie d'une épreuve complète : tout le sujet sur une page, comme à l'examen.
// • Réponses gardées sur le téléphone (localStorage) et envoyées au serveur
//   par lots ; en cas de coupure, elles repartent au retour du réseau.
// • Chrono sur l'heure du SERVEUR ; copie rendue automatiquement à la fin.
// =====================================================================
import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { useRouter } from 'next/navigation'
import type { RenderedItem, RenderedSujet } from '@/lib/sujets/service'
import { fmt, useI18n } from './I18nProvider'

type Answer = string | number[]
type SaveState = 'saved' | 'saving' | 'offline'
const LETTERS = 'ABCDEFGH'
const storageKey = (id: string) => `rtem:sujet:${id}`
const blank = (a: Answer | undefined) => a === undefined || (Array.isArray(a) ? a.length === 0 : a.trim() === '')

export function SujetRunner({ attemptId, sujet, expiresAt, serverNow, initial }: {
  attemptId: string
  sujet: RenderedSujet
  expiresAt: string | null
  serverNow: number
  initial: Record<string, Answer>
}) {
  const { t } = useI18n()
  const router = useRouter()
  const [answers, setAnswers] = useState<Record<string, Answer>>(initial)
  const [saveState, setSaveState] = useState<SaveState>('saved')
  const [confirmOpen, setConfirmOpen] = useState(false)
  const [submitting, setSubmitting] = useState(false)
  const [timeUp, setTimeUp] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const pending = useRef<Set<string>>(new Set())
  const answersRef = useRef(answers)
  answersRef.current = answers
  const submittedRef = useRef(false)
  const clockOffset = useRef(serverNow - Date.now())

  const items = useMemo(() => sujet.exercises.flatMap((e) => e.items), [sujet])
  const unanswered = items.filter((i) => blank(answers[i.id])).length

  // ---------- Reprise depuis le téléphone ----------
  useEffect(() => {
    try {
      const saved = JSON.parse(localStorage.getItem(storageKey(attemptId)) ?? 'null') as { answers: Record<string, Answer>; pending: string[] } | null
      if (saved) {
        setAnswers((cur) => ({ ...cur, ...saved.answers }))
        saved.pending.forEach((id) => pending.current.add(id))
      }
    } catch { /* stockage indisponible */ }
  }, [attemptId])

  const persistLocal = useCallback((next: Record<string, Answer>) => {
    try { localStorage.setItem(storageKey(attemptId), JSON.stringify({ answers: next, pending: [...pending.current] })) } catch { /* plein */ }
  }, [attemptId])

  const flush = useCallback(async () => {
    if (!pending.current.size) return setSaveState('saved')
    if (!navigator.onLine) return setSaveState('offline')
    const ids = [...pending.current]
    setSaveState('saving')
    try {
      const res = await fetch(`/api/sujets/${attemptId}/answers`, {
        method: 'PUT', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ answers: Object.fromEntries(ids.map((id) => [id, answersRef.current[id] ?? ''])) }),
      })
      if (res.ok || res.status === 409) {
        ids.forEach((id) => pending.current.delete(id))
        persistLocal(answersRef.current)
        setSaveState(pending.current.size ? 'saving' : 'saved')
      } else setSaveState('offline')
    } catch { setSaveState('offline') }
  }, [attemptId, persistLocal])

  useEffect(() => {
    const id = setTimeout(flush, 2000)
    return () => clearTimeout(id)
  }, [answers, flush])
  useEffect(() => {
    window.addEventListener('online', flush)
    return () => window.removeEventListener('online', flush)
  }, [flush])

  function setAnswer(id: string, value: Answer) {
    const next = { ...answersRef.current, [id]: value }
    pending.current.add(id)
    setAnswers(next)
    persistLocal(next)
  }

  function toggleChoice(item: RenderedItem, index: number) {
    const cur = (answersRef.current[item.id] as number[] | undefined) ?? []
    setAnswer(item.id, item.multiple ? (cur.includes(index) ? cur.filter((x) => x !== index) : [...cur, index]) : [index])
  }

  // ---------- Remise de la copie ----------
  const submit = useCallback(async () => {
    if (submittedRef.current) return
    submittedRef.current = true
    setSubmitting(true)
    setConfirmOpen(false)
    setError(null)
    try {
      const res = await fetch(`/api/sujets/${attemptId}/submit`, {
        method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ answers: answersRef.current }),
      })
      if (!res.ok) throw new Error()
      try { localStorage.removeItem(storageKey(attemptId)) } catch { /* ignore */ }
      router.refresh()
    } catch {
      submittedRef.current = false
      setSubmitting(false)
      setError(t.common.error)
    }
  }, [attemptId, router, t.common.error])

  // ---------- Chrono ----------
  const [remainingMs, setRemainingMs] = useState<number | null>(() => (expiresAt ? new Date(expiresAt).getTime() - serverNow : null))
  useEffect(() => {
    if (!expiresAt) return
    const end = new Date(expiresAt).getTime()
    const tick = () => {
      const left = end - (Date.now() + clockOffset.current)
      setRemainingMs(left)
      if (left <= 0) { setTimeUp(true); submit() }
    }
    tick()
    const id = setInterval(tick, 1000)
    return () => clearInterval(id)
  }, [expiresAt, submit])

  const timer = useMemo(() => {
    if (remainingMs === null) return null
    const s = Math.max(0, Math.floor(remainingMs / 1000))
    const h = Math.floor(s / 3600)
    const mm = String(Math.floor((s % 3600) / 60)).padStart(2, '0')
    const ss = String(s % 60).padStart(2, '0')
    return h ? `${h}:${mm}:${ss}` : `${mm}:${ss}`
  }, [remainingMs])

  const done = items.length - unanswered

  return (
    <div className="mx-auto max-w-3xl px-4 pb-16">
      {/* Barre d'état collante */}
      <div className="sticky top-[57px] z-20 -mx-4 border-b border-slate-200 bg-slate-50/95 px-4 py-2.5 backdrop-blur">
        <div className="flex items-center justify-between gap-3 text-sm">
          <span className="min-w-0 truncate font-semibold">{sujet.title}</span>
          {timer && (
            <span aria-label={t.sujet.timeLeft} className={`chip shrink-0 text-sm tabular-nums ${remainingMs! < 5 * 60_000 ? 'animate-pulse bg-red-100 text-red-700' : 'bg-slate-900 text-white'}`}>⏱ {timer}</span>
          )}
        </div>
        <div className="mt-1.5 flex items-center justify-between gap-3 text-xs text-slate-500">
          <span>{done}/{items.length}</span>
          <span>{saveState === 'offline' ? `📴 ${t.sujet.offline}` : saveState === 'saving' ? t.sujet.saving : `✓ ${t.sujet.saved}`}</span>
        </div>
        <div className="mt-1 h-1.5 overflow-hidden rounded-full bg-slate-200">
          <div className="h-full rounded-full bg-brand-600 transition-all" style={{ width: `${Math.round((done / Math.max(items.length, 1)) * 100)}%` }} />
        </div>
      </div>

      {submitting && <p className="mt-6 text-center font-semibold text-brand-700">{timeUp ? t.sujet.timeUp : t.sujet.submitting}</p>}

      {sujet.instructionsHtml && (
        <div className="mt-4 rounded-xl bg-amber-50 p-3 text-sm text-amber-900">
          <b>{t.sujet.instructions} : </b><span className="rich" dangerouslySetInnerHTML={{ __html: sujet.instructionsHtml }} />
        </div>
      )}

      {sujet.exercises.map((ex) => (
        <section key={ex.title} className="card mt-5">
          <h2 className="text-lg font-bold">{ex.title}</h2>
          {ex.statementHtml && <div className="rich mt-2 rounded-xl bg-slate-50 p-3 leading-relaxed" dangerouslySetInnerHTML={{ __html: ex.statementHtml }} />}
          <ol className="mt-4 space-y-6">
            {ex.items.map((item) => (
              <li key={item.id} id={`q-${item.id}`}>
                <div className="flex items-start justify-between gap-3">
                  <p className="leading-relaxed"><b className="mr-1">{item.id}.</b><span className="rich" dangerouslySetInnerHTML={{ __html: item.promptHtml }} /></p>
                  <span className="chip shrink-0 bg-slate-100 text-slate-600">{fmt(item.points > 1 ? t.sujet.points : t.sujet.pointOne, { n: String(item.points).replace('.', ',') })}</span>
                </div>
                <div className="mt-2">
                  {item.kind === 'choice' ? (
                    <>
                      {item.multiple && <p className="mb-1.5 text-sm font-medium text-amber-700">{t.sujet.multiple}</p>}
                      <ul className="space-y-2" role={item.multiple ? 'group' : 'radiogroup'}>
                        {item.optionsHtml!.map((html, pos) => {
                          const i = item.optionIndex![pos]
                          const sel = ((answers[item.id] as number[] | undefined) ?? []).includes(i)
                          return (
                            <li key={i}>
                              <button type="button" role={item.multiple ? 'checkbox' : 'radio'} aria-checked={sel} disabled={submitting}
                                onClick={() => toggleChoice(item, i)} className={`option ${sel ? 'border-brand-600 bg-brand-50' : 'hover:border-slate-300'}`}>
                                <span className={`option-letter ${sel ? 'bg-brand-600 text-white' : ''}`}>{LETTERS[pos]}</span>
                                <span className="rich min-w-0 flex-1 pt-0.5" dangerouslySetInnerHTML={{ __html: html }} />
                              </button>
                            </li>
                          )
                        })}
                      </ul>
                    </>
                  ) : item.kind === 'open' ? (
                    <>
                      <p className="mb-1.5 text-xs text-slate-500">✍️ {t.sujet.openHint}</p>
                      <textarea className="input min-h-28" maxLength={4000} disabled={submitting} placeholder={t.sujet.openPlaceholder}
                        aria-label={`${t.sujet.yourAnswer} ${item.id}`}
                        value={(answers[item.id] as string | undefined) ?? ''} onChange={(e) => setAnswer(item.id, e.target.value)} />
                    </>
                  ) : (
                    <label className="flex items-center gap-2">
                      <span className="text-sm text-slate-500">{t.sujet.yourAnswer} :</span>
                      <input className="input max-w-56" disabled={submitting} maxLength={200}
                        inputMode={item.kind === 'number' ? 'decimal' : 'text'} autoComplete="off"
                        placeholder={item.kind === 'number' ? t.sujet.numberPlaceholder : t.sujet.textPlaceholder}
                        aria-label={`${t.sujet.yourAnswer} ${item.id}`}
                        value={(answers[item.id] as string | undefined) ?? ''} onChange={(e) => setAnswer(item.id, e.target.value)} />
                      {item.unit && <span className="text-sm font-medium text-slate-600">{item.unit}</span>}
                    </label>
                  )}
                </div>
              </li>
            ))}
          </ol>
        </section>
      ))}

      {error && <p role="alert" className="mt-4 text-center text-sm text-red-600">{error}</p>}
      <div className="mt-6 text-center">
        <button type="button" className="btn-primary px-8" disabled={submitting} onClick={() => setConfirmOpen(true)}>{t.sujet.submit}</button>
      </div>

      {confirmOpen && (
        <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/40 p-4 sm:items-center" role="dialog" aria-modal="true">
          <div className="card w-full max-w-sm">
            <h3 className="text-lg font-bold">{t.sujet.confirmTitle}</h3>
            <p className="mt-2 text-sm text-slate-600">{fmt(t.sujet.confirmText, { n: unanswered })}</p>
            <div className="mt-4 flex flex-col gap-2">
              <button type="button" className="btn-primary" onClick={submit}>{t.sujet.confirmYes}</button>
              <button type="button" className="btn-ghost" onClick={() => setConfirmOpen(false)}>{t.sujet.confirmNo}</button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
