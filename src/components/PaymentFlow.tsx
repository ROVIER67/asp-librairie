'use client'
// =====================================================================
// Achat d'un pass par Mobile Money :
// choix du pass → numéro + opérateur → demande envoyée → l'élève valide
// sur son téléphone → on interroge le statut toutes les 3 s.
// =====================================================================
import { useEffect, useRef, useState } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { fmt, useI18n } from './I18nProvider'
import { LegalConsent } from './LegalConsent'
import type { Plan } from '@/lib/types'

type Phase = { kind: 'form' } | { kind: 'redirecting' } | { kind: 'waiting'; paymentId: string; resumed?: boolean } | { kind: 'success'; endsAt: string | null } | { kind: 'failed'; reason: string } | { kind: 'expired' }

const POLL_MS = 3000
const POLL_TIMEOUT_MS = 3 * 60_000

function normalize(input: string): string | null {
  let d = input.replace(/\D/g, '')
  if (d.startsWith('237') && d.length === 12) d = d.slice(3)
  return /^6\d{8}$/.test(d) ? d : null
}
function guess(d: string): 'mtn' | 'orange' | null {
  const p2 = d.slice(0, 2), p3 = Number(d.slice(0, 3))
  if (p2 === '67' || (p3 >= 650 && p3 <= 654) || (p3 >= 680 && p3 <= 684)) return 'mtn'
  if (p2 === '69' || (p3 >= 655 && p3 <= 659) || p3 === 640) return 'orange'
  return null
}

