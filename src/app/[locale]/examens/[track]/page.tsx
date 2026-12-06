// Page d'un examen : matières (coefficients), entraînement par matière ou chapitre,
// mini-tests gratuits et épreuves blanches chronométrées.
import { notFound } from 'next/navigation'
import Link from 'next/link'
import { getRepo } from '@/lib/data/repo'
import { getCurrentUser } from '@/lib/auth/session'
import { cameroonDay, FREE_DAILY_QUESTIONS, passCoversNow } from '@/lib/access'
import { fmt, pick } from '@/lib/i18n'
import { resolveLocale } from '@/lib/page'
import { daysUntil, formatScore } from '@/lib/format'
import { StartButton } from '@/components/StartButton'

export default async function TrackPage({ params }: { params: Promise<{ locale: string; track: string }> }) {
  const { locale, t } = await resolveLocale(params)
  const { track: slug } = await params
  const repo = await getRepo()
  const track = await repo.getTrackBySlug(slug)
  if (!track) notFound()

  const user = await getCurrentUser()
  const [subjects, papers, passes, freeUsed] = await Promise.all([
    repo.listTrackSubjects(track.id),
    repo.listPapers(track.id),
    user ? repo.getActivePasses(user.id) : Promise.resolve([]),
    user ? repo.getFreeUsage(user.id, cameroonDay()) : Promise.resolve(0),
  ])
  const chapters = await repo.listChapters(subjects.map((s) => s.id))
  const hasPass = passCoversNow(passes, track.id)
  const usedFreePapers = user
    ? new Set((await Promise.all(papers.filter((p) => p.isFree).map(async (p) => ((await repo.hasAttemptOnPaper(user.id, p.id)) ? p.id : null)))).filter(Boolean))
    : new Set<string>()
  const days = track.nextSessionDate ? daysUntil(track.nextSessionDate) : null

  return (
    <div className="mx-auto max-w-3xl px-4 py-8">
      <Link href={`/${locale}/examens`} className="text-sm text-slate-500">← {t.nav.exams}</Link>
      <div className="mt-2 flex flex-wrap items-center gap-3">
        <h1 className="text-2xl font-bold sm:text-3xl">{pick(locale, track.nameFr, track.nameEn)}</h1>
        {days !== null && days > 0 && <span className="chip bg-sun-300 text-slate-900">{fmt(t.common.daysLeft, { n: days })}</span>}
      </div>
      <p className="mt-1 text-slate-600">{pick(locale, track.descriptionFr ?? '', track.descriptionEn)}</p>

      {user && (
        <p className={`mt-4 rounded-xl p-3 text-sm ${hasPass ? 'bg-emerald-50 text-emerald-800' : 'bg-slate-100 text-slate-700'}`}>
          {hasPass ? `✅ ${t.track.passActive}` : (
            <>
              {fmt(t.track.freeLeft, { n: Math.max(0, FREE_DAILY_QUESTIONS - freeUsed) })} ·{' '}
              <Link href={`/${locale}/abonnement`} className="font-semibold text-brand-700">{t.dashboard.upgrade}</Link>
            </>
          )}
        </p>
      )}

      <h2 className="mb-3 mt-8 text-sm font-semibold uppercase tracking-wide text-slate-500">{t.track.subjects}</h2>
      <div className="space-y-4">
        {subjects.map((s) => {
          const subjectPapers = papers.filter((p) => p.subjectId === s.id)
          const subjectChapters = chapters.filter((c) => c.subjectId === s.id)
          return (
            <section key={s.id} className="card">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <h3 className="text-lg font-bold">{s.icon} {pick(locale, s.nameFr, s.nameEn)}</h3>
                  <p className="text-sm text-slate-500">{fmt(t.common.coefficient, { n: s.coefficient })} · {t.track.practiceHint}</p>
                </div>
                <StartButton trackId={track.id} subjectId={s.id} label={t.track.practice} />
              </div>

              {subjectChapters.length > 0 && (
                <details className="mt-3">
                  <summary className="cursor-pointer text-sm font-semibold text-brand-700">{t.track.byChapter}</summary>
                  <ul className="mt-2 flex flex-wrap gap-2">
                    {subjectChapters.map((c) => (
                      <li key={c.id}>
                        <StartButton trackId={track.id} subjectId={s.id} chapterId={c.id} label={pick(locale, c.nameFr, c.nameEn)}
                          className="rounded-full bg-slate-100 px-3 py-1.5 text-sm font-medium hover:bg-brand-50 disabled:opacity-50" />
                      </li>
                    ))}
                  </ul>
                </details>
              )}

              {subjectPapers.length > 0 && (
                <div className="mt-4 border-t border-slate-100 pt-3">
                  <p className="mb-2 text-sm font-semibold text-slate-700">⏱ {t.track.papers}</p>
                  <ul className="space-y-2">
                    {subjectPapers.map((p) => {
                      const locked = !hasPass && !p.isFree
                      const used = !hasPass && p.isFree && usedFreePapers.has(p.id)
                      return (
                        <li key={p.id} className="flex items-center justify-between gap-3 rounded-xl bg-slate-50 p-3">
                          <span className="min-w-0">
                            <span className="block font-medium">{pick(locale, p.titleFr, p.titleEn)}</span>
                            <span className="text-xs text-slate-500">
                              {fmt(t.common.questions, { n: p.questionCount })} · {fmt(t.common.minutes, { n: p.durationMinutes })}
                              {p.pointsWrong < 0 && ` · ${fmt(t.track.negativeMarking, { n: formatScore(p.pointsWrong, locale) })}`}
                            </span>
                          </span>
                          {p.isFree && !hasPass && <span className="chip bg-emerald-100 text-emerald-800">{t.common.free}</span>}
                          {used ? (
                            <span className="text-xs text-slate-400">{t.track.alreadyUsed}</span>
                          ) : locked ? (
                            <Link href={`/${locale}/abonnement?raison=paper_requires_pass`} className="shrink-0 text-sm font-semibold text-slate-500">🔒 {t.track.locked}</Link>
                          ) : (
                            <StartButton trackId={track.id} paperId={p.id} mode="timed" label={t.track.start} className="btn-sun shrink-0 px-4 py-2 text-sm" />
                          )}
                        </li>
                      )
                    })}
                  </ul>
                </div>
              )}
            </section>
          )
        })}
      </div>
    </div>
  )
}
