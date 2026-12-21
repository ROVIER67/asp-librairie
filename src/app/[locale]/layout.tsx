import type { Metadata, Viewport } from 'next'
import { notFound } from 'next/navigation'
import { headers } from 'next/headers'
import Link from 'next/link'
import 'katex/dist/katex.min.css'
import '../globals.css'
import { getDictionary, isLocale, locales } from '@/lib/i18n'
import { I18nProvider } from '@/components/I18nProvider'
import { Header } from '@/components/Header'
import { RegisterSW } from '@/components/RegisterSW'
import { VisitTracker } from '@/components/VisitTracker'

export function generateStaticParams() {
  return locales.map((locale) => ({ locale }))
}

export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }): Promise<Metadata> {
  const { locale } = await params
  if (!isLocale(locale)) return {}
  const t = getDictionary(locale)
  // Adresse officielle de la page (sans doublon « / » / « /fr »), donnée par src/proxy.ts
  const path = (await headers()).get('x-canonical-path') ?? `/${locale}`
  const rest = path.replace(/^\/(fr|en)(?=\/|$)/, '')
  return {
    metadataBase: new URL('https://examens.asp-editions-africa.com'),
    title: { default: t.meta.title, template: '%s · ReussirTonExamenMax' },
    description: t.meta.description,
    manifest: '/manifest.webmanifest',
    icons: { icon: '/icon.svg', apple: '/icon-192.png' },
    alternates: { canonical: path, languages: { fr: `/fr${rest}`, en: `/en${rest}`, 'x-default': `/fr${rest}` } },
    // Validation Google Search Console (propriété préfixe d'URL)
    verification: { google: '4uhw7WMDikXla_3rWXaoOhk_32jO3iW5CsLaHTP5TOs' },
  }
}

export const viewport: Viewport = { themeColor: '#008751', width: 'device-width', initialScale: 1 }

export default async function LocaleLayout({ children, params }: { children: React.ReactNode; params: Promise<{ locale: string }> }) {
  const { locale } = await params
  if (!isLocale(locale)) notFound()
  const t = getDictionary(locale)

  return (
    <html lang={locale}>
      <body className="min-h-dvh">
        <I18nProvider t={t} locale={locale}>
          <RegisterSW />
          <VisitTracker />
          <Header locale={locale} t={t} />
          <main>{children}</main>
          <footer className="mt-16 border-t border-slate-200 bg-white">
            <div className="mx-auto flex max-w-5xl flex-wrap items-center justify-between gap-3 px-4 py-6 text-sm text-slate-500">
              <span>© {new Date().getFullYear()} African Scientific Publisher · {t.footer.rights}</span>
              <span className="flex flex-wrap gap-x-4 gap-y-2">
                <Link href={`/${locale}/examens`}>{t.nav.exams}</Link>
                <Link href={`/${locale}/abonnement`}>{t.nav.pricing}</Link>
                <Link href={`/${locale}/conditions`}>{t.footer.terms}</Link>
                <Link href={`/${locale}/confidentialite`}>{t.footer.privacy}</Link>
                <Link href={`/${locale}/remboursement`}>{t.footer.refund}</Link>
              </span>
            </div>
          </footer>
        </I18nProvider>
      </body>
    </html>
  )
}
