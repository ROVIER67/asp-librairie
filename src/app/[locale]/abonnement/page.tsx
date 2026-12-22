// Page d'abonnement : choix du pass, paiement Mobile Money, statut du pass actif.
import { getRepo } from '@/lib/data/repo'
import { getCurrentUser } from '@/lib/auth/session'
import { fmt, pick } from '@/lib/i18n'
import { resolveLocale } from '@/lib/page'
import { formatDate, formatPassEnd, formatXaf } from '@/lib/format'
import { chariowReady } from '@/lib/payments/chariow'
import { PaymentFlow } from '@/components/PaymentFlow'

export const metadata = { title: 'Abonnement' }

export default async function PricingPage({ params, searchParams }: {
  params: Promise<{ locale: string }>
  searchParams: Promise<{ raison?: string; paiement?: string; serie?: string }>
}) {
  const { locale, t } = await resolveLocale(params)
  const { raison, paiement, serie } = await searchParams
  const user = await getCurrentUser()
  const repo = await getRepo()
  const [plans, passes, profile, tracks, alternative] = await Promise.all([
    repo.listPlans(),
    user ? repo.getActivePasses(user.id) : Promise.resolve([]),
    user ? repo.getProfile(user.id) : Promise.resolve(null),
    repo.listTracks(),
    chariowReady(),
  ])
  const trackById = new Map(tracks.map((tr) => [tr.id, tr]))
  const lastEnd = passes.map((p) => p.endsAt).sort().at(-1)
  const reason = raison && raison in t.pricing.reasons ? t.pricing.reasons[raison as keyof typeof t.pricing.reasons] : null

  const planLabels = Object.fromEntries(plans.map((p) => [p.id, {
    name: pick(locale, p.nameFr, p.nameEn),
    series: p.trackId ? pick(locale, trackById.get(p.trackId)?.nameFr ?? '', trackById.get(p.trackId)?.nameEn ?? '') || undefined : undefined,
    price: formatXaf(p.priceXaf, locale),
    duration: p.fixedEndDate ? fmt(t.pricing.until, { date: formatDate(`${p.fixedEndDate}T12:00:00Z`, locale) }) : fmt(t.pricing.days, { n: p.durationDays ?? 0 }),
  }]))
  // Pass par série : la série vient du lien (?serie=bac-d) ou de l'examen choisi à l'inscription ;
  // sinon l'élève la choisit lui-même dans la liste.
  const perSeries = plans.length > 3
  const wantedTrack = tracks.find((tr) => tr.slug === serie || tr.id === serie)?.id ?? profile?.targetTrackId ?? null
  const defaultPlan = perSeries ? plans.find((p) => p.trackId && p.trackId === wantedTrack) : (plans.find((p) => p.isHighlighted) ?? plans[0])
  const passLines = passes.map((p) => ({ endsAt: p.endsAt, series: p.trackId ? pick(locale, trackById.get(p.trackId)?.nameFr ?? '', trackById.get(p.trackId)?.nameEn ?? '') : null }))

  return (
    <div className="mx-auto max-w-3xl px-4 py-8">
      {reason && <p className="mb-4 rounded-xl bg-amber-50 p-3 text-sm font-medium text-amber-900">🔒 {reason}</p>}
      <h1 className="text-2xl font-bold sm:text-3xl">{t.pricing.title}</h1>
      <p className="mt-1 text-slate-600">{t.pricing.subtitle}</p>
      {t.pricing.features.length > 0 && <ul className="mt-3 grid grid-cols-2 gap-1 text-sm text-slate-700">
        {t.pricing.features.map((f) => <li key={f}>✓ {f}</li>)}
      </ul>}

      {lastEnd && <div className="mt-4 space-y-1 rounded-xl bg-emerald-50 p-3 text-sm text-emerald-900">
        {passLines.map((l, i) => <p key={i}>✅ {l.series ? fmt(t.pricing.activeSeries, { series: l.series, date: formatPassEnd(l.endsAt, locale) }) : fmt(t.pricing.activeUntil, { date: formatPassEnd(l.endsAt, locale) })}</p>)}
      </div>}

      <div className="mt-6">
        {plans.length > 0 && (
          <PaymentFlow
            plans={plans}
            defaultPlanId={defaultPlan?.id ?? ''}
            defaultPhone={profile?.phone?.replace('+237', '') ?? ''}
            isLoggedIn={!!user}
            isMock={(process.env.PAYMENT_PROVIDER ?? 'mock') === 'mock'}
            hasAlternative={alternative}
            planLabels={planLabels}
            resumePaymentId={user && paiement && /^[0-9a-f-]{36}$/i.test(paiement) ? paiement : undefined}
          />
        )}
      </div>
    </div>
  )
}
