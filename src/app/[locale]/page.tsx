// =====================================================================
// LANDING PAGE : orientée conversion.
// 1. Promesse + CTA + compte à rebours  2. Chiffres  3. Mini-quiz sans inscription
// 4. Choix de l'examen  5. Comment ça marche  6. Prix  7. FAQ  8. CTA final
// =====================================================================
import Link from 'next/link'
import { getRepo } from '@/lib/data/repo'
import { fmt, pick } from '@/lib/i18n'
import { resolveLocale, type LocaleParams } from '@/lib/page'
import { daysUntil, formatXaf } from '@/lib/format'
import { renderReviewedQuestion } from '@/lib/attempts'
import { FREE_DAILY_QUESTIONS } from '@/lib/access'
import { DemoQuiz } from '@/components/DemoQuiz'
import type { Track } from '@/lib/types'
import { SEQUENCES, countSequencesForTrack } from '@/lib/sequences'

export default async function Landing({ params }: { params: LocaleParams }) {
  const { locale, t } = await resolveLocale(params)
  const repo = await getRepo()
  const [tracks, plans, questionCount, demo, subjects] = await Promise.all([
    repo.listTracks(), repo.listPlans(), repo.countPublishedQuestions(), repo.listDemoQuestions(3), repo.listSubjects(),
  ])

  // Prochain examen officiel (compte à rebours)
  const upcoming = tracks
    .filter((tr) => tr.nextSessionDate && daysUntil(tr.nextSessionDate) > 0)
    .sort((a, b) => a.nextSessionDate!.localeCompare(b.nextSessionDate!))
    .find((tr) => tr.level === 'BAC') ?? null
  const subjectName = (id: string) => {
    const s = subjects.find((x) => x.id === id)
    return s ? `${s.icon ?? ''} ${pick(locale, s.nameFr, s.nameEn)}` : ''
  }
  const cheapest = Math.min(...plans.map((p) => p.priceXaf))

  const TrackChips = ({ list }: { list: Track[] }) => (
    <div className="flex flex-wrap gap-2">
      {list.map((tr) => (
        <Link key={tr.id} href={`/${locale}/examens/${tr.slug}`} className="rounded-full bg-white px-4 py-2 text-sm font-semibold shadow-sm ring-1 ring-slate-200 hover:ring-brand-600">
          {pick(locale, tr.nameFr, tr.nameEn)}
        </Link>
      ))}
    </div>
  )

  return (
    <>
      {/* 1. Héro */}
      <section className="bg-gradient-to-b from-brand-700 to-brand-600 text-white">
        <div className="mx-auto max-w-5xl px-4 pb-14 pt-10 sm:pt-16">
          <p className="chip bg-white/15 text-white">{t.landing.badge}</p>
          <h1 className="mt-4 max-w-2xl text-3xl font-extrabold leading-tight sm:text-5xl">{t.landing.title}</h1>
          <p className="mt-4 max-w-xl text-base text-white/85 sm:text-lg">{t.landing.subtitle}</p>
          <div className="mt-7 flex flex-col gap-3 sm:flex-row">
            <Link href={`/${locale}/inscription`} className="btn-sun text-lg">{t.landing.ctaPrimary}</Link>
            <a href="#demo" className="btn bg-white/10 text-white ring-1 ring-white/30 hover:bg-white/20">{t.landing.ctaDemo} ↓</a>
          </div>
          {upcoming && (
            <p className="mt-6 inline-flex items-center gap-2 rounded-xl bg-black/15 px-3 py-2 text-sm">
              ⏳ {fmt(t.landing.countdown, { exam: pick(locale, upcoming.nameFr.replace(/ [A-Z0-9]+$/, ''), upcoming.nameEn?.replace(/ [A-Z0-9]+$/, '')), n: daysUntil(upcoming.nextSessionDate!) })}
            </p>
          )}
        </div>
      </section>

      {/* 2. Chiffres clés */}
      <section className="mx-auto -mt-6 grid max-w-5xl grid-cols-2 gap-2 px-4 sm:grid-cols-4 sm:gap-4">
        {[
          [String(questionCount), t.landing.statQuestions],
          [String(SEQUENCES.length), t.landing.statSequences],
          [String(tracks.filter((tr) => tr.level !== 'SECONDE').length), t.landing.statTracks],
          ['/20', t.landing.statScore],
        ].map(([n, label]) => (
          <div key={label} className="card p-3 text-center sm:p-5">
            <p className="text-2xl font-extrabold text-brand-700 sm:text-3xl">{n}</p>
            <p className="mt-1 text-xs text-slate-600 sm:text-sm">{label}</p>
          </div>
        ))}
      </section>

      <section className="mx-auto mt-4 max-w-5xl px-4">
        <div className="card p-4">
          <p className="text-sm font-semibold text-slate-700">🗂️ {t.landing.statSequencesByExam}</p>
          <ul className="mt-3 flex flex-wrap gap-2">
            {tracks.filter((tr) => tr.kind === 'exam' && countSequencesForTrack(tr.slug) > 0).map((tr) => (
              <li key={tr.id}>
                <Link href={`/${locale}/examens/${tr.slug}#sequences`} className="inline-flex items-center gap-2 rounded-full bg-brand-50 px-3 py-1.5 text-sm font-semibold text-brand-700 ring-1 ring-brand-100 hover:ring-brand-600">
                  {pick(locale, tr.nameFr, tr.nameEn)}
                  <span className="rounded-full bg-white px-2 py-0.5 text-xs font-bold text-slate-800">{countSequencesForTrack(tr.slug)}</span>
                </Link>
              </li>
            ))}
          </ul>
        </div>
      </section>

      {/* 3. Démo */}
      <section id="demo" className="mx-auto max-w-2xl scroll-mt-20 px-4 pt-14">
        <h2 className="text-2xl font-bold">{t.landing.demoTitle}</h2>
        <p className="mb-4 text-slate-600">{t.landing.demoSubtitle}</p>
        <DemoQuiz
          questions={demo.map((q) => renderReviewedQuestion(q, locale))}
          subjectNames={demo.map((q) => subjectName(q.subjectId))}
          freeDaily={FREE_DAILY_QUESTIONS}
        />
      </section>

      {/* 4. Choix de l'examen */}
      <section className="mx-auto max-w-5xl px-4 pt-14">
        <h2 className="text-2xl font-bold">{t.landing.chooseTitle}</h2>
        <h3 className="mb-2 mt-5 text-sm font-semibold uppercase tracking-wide text-slate-500">{t.landing.exams}</h3>
        <TrackChips list={tracks.filter((x) => x.kind === 'exam')} />
        <h3 className="mb-2 mt-5 text-sm font-semibold uppercase tracking-wide text-slate-500">{t.landing.contests}</h3>
        <TrackChips list={tracks.filter((x) => x.kind === 'contest')} />
      </section>

      {/* 5. Comment ça marche */}
      <section className="mx-auto max-w-5xl px-4 pt-14">
        <h2 className="mb-5 text-2xl font-bold">{t.landing.howTitle}</h2>
        <ol className="grid gap-4 sm:grid-cols-3">
          {[[t.landing.how1Title, t.landing.how1Text, '🎯'], [t.landing.how2Title, t.landing.how2Text, '✍️'], [t.landing.how3Title, t.landing.how3Text, '📈']].map(([title, text, icon], i) => (
            <li key={title} className="card">
              <p className="text-3xl">{icon}</p>
              <p className="mt-2 font-bold">{i + 1}. {title}</p>
              <p className="mt-1 text-sm text-slate-600">{text}</p>
            </li>
          ))}
        </ol>
      </section>

      {/* 6. Prix */}
      <section className="mx-auto max-w-5xl px-4 pt-14">
        <h2 className="text-2xl font-bold">{t.landing.pricingTitle}</h2>
        <p className="mb-5 text-slate-600">{t.landing.pricingSubtitle}</p>
        <div className="grid gap-3 sm:grid-cols-4">
          <div className="card">
            <p className="font-semibold">{t.common.free}</p>
            <p className="mt-1 text-2xl font-extrabold">0 FCFA</p>
            <p className="text-sm text-slate-500">{fmt(t.landing.freePerDay, { n: FREE_DAILY_QUESTIONS })}</p>
          </div>
          {plans.length > 3 ? (
            // Un pass par série : une seule carte, l'élève choisit sa série sur la page Abonnement.
            <div className="card ring-2 ring-brand-600 sm:col-span-2">
              <p className="font-semibold">{t.pricing.title}</p>
              <p className="mt-1 text-2xl font-extrabold text-brand-700">{formatXaf(cheapest, locale)}</p>
              <p className="text-sm text-slate-500">{t.pricing.subtitle}</p>
            </div>
          ) : plans.map((p) => (
            <div key={p.id} className={`card ${p.isHighlighted ? 'ring-2 ring-brand-600' : ''}`}>
              <p className="font-semibold">{pick(locale, p.nameFr, p.nameEn)}</p>
              <p className="mt-1 text-2xl font-extrabold text-brand-700">{formatXaf(p.priceXaf, locale)}</p>
              <p className="text-sm text-slate-500">{p.descriptionFr}</p>
            </div>
          ))}
        </div>
        <div className="mt-4 flex items-center gap-3 text-sm text-slate-600">
          <span className="chip bg-yellow-100 text-yellow-900">MTN MoMo</span>
          <span className="chip bg-orange-100 text-orange-800">Orange Money</span>
          <Link href={`/${locale}/abonnement`} className="ml-auto font-semibold text-brand-700">{t.landing.seePricing} →</Link>
        </div>
      </section>

      {/* 7. FAQ */}
      <section className="mx-auto max-w-2xl px-4 pt-14">
        <h2 className="mb-4 text-2xl font-bold">{t.landing.faqTitle}</h2>
        <div className="space-y-2">
          {t.landing.faq.map((f) => (
            <details key={f.q} className="card p-4">
              <summary className="cursor-pointer font-semibold">{f.q}</summary>
              <p className="mt-2 text-slate-600">{f.a}</p>
            </details>
          ))}
        </div>
      </section>

      {/* 8. CTA final */}
      <section className="mx-auto max-w-5xl px-4 pt-14">
        <div className="rounded-3xl bg-slate-900 px-6 py-10 text-center text-white">
          <h2 className="text-2xl font-bold sm:text-3xl">{t.landing.finalTitle}</h2>
          <p className="mt-2 text-white/70">{fmt(t.results.upsellText, { price: formatXaf(cheapest, locale) })}</p>
          <Link href={`/${locale}/inscription`} className="btn-sun mt-6 text-lg">{t.landing.ctaPrimary}</Link>
        </div>
      </section>
    </>
  )
}
