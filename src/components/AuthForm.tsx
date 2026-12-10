'use client'
import { useState } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { useI18n } from './I18nProvider'
import { LegalConsent } from './LegalConsent'

export function AuthForm({ kind, next }: { kind: 'login' | 'signup'; next: string }) {
  const { t, locale } = useI18n()
  const router = useRouter()
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)
  // Compte déjà lié à un autre appareil : proposition de remplacement
  const [deviceLimit, setDeviceLimit] = useState<{ canReplace: boolean; nextReplaceAt: string | null; fields: Record<string, FormDataEntryValue> } | null>(null)

  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault()
    await send(Object.fromEntries(new FormData(e.currentTarget)))
  }

  async function send(fields: Record<string, FormDataEntryValue>, replaceDevice = false) {
    setBusy(true)
    setError(null)
    setDeviceLimit(null)
    try {
      const res = await fetch(`/api/auth/${kind}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ...fields, replaceDevice }),
      })
      const data = await res.json().catch(() => ({}))
      if (data.error === 'device_limit') {
        setDeviceLimit({ canReplace: !!data.canReplace, nextReplaceAt: data.nextReplaceAt ?? null, fields })
        setBusy(false)
        return
      }
      if (!res.ok) {
        const key = data.error as keyof typeof t.auth.errors
        setError(t.auth.errors[key] ?? t.common.error)
        setBusy(false)
        return
      }
      router.push(next)
      router.refresh()
    } catch {
      setError(t.common.error)
      setBusy(false)
    }
  }

  const isSignup = kind === 'signup'
  // Inscription : le numéro est gardé dès qu'il est tapé (mention visible sous la case),
  // pour que l'équipe puisse relancer l'élève à la main s'il ne termine pas.
  const [leadSent, setLeadSent] = useState('')
  function saveLead(e: React.FocusEvent<HTMLInputElement>) {
    if (!isSignup || !e.currentTarget.form) return
    const f = new FormData(e.currentTarget.form)
    const phone = String(f.get('phone') ?? '').replace(/\D/g, '')
    const fullName = String(f.get('fullName') ?? '').trim()
    if (phone.length < 9 || `${phone}|${fullName}` === leadSent) return
    setLeadSent(`${phone}|${fullName}`)
    fetch('/api/auth/lead', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ phone, fullName }), keepalive: true }).catch(() => {})
  }
  const other = isSignup ? 'connexion' : 'inscription'
  return (
    <form onSubmit={onSubmit} className="card space-y-4">
      {isSignup && (
        <label className="block">
          <span className="mb-1 block text-sm font-medium">{t.auth.fullName}</span>
          <input name="fullName" className="input" autoComplete="name" onBlur={saveLead} required minLength={2} maxLength={80} />
        </label>
      )}
      <label className="block">
        <span className="mb-1 block text-sm font-medium">{t.auth.phone}</span>
        <div className="flex gap-2">
          <span className="flex items-center rounded-xl bg-slate-100 px-3 text-slate-600">🇨🇲 +237</span>
          <input name="phone" className="input" type="tel" inputMode="tel" autoComplete="tel-national" placeholder="6XX XX XX XX" onBlur={saveLead} required />
        </div>
        {isSignup && <span className="mt-1 block text-xs text-slate-500">{t.auth.leadNotice}</span>}
      </label>
      <label className="block">
        <span className="mb-1 block text-sm font-medium">{t.auth.password}</span>
        <input name="password" className="input" type="password" autoComplete={isSignup ? 'new-password' : 'current-password'} required minLength={6} />
        {isSignup && <span className="mt-1 block text-xs text-slate-500">{t.auth.passwordHint}</span>}
        {!isSignup && (
          <Link href={`/${locale}/mot-de-passe-oublie`} className="mt-1 inline-block text-sm font-medium text-brand-700">{t.auth.forgotLink}</Link>
        )}
      </label>
      {error && <p className="rounded-lg bg-red-50 p-3 text-sm text-red-700" role="alert">{error}</p>}
      {deviceLimit && (
        <div className="space-y-3 rounded-lg bg-amber-50 p-3 text-sm text-amber-900" role="alert">
          <p className="font-semibold">{t.auth.deviceLimitTitle}</p>
          <p>{t.auth.deviceLimitText}</p>
          {deviceLimit.canReplace ? (
            <>
              <p>{t.auth.deviceReplaceWarning}</p>
              <button type="button" className="btn-ghost w-full" disabled={busy} onClick={() => send(deviceLimit.fields, true)}>
                {t.auth.deviceReplace}
              </button>
            </>
          ) : (
            <p>{t.auth.deviceReplaceLater.replace('{date}', new Date(deviceLimit.nextReplaceAt!).toLocaleDateString(locale === 'fr' ? 'fr-FR' : 'en-GB', { day: 'numeric', month: 'long', year: 'numeric' }))}</p>
          )}
        </div>
      )}
      <button className="btn-primary w-full" disabled={busy}>{busy ? '…' : isSignup ? t.auth.submitSignup : t.auth.submitLogin}</button>
      {isSignup && <LegalConsent kind="signup" />}
      <p className="text-center text-sm text-slate-600">
        {isSignup ? t.auth.hasAccount : t.auth.noAccount}{' '}
        <Link className="font-semibold text-brand-700" href={`/${locale}/${other}?next=${encodeURIComponent(next)}`}>
          {isSignup ? t.auth.submitLogin : t.auth.submitSignup}
        </Link>
      </p>
    </form>
  )
}
