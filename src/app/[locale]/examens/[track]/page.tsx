// Page d'un examen : matières (coefficients), entraînement par matière ou chapitre,
// mini-tests gratuits et épreuves blanches chronométrées.
import { notFound } from 'next/navigation'
import Link from 'next/link'
import { getRepo } from '@/lib/data/repo'
import { getCurrentUser } from '@/lib/auth/session'
import { cameroonDay, FREE_DAILY_QUESTIONS, passCoversTrack } from '@/lib/access'
import { fmt, pick } from '@/lib/i18n'
import { resolveLocale } from '@/lib/page'
import { daysUntil, formatScore } from '@/lib/format'
import { StartButton } from '@/components/StartButton'
import { SujetStartButton } from '@/components/SujetStartButton'
import { listSujetsForTrack, sujetSummary } from '@/lib/sujets'
import { sequencesForTrack } from '@/lib/sequences'
import { SequenceCorrection } from '@/components/SequenceCorrection'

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
  const hasPass = passCoversTrack(passes, track)
  const usedFreePapers = user
    ? new Set((await Promise.all(papers.filter((p) => p.isFree).map(async (p) => ((await repo.hasAttemptOnPaper(user.id, p.id)) ? p.id : null)))).filter(Boolean))
    : new Set<string>()
  const days = track.nextSessionDate ? daysUntil(track.nextSessionDate) : null
  const sujets = listSujetsForTrack(track.slug).map(sujetSummary)
  const sequences = sequencesForTrack(track.slug)
  const myCopies = user && hasPass ? await repo.listSequenceCopies(user.id) : []
  const sujetAttempts = user && sujets.length ? await repo.listSujetAttempts(user.id, 200) : []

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
              <Link href={`/${locale}/abonnement?serie=${track.slug}`} className="font-semibold text-brand-700">{t.dashboard.upgrade}</Link>
            </>
          )}
        </p>
      )}

      {!hasPass && track.level !== 'SECONDE' && (
        <div className="mt-4 rounded-xl border border-amber-200 bg-amber-50 p-4 text-sm text-slate-800">
          <p>{t.track.onePassBanner}</p>
          <Link href={`/${locale}/abonnement?serie=${track.slug}`} className="btn-sun mt-3 inline-block px-4 py-2 text-sm">{t.sequences.lockedCta}</Link>
        </div>
      )}

      {sujets.length > 0 && (
        <section id="epreuves" className="mt-8 scroll-mt-20">
          <h2 className="text-sm font-semibold uppercase tracking-wide text-slate-500">📝 {t.sujet.section}</h2>
          <p className="mt-1 text-sm text-slate-600">{t.sujet.sectionHint}</p>
          {subjects.filter((sub) => sujets.some((sj) => sj.subject === sub.slug)).map((sub) => (
          <div key={sub.id} className="mt-4">
          <h3 className="text-sm font-bold text-slate-700">{sub.icon} {pick(locale, sub.nameFr, sub.nameEn)}</h3>
          <ul className="mt-2 space-y-3">
            {sujets.filter((sj) => sj.subject === sub.slug).map((sj) => {
              const mine = sujetAttempts.filter((a) => a.sujetSlug === sj.slug)
              const open = mine.find((a) => a.status !== 'completed')
              const best = Math.max(-1, ...mine.filter((a) => a.status === 'completed').map((a) => a.score20 ?? 0))
              const freeUsed = !hasPass && sj.free && mine.length > 0
              const locked = !hasPass && !sj.free
              return (
                <li key={sj.slug} className="card flex flex-wrap items-center justify-between gap-3 p-4">
                  <span className="min-w-0">
                    <span className="block font-semibold">{sj.title}</span>
                    <span className="text-xs text-slate-500">
                      {fmt(t.sujet.duration, { n: sj.durationMinutes })} · {fmt(t.sujet.exercises, { n: sj.exerciseCount })} · {fmt(t.sujet.points, { n: sj.totalPoints })}
                    </span>
                    {best >= 0 && <span className="block text-xs font-semibold text-brand-700">{fmt(t.sujet.best, { n: formatScore(best, locale) })}</span>}
                  </span>
                  <span className="flex items-center gap-2">
                    {sj.free && !hasPass && !freeUsed && <span className="chip bg-emerald-100 text-emerald-800">{t.common.free}</span>}
                    {open ? (
                      <Link href={`/${locale}/epreuve/${open.id}`} className="btn-sun px-4 py-2 text-sm">{open.status === 'to_review' ? t.sujet.finishReview : t.sujet.resume}</Link>
                    ) : freeUsed ? (
                      <Link href={`/${locale}/abonnement?raison=free_sujet_used&serie=${track.slug}`} className="text-sm font-semibold text-slate-500">🔒 {t.sujet.freeUsed}</Link>
                    ) : locked ? (
                      <Link href={`/${locale}/abonnement?raison=sujet_requires_pass&serie=${track.slug}`} className="text-sm font-semibold text-slate-500">🔒 {t.sujet.locked}</Link>
                    ) : (
                      <SujetStartButton slug={sj.slug} track={track.slug} label={best >= 0 ? t.sujet.retake : t.sujet.start} />
                    )}
                  </span>
                </li>
              )
            })}
          </ul>
          </div>
          ))}
        </section>
      )}

      {sequences.length > 0 && (
        <section id="sequences" className="mt-8 scroll-mt-20">
          <h2 className="text-sm font-semibold uppercase tracking-wide text-slate-500">🗂️ {t.sequences.section}</h2>
          <p className="mt-1 text-sm text-slate-600">{t.sequences.hint}</p>
          {!hasPass && track.level === 'SECONDE' && (
            <div className="mt-3 rounded-xl bg-amber-50 p-4 text-sm text-amber-900">
              <p>{t.sequences.bonusBanner}</p>
              <Link href={`/${locale}/abonnement?raison=correction_requires_pass&serie=${track.slug}`} className="btn-primary mt-3 inline-block px-4 py-2 text-sm">{t.sequences.lockedCta}</Link>
            </div>
          )}
          <div className="mt-3 space-y-3">
            {sequences.map((g) => (
              <details key={g.matiere} className="card p-4">
                <summary className="cursor-pointer font-semibold">
                  {g.matiere} <span className="text-sm font-normal text-slate-500">· {g.count === 1 ? t.sequences.countOne : fmt(t.sequences.count, { n: g.count })}</span>
                </summary>
                {g.groups.map((sg) => (
                  <div key={sg.sequence} className="mt-3">
                    <h3 className="text-sm font-bold text-brand-700">{fmt(t.sequences.sequenceLabel, { n: sg.sequence })}</h3>
                    <ul className="mt-2 space-y-2">
                      {sg.items.map((ep) => (
                        <li key={ep.id} className="flex flex-wrap items-center justify-between gap-2 rounded-xl bg-slate-50 p-3">
                          <span className="min-w-0">
                            <span className="block font-medium">{fmt(t.sequences.item, { n: ep.numero })}</span>
                            {ep.annee && <span className="text-xs text-slate-500">{ep.annee}</span>}
                          </span>
                          <span className="flex flex-wrap items-center gap-3 text-sm">
                            {hasPass ? (<>
                              <a href={`/api/sequences/${ep.id}/sujet`} target="_blank" rel="noopener" className="font-semibold text-brand-700">📄 {t.sequences.sujet}</a>
                              <SequenceCorrection id={ep.id} returnTo={`/${locale}/examens/${track.slug}`}
                                sent={myCopies.some((c) => c.sequenceId === ep.id)}
                                score={myCopies.find((c) => c.sequenceId === ep.id)?.selfScore20 ?? null} />
                            </>) : (
                              <Link href={`/${locale}/abonnement?raison=correction_requires_pass&serie=${track.slug}`} className="text-xs font-semibold text-slate-500">🔒 {t.sequences.locked}</Link>
                            )}
                          </span>
                        </li>
                      ))}
                    </ul>
                  </div>
                ))}
              </details>
            ))}
          </div>
        </section>
      )}

      {subjects.length > 0 && <h2 className="mb-3 mt-8 text-sm font-semibold uppercase tracking-wide text-slate-500">{t.track.subjects}</h2>}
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
                            <Link href={`/${locale}/abonnement?raison=paper_requires_pass&serie=${track.slug}`} className="shrink-0 text-sm font-semibold text-slate-500">🔒 {t.track.locked}</Link>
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
