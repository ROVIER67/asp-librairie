'use client'
// Phrase « En créant ton compte / En payant, tu acceptes… » avec liens vers les pages légales.
import Link from 'next/link'
import { useI18n } from './I18nProvider'

export function LegalConsent({ kind }: { kind: 'signup' | 'pay' }) {
  const { t, locale } = useI18n()
  const links: Record<string, { href: string; label: string }> = {
    terms: { href: `/${locale}/conditions`, label: t.footer.termsLink },
    privacy: { href: `/${locale}/confidentialite`, label: t.footer.privacyLink },
    refund: { href: `/${locale}/remboursement`, label: t.footer.refundLink },
  }
  const text = kind === 'signup' ? t.footer.signupLegal : t.footer.payLegal
  return (
    <p className="text-center text-xs text-slate-500">
      {text.split(/(\{\w+\})/).map((part, i) => {
        const l = links[part.slice(1, -1)]
        return l ? <Link key={i} href={l.href} target="_blank" className="underline">{l.label}</Link> : part
      })}
    </p>
  )
}
