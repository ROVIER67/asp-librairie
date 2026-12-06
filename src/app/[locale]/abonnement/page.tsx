// Page d'abonnement : choix du pass, paiement Mobile Money, statut du pass actif.
import { getRepo } from '@/lib/data/repo'
import { getCurrentUser } from '@/lib/auth/session'
import { fmt, pick } from '@/lib/i18n'
import { resolveLocale } from '@/lib/page'
import { formatDate, formatXaf } from '@/lib/format'
import { PaymentFlow } from '@/components/PaymentFlow'

export const metadata = { title: 'Abonnement' }

export default async function PricingPage({ params, searchParams }: {
  params: Promise<{ locale: string }>
  searchParams: Promise<{ raison?: string; paiement?: string }>
}) {
  const { locale, t } = await resolveLocale(params)
  const { raison, paiement } = await searchParams
  const user = await getCurrentUser()
  const repo = await getRepo()
  const [plans, passes, profile] = await Promise.all([
    repo.listPlans(),
    user ? repo.getActivePasses(user.id) : Promise.resolve([]),
    user ? repo.getProfile(user.id) : Promise.resolve(null),
  ])
  const lastEnd = passes.map((p) => p.endsAt).sort().at(-1)
  const reason = raison && raison in t.pricing.reasons ? t.pricing.reasons[raison as keyof typeof t.pricing.reasons] : null

  const planLabels = Object.fromEntries(plans.map((p) => [p.id, {
    name: pick(locale, p.nameFr, p.nameEn),
    price: formatXaf(p.priceXaf, locale),
    duration: p.fixedEndDate ? fmt(t.pricing.until, { date: formatDate(`${p.fixedEndDate}T12:00:00Z`, locale) }) : fmt(t.pricing.days, { n: p.durationDays ?? 0 }),
  }]))
  const defaultPlan = plans.find((p) => p.isHighlighted) ?? plans[0]

  return (
    <div className="mx-auto max-w-3xl px-4 py-8">
      {reason && <p className="mb-4 rounded-xl bg-amber-50 p-3 text-sm font-medium text-amber-900">🔒 {reason}</p>}
      <h1 className="text-2xl font-bold sm:text-3xl">{t.pricing.title}</h1>
      <p className="mt-1 text-slate-600">{t.pricing.subtitle}</p>
      <ul className="mt-3 grid grid-cols-2 gap-1 text-sm text-slate-700">
        {t.pricing.features.map((f) => <li key={f}>✓ {f}</li>)}
      </ul>

      {lastEnd && <p className="mt-4 rounded-xl bg-emerald-50 p-3 text-sm text-emerald-900">✅ {fmt(t.pricing.activeUntil, { date: formatDate(lastEnd, locale) })}</p>}

      <div className="mt-6">
        {defaultPlan && (
          <PaymentFlow
            plans={plans}
            defaultPlanId={defaultPlan.id}
            defaultPhone={profile?.phone?.replace('+237', '') ?? ''}
            isLoggedIn={!!user}
            isMock={(process.env.PAYMENT_PROVIDER ?? 'mock') === 'mock'}
            planLabels={planLabels}
            resumePaymentId={user && paiement && /^[0-9a-f-]{36}$/i.test(paiement) ? paiement : undefined}
          />
        )}
      </div>
    </div>
  )
}
