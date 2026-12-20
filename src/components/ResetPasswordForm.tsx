'use client'
// Mot de passe oublié : numéro + code reçu du support + nouveau mot de passe.
import { useState } from 'react'
import Link from 'next/link'
import { useI18n } from './I18nProvider'

export function ResetPasswordForm() {
  const { t, locale } = useI18n()
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [done, setDone] = useState(false)

  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault()
    const f = Object.fromEntries(new FormData(e.currentTarget)) as Record<string, string>
    if (f.password !== f.confirm) return setError(t.auth.errors.password_mismatch)
    setBusy(true); setError(null)
    try {
      const res = await fetch('/api/auth/reset-password', {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ phone: f.phone, code: f.code, password: f.password }),
      })
      const data = await res.json().catch(() => ({}))
      if (res.ok) return setDone(true)
      const key = data.error as keyof typeof t.auth.errors
      setError(t.auth.errors[key] ?? t.common.error)
    } catch {
      setError(t.common.error)
    } finally {
      setBusy(false)
    }
  }

  if (done) {
    return (
      <div className="card space-y-4 text-center" role="status">
        <p className="text-4xl">✅</p>
        <p>{t.auth.resetDone}</p>
        <Link href={`/${locale}/connexion`} className="btn-primary w-full">{t.auth.resetDoneLogin}</Link>
      </div>
    )
  }

  return (
    <form onSubmit={onSubmit} className="card space-y-4">
      <p className="text-sm">{t.auth.resetStep2}</p>
      <label className="block">
        <span className="mb-1 block text-sm font-medium">{t.auth.phone}</span>
        <div className="flex gap-2">
          <span className="flex items-center rounded-xl bg-slate-100 px-3 text-slate-600">🇨🇲 +237</span>
          <input name="phone" className="input" type="tel" inputMode="tel" autoComplete="tel-national" placeholder="6XX XX XX XX" required />
        </div>
      </label>
      <label className="block">
        <span className="mb-1 block text-sm font-medium">{t.auth.code}</span>
        <input name="code" className="input tracking-[0.4em]" inputMode="numeric" autoComplete="one-time-code" pattern="\s*(\d\s*){6}" maxLength={9} placeholder="••••••" required />
      </label>
      <label className="block">
        <span className="mb-1 block text-sm font-medium">{t.auth.newPassword}</span>
        <input name="password" className="input" type="password" autoComplete="new-password" required minLength={6} />
        <span className="mt-1 block text-xs text-slate-500">{t.auth.passwordHint}</span>
      </label>
      <label className="block">
        <span className="mb-1 block text-sm font-medium">{t.auth.confirmPassword}</span>
        <input name="confirm" className="input" type="password" autoComplete="new-password" required minLength={6} />
      </label>
      {error && <p className="rounded-lg bg-red-50 p-3 text-sm text-red-700" role="alert">{error}</p>}
      <button className="btn-primary w-full" disabled={busy}>{busy ? '…' : t.auth.submitReset}</button>
    </form>
  )
}
