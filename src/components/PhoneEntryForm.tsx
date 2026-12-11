'use client'
// Entrée par numéro seul : « Commencer » crée le compte ou reconnecte l'élève.
// Le mot de passe n'est demandé qu'aux administrateurs ; le code WhatsApp
// seulement à un compte payant qui change de téléphone.
import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { useI18n } from './I18nProvider'
import { LegalConsent } from './LegalConsent'

type Step = 'phone' | 'code' | 'password'

export function PhoneEntryForm({ next, whatsapp }: { next: string; whatsapp: string | null }) {
  const { t, locale } = useI18n()
  const router = useRouter()
  const [step, setStep] = useState<Step>('phone')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)

  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault()
    const f = Object.fromEntries(new FormData(e.currentTarget)) as Record<string, string>
    setBusy(true)
    setError(null)
    try {
      const url = step === 'password' ? '/api/auth/login' : '/api/auth/entrer'
      const body = step === 'password' ? { phone: f.phone, password: f.password, replaceDevice: true } : { phone: f.phone, code: f.code }
      const res = await fetch(url, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) })
      const data = await res.json().catch(() => ({}))
      if (data.error === 'need_code') { setStep('code'); setBusy(false); return }
      if (data.error === 'need_password') { setStep('password'); setBusy(false); return }
      if (data.error === 'device_limit') {
        setError(data.nextReplaceAt
          ? t.auth.deviceReplaceLater.replace('{date}', new Date(data.nextReplaceAt).toLocaleDateString(locale === 'fr' ? 'fr-FR' : 'en-GB', { day: 'numeric', month: 'long', year: 'numeric' }))
          : t.auth.deviceLimitText)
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

  return (
    <form onSubmit={onSubmit} className="card space-y-4">
      <label className="block">
        <span className="mb-1 block text-sm font-medium">{t.auth.phone}</span>
        <div className="flex gap-2">
          <span className="flex items-center rounded-xl bg-slate-100 px-3 text-slate-600">🇨🇲 +237</span>
          <input name="phone" className="input text-lg" type="tel" inputMode="tel" autoComplete="tel-national" placeholder="6XX XX XX XX"
            readOnly={step !== 'phone'} onFocus={() => step !== 'phone' && setStep('phone')} required autoFocus />
        </div>
      </label>

      {step === 'code' && (
        <div className="space-y-3 rounded-lg bg-amber-50 p-3 text-sm text-amber-900">
          <p className="font-semibold">{t.auth.codeTitle}</p>
          <p>{t.auth.codeText}</p>
          {whatsapp && (
            <a className="btn w-full bg-emerald-600 text-white hover:bg-emerald-700" target="_blank" rel="noreferrer"
              href={`https://wa.me/${whatsapp}?text=${encodeURIComponent(t.auth.codeWhatsappText)}`}>
              💬 {t.auth.codeWhatsappButton}
            </a>
          )}
          <label className="block">
            <span className="mb-1 block font-medium">{t.auth.code}</span>
            <input name="code" className="input tracking-[0.4em]" inputMode="numeric" autoComplete="one-time-code" pattern="\s*(\d\s*){6}" maxLength={9} placeholder="••••••" required />
          </label>
        </div>
      )}

      {step === 'password' && (
        <label className="block">
          <span className="mb-1 block text-sm font-medium">{t.auth.password}</span>
          <input name="password" className="input" type="password" autoComplete="current-password" required autoFocus />
        </label>
      )}

      {error && <p className="rounded-lg bg-red-50 p-3 text-sm text-red-700" role="alert">{error}</p>}
      <button className="btn-sun w-full text-lg" disabled={busy}>{busy ? '…' : step === 'phone' ? t.auth.submitStart : t.auth.submitLogin}</button>
      <p className="text-center text-xs text-slate-500">{t.auth.phoneOnlyHint}</p>
      <LegalConsent kind="signup" />
    </form>
  )
}