export function PaymentFlow({
  plans, defaultPlanId, defaultPhone, isLoggedIn, isMock, hasAlternative, planLabels, resumePaymentId,
}: {
  plans: Plan[]
  defaultPlanId: string
  defaultPhone: string
  isLoggedIn: boolean
  isMock: boolean
  /** Chariow disponible : bouton principal = Chariow, « Payer autrement » = Fapshi (Fapshi refuse les paiements depuis le 20 déc. 2026). */
  hasAlternative: boolean
  /** Libellés prêts à afficher (prix, durée) calculés côté serveur. */
  planLabels: Record<string, { price: string; duration: string; name: string; series?: string }>
  /** Retour de la page de paiement Fapshi (?paiement=id) : on reprend l'attente. */
  resumePaymentId?: string
}) {
  const { t, locale } = useI18n()
  const [planId, setPlanId] = useState(defaultPlanId)
  const [phone, setPhone] = useState(defaultPhone)
  const [operator, setOperator] = useState<'orange' | 'mtn'>(guess(normalize(defaultPhone) ?? '') ?? 'mtn')
  const [phase, setPhase] = useState<Phase>(resumePaymentId ? { kind: 'waiting', paymentId: resumePaymentId, resumed: true } : { kind: 'form' })
  const [error, setError] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)
  const idempotencyKey = useRef<string>('')
  const lastVia = useRef('')
  const accountReady = useRef(false)
  const router = useRouter()
  // Compte créé au moment du paiement : on met à jour l'en-tête une fois le pass activé
  useEffect(() => { if (phase.kind === 'success' && !isLoggedIn) router.refresh() }, [phase.kind, isLoggedIn, router])

  const label = planLabels[planId]

  function onPhoneChange(v: string) {
    setPhone(v)
    const n = normalize(v)
    const g = n && guess(n)
    if (g) setOperator(g)
  }

  async function pay(e: React.FormEvent) {
    e.preventDefault()
    // Le bouton cliqué dit quel moyen utiliser ; un autre moyen = un autre paiement
    const via = ((e.nativeEvent as SubmitEvent).submitter as HTMLButtonElement | null)?.value || ''
    if (via !== lastVia.current) { lastVia.current = via; idempotencyKey.current = '' }
    if (!planId) return setError(t.pricing.chooseSeriesPlaceholder)
    const n = normalize(phone)
    if (!n) return setError(t.pricing.invalidPhone)
    setError(null)
    setBusy(true)
    // Pas encore de compte : le numéro tapé pour payer crée (ou rouvre) le compte de l'élève
    if (!isLoggedIn && !accountReady.current) {
      try {
        const r = await fetch('/api/auth/entrer', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ phone: n }) })
        const d = await r.json().catch(() => ({}))
        if (d.error === 'need_code' || d.error === 'need_password') {
          window.location.assign(`/${locale}/connexion?next=${encodeURIComponent(window.location.pathname + window.location.search)}`)
          return
        }
        if (!r.ok) throw new Error(d.error)
        accountReady.current = true
      } catch {
        setError(t.common.error)
        setBusy(false)
        return
      }
    }
    // Même clé si l'élève reclique : le serveur ne crée pas un 2e paiement
    idempotencyKey.current ||= crypto.randomUUID()
    try {
      const res = await fetch('/api/payments', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ planId, phone: n, operator, idempotencyKey: idempotencyKey.current, locale, via }),
      })
      const data = await res.json()
      if (!res.ok) throw new Error(data.error)
      if (data.status === 'failed') setPhase({ kind: 'failed', reason: data.failureReason ?? '' })
      else if (data.checkoutUrl) {
        // Page de paiement sécurisée de l'agrégateur (Chariow ou Fapshi) ; retour sur ?paiement=id
        setPhase({ kind: 'redirecting' })
        window.location.assign(data.checkoutUrl)
      } else setPhase({ kind: 'waiting', paymentId: data.id })
    } catch {
      setError(t.common.error)
    } finally {
      setBusy(false)
    }
  }

  // Interrogation du statut pendant l'attente
  useEffect(() => {
    if (phase.kind !== 'waiting') return
    const started = Date.now()
    let stop = false
    async function poll() {
      if (stop) return
      try {
        const res = await fetch(`/api/payments/${phase.kind === 'waiting' ? phase.paymentId : ''}`, { cache: 'no-store' })
        const data = await res.json()
        if (data.status === 'success') return setPhase({ kind: 'success', endsAt: data.passEndsAt })
        if (data.status === 'failed') return setPhase({ kind: 'failed', reason: data.failureReason ?? '' })
        if (data.status === 'expired') return setPhase({ kind: 'expired' })
      } catch { /* réseau instable : on réessaie */ }
      if (Date.now() - started > POLL_TIMEOUT_MS) return setPhase({ kind: 'expired' })
      setTimeout(poll, POLL_MS)
    }
    const first = setTimeout(poll, POLL_MS)
    return () => { stop = true; clearTimeout(first) }
  }, [phase])

  const reset = () => {
    idempotencyKey.current = ''
    setPhase({ kind: 'form' })
    // Retire ?paiement=… de l'adresse pour ne pas reprendre l'ancien paiement
    if (resumePaymentId) window.history.replaceState(null, '', window.location.pathname)
  }

  // Ramène l'écran d'attente / de résultat en vue sur mobile
  useEffect(() => { if (phase.kind !== 'form') window.scrollTo({ top: 0, behavior: 'smooth' }) }, [phase.kind])

  if (phase.kind === 'redirecting' || (phase.kind === 'waiting' && phase.resumed)) {
    return (
      <div className="card text-center" aria-live="polite">
        <div className="mx-auto mb-4 h-12 w-12 animate-spin rounded-full border-4 border-brand-100 border-t-brand-600" />
        <h2 className="text-xl font-bold">{phase.kind === 'redirecting' ? t.pricing.redirecting : t.pricing.checkingTitle}</h2>
        {phase.kind === 'waiting' && <p className="mt-2 text-slate-600">{t.pricing.checkingText}</p>}
      </div>
    )
  }
  if (phase.kind === 'waiting') {
    return (
      <div className="card text-center" aria-live="polite">
        <div className="mx-auto mb-4 h-12 w-12 animate-spin rounded-full border-4 border-brand-100 border-t-brand-600" />
        <h2 className="text-xl font-bold">{t.pricing.waitingTitle}</h2>
        <p className="mt-2 text-slate-600">{fmt(t.pricing.waitingText, { price: label?.price ?? '', phone: (normalize(phone) ?? '').replace(/^(\d)(\d{2})(\d{2})(\d{2})(\d{2})$/, '+237 $1 $2 $3 $4 $5') })}</p>
        <p className="mt-4 rounded-xl bg-slate-50 p-3 text-sm text-slate-500">{t.pricing.waitingHint}</p>
      </div>
    )
  }
  if (phase.kind === 'success') {
    const date = phase.endsAt ? new Intl.DateTimeFormat(locale === 'fr' ? 'fr-FR' : 'en-GB', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'Africa/Douala' }).format(new Date(new Date(phase.endsAt).getTime() - 1000)) : ''
    return (
      <div className="card text-center" aria-live="polite">
        <p className="text-5xl">🎉</p>
        <p className="mt-3 text-lg font-semibold">{fmt(t.pricing.success, { date })}</p>
        <Link href={`/${locale}/examens`} className="btn-primary mt-5">{t.pricing.startNow}</Link>
      </div>
    )
  }
  if (phase.kind === 'failed' || phase.kind === 'expired') {
    return (
      <div className="card text-center" aria-live="polite">
        <p className="text-5xl">⚠️</p>
        <p className="mt-3 font-semibold">{phase.kind === 'failed' ? fmt(t.pricing.failed, { reason: phase.reason }) : t.pricing.expired}</p>
        {hasAlternative && <p className="mt-2 text-sm text-slate-600">{t.pricing.otherWayHint}</p>}
        <button className="btn-primary mt-5" onClick={reset}>{t.common.retry}</button>
      </div>
    )
  }

  return (
    <form onSubmit={pay} className="space-y-5">
      {plans.length > 3 ? (
        // Un pass par série : l'élève choisit sa série, le pass ne couvre que celle-ci.
        <div className="card space-y-3">
          <label className="block">
            <span className="mb-1 block font-bold">{t.pricing.chooseSeries}</span>
            <select className="input" value={planId} onChange={(e) => setPlanId(e.target.value)} required>
              {!planId && <option value="">{t.pricing.chooseSeriesPlaceholder}</option>}
              {plans.map((p) => <option key={p.id} value={p.id}>{planLabels[p.id].series ?? planLabels[p.id].name}</option>)}
            </select>
          </label>
          {label && (
            <p className="text-sm">
              <span className="text-2xl font-extrabold text-brand-700">{label.price}</span>{' '}
              <span className="text-slate-500">· {t.pricing.paidOnce} · {label.duration}</span>
            </p>
          )}
          <p className="rounded-lg bg-amber-50 p-3 text-sm text-amber-900">⚠️ {label?.series ? fmt(t.pricing.seriesOnly, { series: label.series }) : t.pricing.seriesOnlyGeneric}</p>
        </div>
      ) : (
      <fieldset className="grid gap-3 sm:grid-cols-3">
        <legend className="sr-only">Pass</legend>
        {plans.map((p) => {
          const l = planLabels[p.id]
          const active = p.id === planId
          return (
            <label key={p.id} className={`relative cursor-pointer rounded-2xl border-2 bg-white p-4 transition ${active ? 'border-brand-600 shadow-md' : 'border-slate-200'}`}>
              <input type="radio" name="plan" value={p.id} checked={active} onChange={() => setPlanId(p.id)} className="sr-only" />
              {p.isHighlighted && <span className="chip absolute -top-2.5 right-3 bg-sun-400 text-slate-900">{t.pricing.popular}</span>}
              <span className="block font-semibold">{l.name}</span>
              <span className="mt-1 block text-2xl font-extrabold text-brand-700">{l.price}</span>
              <span className="block text-sm text-slate-500">{l.duration}</span>
            </label>
          )
        })}
      </fieldset>
      )}

      <div className="card space-y-4">
        <h2 className="font-bold">{t.pricing.payTitle}</h2>
        {isMock && <p className="rounded-lg bg-amber-50 p-3 text-xs text-amber-800">{t.pricing.mockNotice}</p>}
        <div>
          <span className="mb-1 block text-sm font-medium">{t.pricing.operator}</span>
          <div className="grid grid-cols-2 gap-2">
            {(['mtn', 'orange'] as const).map((op) => (
              <button key={op} type="button" onClick={() => setOperator(op)} aria-pressed={operator === op}
                className={`rounded-xl border-2 px-3 py-3 font-semibold ${operator === op ? (op === 'mtn' ? 'border-yellow-400 bg-yellow-50' : 'border-orange-500 bg-orange-50') : 'border-slate-200 bg-white'}`}>
                {op === 'mtn' ? 'MTN MoMo' : 'Orange Money'}
              </button>
            ))}
          </div>
        </div>
        <label className="block">
          <span className="mb-1 block text-sm font-medium">{t.pricing.phone}</span>
          <div className="flex gap-2">
            <span className="flex items-center rounded-xl bg-slate-100 px-3 text-slate-600">+237</span>
            <input className="input" type="tel" inputMode="tel" placeholder={t.pricing.phonePlaceholder} value={phone} onChange={(e) => onPhoneChange(e.target.value)} required />
          </div>
        </label>
        {error && <p className="text-sm text-red-600" role="alert">{error}</p>}
        <button className="btn-primary w-full text-lg" value={hasAlternative ? 'chariow' : ''} disabled={busy}>{busy ? '…' : fmt(t.pricing.pay, { price: label?.price ?? '' })}</button>
        {hasAlternative && (
          <div className="space-y-1 text-center">
            <p className="text-sm text-slate-600">{t.pricing.otherWayQuestion}</p>
            <button className="w-full rounded-xl border-2 border-brand-600 px-3 py-3 font-semibold text-brand-700" value="" disabled={busy}>{t.pricing.otherWay}</button>
          </div>
        )}
        <LegalConsent kind="pay" />
        <p className="text-center text-xs text-slate-500">🔒 {t.pricing.secure}</p>
      </div>
    </form>
  )
}
