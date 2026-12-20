// Sélection de l'examen / du concours
import Link from 'next/link'
import { getRepo } from '@/lib/data/repo'
import { fmt, pick } from '@/lib/i18n'
import { resolveLocale, type LocaleParams } from '@/lib/page'
import { daysUntil } from '@/lib/format'
import { countSequencesForTrack } from '@/lib/sequences'

export const metadata = { title: 'Examens et concours' }

export default async function ExamsPage({ params }: { params: LocaleParams }) {
  const { locale, t } = await resolveLocale(params)
  const tracks = await (await getRepo()).listTracks()
  const groups = [
    { title: t.landing.exams, list: tracks.filter((x) => x.kind === 'exam') },
    { title: t.landing.contests, list: tracks.filter((x) => x.kind === 'contest') },
  ]

  return (
    <div className="mx-auto max-w-5xl px-4 py-8">
      <h1 className="text-2xl font-bold sm:text-3xl">{t.catalog.title}</h1>
      <p className="mt-1 text-slate-600">{t.catalog.subtitle}</p>
      {groups.map((g) => (
        <section key={g.title} className="mt-8">
          <h2 className="mb-3 text-sm font-semibold uppercase tracking-wide text-slate-500">{g.title}</h2>
          <ul className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {g.list.map((tr) => {
              const days = tr.nextSessionDate ? daysUntil(tr.nextSessionDate) : null
              return (
                <li key={tr.id}>
                  <Link href={`/${locale}/examens/${tr.slug}`} className="card flex h-full items-start justify-between gap-3 hover:ring-brand-600">
                    <span>
                      <span className="block text-lg font-bold">{pick(locale, tr.nameFr, tr.nameEn)}</span>
                      <span className="mt-1 block text-sm text-slate-600">{pick(locale, tr.descriptionFr ?? '', tr.descriptionEn)}</span>
                      {countSequencesForTrack(tr.slug) > 0 && (
                        <span className="mt-2 block text-sm font-semibold text-brand-700">{fmt(t.landing.sequencesCount, { n: countSequencesForTrack(tr.slug) })}</span>
                      )}
                    </span>
                    {days !== null && days > 0 && <span className="chip shrink-0 bg-sun-300 text-slate-900">{fmt(t.common.daysLeft, { n: days })}</span>}
                  </Link>
                </li>
              )
            })}
          </ul>
        </section>
      ))}
    </div>
  )
}
