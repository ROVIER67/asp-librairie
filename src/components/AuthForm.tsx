'use client'
import { useState } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { useI18n } from './I18nProvider'

export function AuthForm({ kind, next }: { kind: 'login' | 'signup'; next: string }) {
  const { t, locale } = useI18n()
  const router = useRouter()
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)

  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault()
    setBusy(true)
    setError(null)
    const form = new FormData(e.currentTarget)
    try {
      const res = await fetch(`/api/auth/${kind}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(Object.fromEntries(form)),
      })
      const data = await res.json().catch(() => ({}))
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
  const other = isSignup ? 'connexion' : 'inscription'
  return (
    <form onSubmit={onSubmit} className="card space-y-4">
      {isSignup && (
        <label className="block">
          <span className="mb-1 block text-sm font-medium">{t.auth.fullName}</span>
          <input name="fullName" className="input" autoComplete="name" required minLength={2} maxLength={80} />
        </label>
      )}
      <label className="block">
        <span className="mb-1 block text-sm font-medium">{t.auth.phone}</span>
        <div className="flex gap-2">
          <span className="flex items-center rounded-xl bg-slate-100 px-3 text-slate-600">🇨🇲 +237</span>
          <input name="phone" className="input" type="tel" inputMode="tel" autoComplete="tel-national" placeholder="6XX XX XX XX" required />
        </div>
      </label>
      <label className="block">
        <span className="mb-1 block text-sm font-medium">{t.auth.password}</span>
        <input name="password" className="input" type="password" autoComplete={isSignup ? 'new-password' : 'current-password'} required minLength={6} />
        {isSignup && <span className="mt-1 block text-xs text-slate-500">{t.auth.passwordHint}</span>}
      </label>
      {error && <p className="rounded-lg bg-red-50 p-3 text-sm text-red-700" role="alert">{error}</p>}
      <button className="btn-primary w-full" disabled={busy}>{busy ? '…' : isSignup ? t.auth.submitSignup : t.auth.submitLogin}</button>
      <p className="text-center text-sm text-slate-600">
        {isSignup ? t.auth.hasAccount : t.auth.noAccount}{' '}
        <Link className="font-semibold text-brand-700" href={`/${locale}/${other}?next=${encodeURIComponent(next)}`}>
          {isSignup ? t.auth.submitLogin : t.auth.submitSignup}
        </Link>
      </p>
    </form>
  )
}
