'use client'
// =====================================================================
// Écran de test : entraînement (correction immédiate) ou chronométré.
// • Toutes les questions sont chargées en une fois : pas de réseau entre deux questions.
// • Les réponses sont gardées dans le téléphone (localStorage) puis envoyées par lots ;
//   en cas de coupure, elles repartent automatiquement au retour du réseau.
// • Le chrono s'appuie sur l'heure du SERVEUR (expiresAt), corrigée du décalage d'horloge.
// =====================================================================
import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { useRouter } from 'next/navigation'
import type { Correction, RenderedQuestion } from '@/lib/attempts'
import { DifficultyBadge } from './DifficultyBadge'
import { OptionList, toggleSelection } from './OptionList'
import { fmt, useI18n } from './I18nProvider'

export interface InitialAnswer {
  selected: string[]
  correction?: Correction
}

interface Props {
  attemptId: string
  mode: 'practice' | 'timed'
  title: string
  expiresAt: string | null
  serverNow: number
  questions: RenderedQuestion[]
  initial: Record<string, InitialAnswer>
}

type SaveState = 'saved' | 'saving' | 'offline'
const storageKey = (id: string) => `rtem:attempt:${id}`

export function ExamRunner({ attemptId, mode, title, expiresAt, serverNow, questions, initial }: Props) {
  const { t, locale } = useI18n()
  const router = useRouter()

  const [index, setIndex] = useState(0)
  const [answers, setAnswers] = useState<Record<string, string[]>>(() =>
    Object.fromEntries(Object.entries(initial).map(([k, v]) => [k, v.selected])))
  const [corrections, setCorrections] = useState<Record<string, Correction>>(() =>
    Object.fromEntries(Object.entries(initial).filter(([, v]) => v.correction).map(([k, v]) => [k, v.correction!])))
  const [saveState, setSaveState] = useState<SaveState>('saved')
  const [checking, setChecking] = useState(false)
  const [confirmOpen, setConfirmOpen] = useState(false)
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const pending = useRef<Set<string>>(new Set())
  const timeSpent = useRef<Record<string, number>>({})
  const enteredAt = useRef(Date.now())
  const clockOffset = useRef(serverNow - Date.now())
  const submittedRef = useRef(false)

  const q = questions[index]
  const isLast = index === questions.length - 1
  const unanswered = questions.filter((x) => !(answers[x.id]?.length)).length

  // ---------- Persistance locale ----------
  useEffect(() => {
    // Reprise : réponses gardées sur le téléphone lors d'une session précédente
    try {
      const saved = JSON.parse(localStorage.getItem(storageKey(attemptId)) ?? 'null') as { answers: Record<string, string[]>; pending: string[] } | null
      if (saved) {
        setAnswers((cur) => {
          const next = { ...cur }
          for (const [k, v] of Object.entries(saved.answers)) if (!initial[k]?.correction) next[k] = v
          return next
        })
        saved.pending.forEach((id) => pending.current.add(id))
      }
    } catch { /* stockage indisponible : on continue sans */ }
  }, [attemptId, initial])

  const persistLocal = useCallback((next: Record<string, string[]>) => {
    try {
      localStorage.setItem(storageKey(attemptId), JSON.stringify({ answers: next, pending: [...pending.current] }))
    } catch { /* quota plein ou navigation privée */ }
  }, [attemptId])

  // ---------- Envoi par lots au serveur ----------
  const answersRef = useRef(answers)
  answersRef.current = answers

  const flush = useCallback(async () => {
    if (!pending.current.size) return setSaveState('saved')
    if (!navigator.onLine) return setSaveState('offline')
    const ids = [...pending.current]
    setSaveState('saving')
    try {
      const res = await fetch(`/api/attempts/${attemptId}/answers`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          answers: ids.map((id) => ({ questionId: id, selectedOptionIds: answersRef.current[id] ?? [], timeSpentMs: timeSpent.current[id] ?? null })),
        }),
      })
      if (res.ok || res.status === 409) {
        ids.forEach((id) => pending.current.delete(id))
        persistLocal(answersRef.current)
        setSaveState(pending.current.size ? 'saving' : 'saved')
      } else setSaveState('offline')
    } catch {
      setSaveState('offline')
    }
  }, [attemptId, persistLocal])

  useEffect(() => {
    const t = setTimeout(flush, 1200)
    return () => clearTimeout(t)
  }, [answers, flush])

  useEffect(() => {
    window.addEventListener('online', flush)
    return () => window.removeEventListener('online', flush)
  }, [flush])

  // ---------- Temps passé par question ----------
  const recordTime = useCallback(() => {
    const now = Date.now()
    timeSpent.current[q.id] = (timeSpent.current[q.id] ?? 0) + (now - enteredAt.current)
    enteredAt.current = now
  }, [q.id])

  function goTo(i: number) {
    recordTime()
    setIndex(Math.max(0, Math.min(questions.length - 1, i)))
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }

  function select(optionId: string) {
    if (corrections[q.id]) return
    const next = { ...answers, [q.id]: toggleSelection(q, answers[q.id] ?? [], optionId) }
    pending.current.add(q.id)
    setAnswers(next)
    persistLocal(next)
  }

  // ---------- Entraînement : correction immédiate ----------
  async function check() {
    recordTime()
    setChecking(true)
    setError(null)
    try {
      const res = await fetch(`/api/attempts/${attemptId}/check`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ questionId: q.id, selectedOptionIds: answers[q.id] ?? [], timeSpentMs: timeSpent.current[q.id], locale }),
      })
      if (!res.ok) throw new Error()
      const c = (await res.json()) as Correction
      pending.current.delete(q.id)
      setCorrections((cur) => ({ ...cur, [q.id]: c }))
    } catch {
      setError(t.common.error)
    } finally {
      setChecking(false)
    }
  }

  // ---------- Soumission ----------
  const submit = useCallback(async () => {
    if (submittedRef.current) return
    submittedRef.current = true
    setSubmitting(true)
    setConfirmOpen(false)
    setError(null)
    try {
      const res = await fetch(`/api/attempts/${attemptId}/submit`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          answers: Object.entries(answersRef.current).map(([questionId, selectedOptionIds]) => ({ questionId, selectedOptionIds, timeSpentMs: timeSpent.current[questionId] ?? null })),
        }),
      })
      if (!res.ok) throw new Error()
      try { localStorage.removeItem(storageKey(attemptId)) } catch { /* ignore */ }
      router.replace(`/${locale}/resultats/${attemptId}`)
    } catch {
      submittedRef.current = false
      setSubmitting(false)
      setError(t.common.error)
    }
  }, [attemptId, locale, router, t.common.error])

  // ---------- Chrono ----------
  const [remainingMs, setRemainingMs] = useState<number | null>(() =>
    expiresAt ? new Date(expiresAt).getTime() - serverNow : null)

  useEffect(() => {
    if (!expiresAt) return
    const end = new Date(expiresAt).getTime()
    const tick = () => {
      const left = end - (Date.now() + clockOffset.current)
      setRemainingMs(left)
      if (left <= 0) submit()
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

  const correction = corrections[q.id]
  const selected = answers[q.id] ?? []
  const progress = Math.round(((index + 1) / questions.length) * 100)

  return (
    <div className="mx-auto max-w-2xl px-4 pb-10">
      {/* Barre d'état collante */}
      <div className="sticky top-[57px] z-20 -mx-4 border-b border-slate-200 bg-slate-50/95 px-4 py-2.5 backdrop-blur">
        <div className="flex items-center justify-between gap-3 text-sm">
          <span className="truncate font-semibold">{title}</span>
          {timer ? (
            <span aria-label={t.test.timeLeft} className={`chip text-sm tabular-nums ${remainingMs! < 60_000 ? 'animate-pulse bg-red-100 text-red-700' : 'bg-slate-900 text-white'}`}>⏱ {timer}</span>
          ) : (
            <span className="text-xs text-slate-500">{saveState === 'offline' ? `📴 ${t.test.savingOffline}` : saveState === 'saving' ? '…' : `✓ ${t.test.saved}`}</span>
          )}
        </div>
        <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-slate-200">
          <div className="h-full rounded-full bg-brand-600 transition-all" style={{ width: `${progress}%` }} />
        </div>
      </div>

      {submitting && <p className="mt-6 text-center font-semibold text-brand-700">{remainingMs !== null && remainingMs <= 0 ? t.test.timeUp : t.test.submitting}</p>}

      <article className="card mt-4">
        <div className="mb-3 flex items-center justify-between text-sm text-slate-500">
          <span className="flex flex-wrap items-center gap-2">
            <span className="font-semibold text-slate-700">{fmt(t.test.question, { i: index + 1, n: questions.length })}</span>
            <DifficultyBadge level={q.difficulty} locale={locale} />
          </span>
          {q.sourceLabel && <span className="text-xs">{fmt(t.test.source, { s: q.sourceLabel })}</span>}
        </div>
        <div className="rich mb-4 text-[17px] font-medium leading-relaxed" dangerouslySetInnerHTML={{ __html: q.stemHtml }} />
        {q.type === 'multiple' && <p className="mb-2 text-sm font-medium text-amber-700">{t.test.multiple}</p>}

        <OptionList question={q} selected={selected} onToggle={select} correctOptionIds={correction?.correctOptionIds ?? null} disabled={submitting} />

        {correction && (
          <div className={`mt-4 rounded-xl p-4 ${correction.verdict === 'correct' ? 'bg-emerald-50' : 'bg-red-50'}`}>
            <p className="font-bold">{correction.verdict === 'correct' ? `✅ ${t.test.correct}` : correction.verdict === 'blank' ? t.test.blank : `❌ ${t.test.wrong}`}</p>
            <p className="mt-2 text-sm font-semibold text-slate-600">{t.test.explanation}</p>
            <div className="rich mt-1 text-[15px] leading-relaxed text-slate-700" dangerouslySetInnerHTML={{ __html: correction.explanationHtml }} />
          </div>
        )}

        {error && <p className="mt-3 text-sm text-red-600">{error}</p>}

        {/* Navigation */}
        <div className="mt-5 flex items-center justify-between gap-2">
          <button className="btn-ghost" onClick={() => goTo(index - 1)} disabled={index === 0 || submitting}>← <span className="hidden sm:inline">{t.test.previous}</span></button>
          {mode === 'practice' && !correction ? (
            <button className="btn-primary flex-1 sm:flex-none" onClick={check} disabled={!selected.length || checking}>{checking ? '…' : t.test.check}</button>
          ) : isLast ? (
            <button className="btn-sun flex-1 sm:flex-none" onClick={() => (mode === 'timed' && unanswered ? setConfirmOpen(true) : submit())} disabled={submitting}>
              {mode === 'practice' ? t.test.seeResults : t.test.finish}
            </button>
          ) : (
            <button className="btn-primary flex-1 sm:flex-none" onClick={() => goTo(index + 1)} disabled={submitting}>{t.test.next} →</button>
          )}
        </div>
      </article>

      {/* Grille des questions */}
      <nav className="mt-4 flex flex-wrap gap-2" aria-label="Questions">
        {questions.map((x, i) => {
          const c = corrections[x.id]
          const answered = (answers[x.id]?.length ?? 0) > 0
          const color = c
            ? c.verdict === 'correct' ? 'bg-emerald-500 text-white' : 'bg-red-500 text-white'
            : answered ? 'bg-brand-600 text-white' : 'bg-white text-slate-600 ring-1 ring-slate-300'
          return (
            <button key={x.id} onClick={() => goTo(i)} aria-current={i === index}
              className={`h-9 w-9 rounded-lg text-sm font-semibold ${color} ${i === index ? 'ring-2 ring-sun-400 ring-offset-2' : ''}`}>
              {i + 1}
            </button>
          )
        })}
      </nav>

      {mode === 'timed' && !isLast && (
        <button className="mt-5 w-full text-sm font-semibold text-slate-500 underline" onClick={() => setConfirmOpen(true)} disabled={submitting}>{t.test.finish}</button>
      )}

      {/* Confirmation de remise de copie */}
      {confirmOpen && (
        <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/40 p-4 sm:items-center" role="dialog" aria-modal="true">
          <div className="card w-full max-w-sm">
            <p className="text-lg font-semibold">{fmt(t.test.confirmFinish, { n: unanswered })}</p>
            <div className="mt-5 flex gap-2">
              <button className="btn-ghost flex-1" onClick={() => setConfirmOpen(false)}>{t.test.confirmNo}</button>
              <button className="btn-sun flex-1" onClick={submit}>{t.test.confirmYes}</button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
