// Mise en page commune des pages légales (conditions, confidentialité, remboursement).
import Link from 'next/link'
import type { Locale } from '@/lib/types'
import { LEGAL_UPDATED, getLegalInfo } from '@/lib/legal'

export const LEGAL_PAGES = [
  { slug: 'conditions', label: 'Conditions générales' },
  { slug: 'confidentialite', label: 'Confidentialité' },
  { slug: 'remboursement', label: 'Remboursement' },
] as const

export function SupportContact() {
  const info = getLegalInfo()
  if (!info.whatsappDigits) return <>l’équipe ReussirTonExamenMax (coordonnées sur la page « Mot de passe oublié »)</>
  return (
    <>
      le support sur WhatsApp au{' '}
      <a href={`https://wa.me/${info.whatsappDigits}`} target="_blank" rel="noopener noreferrer">{info.whatsappLabel}</a>
    </>
  )
}

export function LegalPage({ locale, current, title, intro, children }: {
  locale: Locale; current: (typeof LEGAL_PAGES)[number]['slug']; title: string; intro: string; children: React.ReactNode
}) {
  return (
    <div className="mx-auto max-w-3xl px-4 py-10">
      <nav aria-label="Pages légales" className="mb-6 flex flex-wrap gap-2 text-sm">
        {LEGAL_PAGES.map((p) => (
          <Link key={p.slug} href={`/${locale}/${p.slug}`} aria-current={p.slug === current ? 'page' : undefined}
            className={`rounded-full border px-3 py-1 ${p.slug === current ? 'border-brand-600 bg-brand-50 font-semibold text-brand-800' : 'border-slate-200 text-slate-600 hover:bg-slate-50'}`}>
            {p.label}
          </Link>
        ))}
      </nav>
      <h1 className="text-2xl font-bold sm:text-3xl">{title}</h1>
      <p className="mt-1 text-sm text-slate-500">Dernière mise à jour : {LEGAL_UPDATED}</p>
      {locale === 'en' && (
        <p className="mt-3 rounded-lg bg-amber-50 p-3 text-sm text-amber-900">This page is only available in French, which is the authoritative version.</p>
      )}
      <p className="mt-4 text-slate-700">{intro}</p>
      <div className="mt-6 space-y-4 leading-relaxed text-slate-800 [&_a]:font-medium [&_a]:text-brand-700 [&_a]:underline [&_h2]:mt-8 [&_h2]:text-lg [&_h2]:font-bold [&_li]:ml-5 [&_li]:list-disc [&_ul]:space-y-1">
        {children}
      </div>
    </div>
  )
}
