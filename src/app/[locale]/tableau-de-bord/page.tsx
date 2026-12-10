// Tableau de bord : statut du pass, indicateurs, progression par matière,
// chapitres à renforcer (avec bouton de révision ciblée) et derniers tests.
import { redirect } from 'next/navigation'
import Link from 'next/link'
import { getRepo } from '@/lib/data/repo'
import { getCurrentUser } from '@/lib/auth/session'
import { cameroonDay, FREE_DAILY_QUESTIONS } from '@/lib/access'
import { fmt, pick } from '@/lib/i18n'
import { resolveLocale, type LocaleParams } from '@/lib/page'
import { formatDate, formatDateTime, formatPassEnd, formatScore } from '@/lib/format'
import { StartButton } from '@/components/StartButton'
import { DifficultyBadge } from '@/components/DifficultyBadge'
import { getSujet } from '@/lib/sujets'
import { getSequence } from '@/lib/sequences'
import { MASTERY_MIN, MASTERY_RATE, MAX_LEVEL, levelsBySubject } from '@/lib/progression'

export const metadata = { title: 'Ma progression', robots: { index: false } }

/** En dessous de ce taux de réussite, un chapitre est « à renforcer ». */
const WEAK_THRESHOLD = 60
const MIN_ANSWERS = 2

export default async function DashboardPage({ params }: { params: LocaleParams }) {
  const { locale, t } = await resolveLocale(params)
  const user = await getCurrentUser()
  if (!user) redirect(`/${locale}/connexion?next=/${locale}/tableau-de-bord`)

  const repo = await getRepo()
  const [passes, freeUsed, chapterStats, subjectScores, recent, subjects, tracks, history] = await Promise.all([
    repo.getActivePasses(user.id), repo.getFreeUsage(user.id, cameroonDay()), repo.getChapterStats(user.id),
    repo.getSubjectScores(user.id), repo.listRecentAttempts(user.id, 8), repo.listSubjects(), repo.listTracks(),
    repo.getQuestionHistory(user.id),
  ])
  const sujetAttempts = await repo.listSujetAttempts(user.id, 10)
  // Épreuves de séquence envoyées (copie photo) et notes que l'élève s'est données
  const seqCopies = await repo.listSequenceCopies(user.id)
  const seqByMatiere = new Map<string, { done: number; scores: number[] }>()
  for (const c of seqCopies) {
    const m = getSequence(c.sequenceId)?.matiere ?? '—'
    const cur = seqByMatiere.get(m) ?? { done: 0, scores: [] }
    cur.done += 1
    if (c.selfScore20 !== null) cur.scores.push(c.selfScore20)
    seqByMatiere.set(m, cur)
  }
  const levels = [...levelsBySubject(history)].sort((a, b) => b[1].level - a[1].level)
  const chapters = await repo.listChapters(subjects.map((s) => s.id))
  const subjectOf = (id: string | null) => subjects.find((s) => s.id === id)
  const subjectLabel = (id: string | null) => { const s = subjectOf(id); return s ? `${s.icon ?? ''} ${pick(locale, s.nameFr, s.nameEn)}` : '—' }
  const chapterLabel = (id: string | null) => { const c = chapters.find((x) => x.id === id); return c ? pick(locale, c.nameFr, c.nameEn) : '—' }

  // Indicateurs globaux
  const totalAttempts = subjectScores.reduce((s, x) => s + x.attempts, 0)
  const average = totalAttempts ? subjectScores.reduce((s, x) => s + x.avgScore20 * x.attempts, 0) / totalAttempts : 0
  const answered = chapterStats.reduce((s, x) => s + x.answered, 0)
  const correct = chapterStats.reduce((s, x) => s + x.correct, 0)
  const success = answered ? Math.round((correct / answered) * 100) : 0

  // Par matière (toutes séries et modes confondus)
  const bySubject = new Map<string, { attempts: number; sum: number; best: number }>()
  for (const s of subjectScores) {
    const key = s.subjectId ?? 'mixed'
    const cur = bySubject.get(key) ?? { attempts: 0, sum: 0, best: 0 }
    cur.attempts += s.attempts
    cur.sum += s.avgScore20 * s.attempts
    cur.best = Math.max(cur.best, s.bestScore20)
    bySubject.set(key, cur)
  }

  const weak = chapterStats.filter((c) => c.answered >= MIN_ANSWERS && c.successRate < WEAK_THRESHOLD).sort((a, b) => a.successRate - b.successRate).slice(0, 5)
  const strong = chapterStats.filter((c) => c.answered >= MIN_ANSWERS && c.successRate >= 80).sort((a, b) => b.successRate - a.successRate).slice(0, 3)
  const trackForSubject = (subjectId: string) => recent.find((a) => a.subjectId === subjectId)?.trackId ?? recent[0]?.trackId ?? tracks[0]?.id

  const activePass = passes.filter((p) => new Date(p.startsAt).getTime() <= Date.now()).sort((a, b) => b.endsAt.localeCompare(a.endsAt))[0]
  const lastEnd = passes.map((p) => p.endsAt).sort().at(-1)

  return (
    <div className="mx-auto max-w-3xl px-4 py-8">
      <h1 className="text-2xl font-bold">{fmt(t.dashboard.hello, { name: user.fullName?.split(' ')[0] ?? '' })}</h1>

      {/* Statut d'accès */}
      <div className={`mt-4 flex flex-wrap items-center justify-between gap-3 rounded-2xl p-4 ${activePass ? 'bg-emerald-50 text-emerald-900' : 'bg-white ring-1 ring-slate-200'}`}>
        {activePass && lastEnd ? (
          <span>✅ {fmt(t.dashboard.passUntil, { date: formatPassEnd(lastEnd, locale) })}</span>
        ) : (
          <>
            <span className="text-sm">{fmt(t.dashboard.freePlan, { used: Math.min(freeUsed, FREE_DAILY_QUESTIONS), limit: FREE_DAILY_QUESTIONS })}</span>
            <Link href={`/${locale}/abonnement`} className="btn-sun px-4 py-2 text-sm">{t.dashboard.upgrade}</Link>
          </>
        )}
      </div>

      {/* Épreuves complètes */}
      {seqCopies.length > 0 && (
        <section className="card mt-6">
          <h2 className="mb-3 font-bold">🗂️ {t.sequences.dashTitle} · {seqCopies.length === 1 ? t.sequences.dashDoneOne : fmt(t.sequences.dashDone, { n: seqCopies.length })}</h2>
          <ul className="space-y-2">
            {[...seqByMatiere.entries()].map(([m, v]) => (
              <li key={m} className="flex items-center justify-between rounded-xl bg-slate-50 p-3 text-sm">
                <span className="font-medium">{m} · {v.done === 1 ? t.sequences.dashDoneOne : fmt(t.sequences.dashDone, { n: v.done })}</span>
                <span className={v.scores.length ? 'font-semibold text-brand-700' : 'text-xs text-slate-500'}>
                  {v.scores.length ? fmt(t.sequences.dashAvg, { n: formatScore(v.scores.reduce((a, b) => a + b, 0) / v.scores.length, locale) }) : t.sequences.dashNoScore}
                </span>
              </li>
            ))}
          </ul>
        </section>
      )}

      {sujetAttempts.length > 0 && (
        <section className="card mt-6">
          <h2 className="mb-3 font-bold">📝 {t.sujet.historyTitle}</h2>
          <ul className="divide-y divide-slate-100">
            {sujetAttempts.map((a) => (
              <li key={a.id}>
                <Link href={`/${locale}/epreuve/${a.id}`} className="flex items-center justify-between gap-3 py-2.5">
                  <span className="min-w-0">
                    <span className="block truncate text-sm font-medium">{getSujet(a.sujetSlug)?.title ?? a.sujetSlug}</span>
                    <span className="text-xs text-slate-500">{formatDateTime(a.completedAt ?? a.startedAt, locale)}</span>
                  </span>
                  {a.status === 'completed'
                    ? <span className={`font-bold ${(a.score20 ?? 0) >= 10 ? 'text-brand-700' : 'text-red-600'}`}>{formatScore(a.score20 ?? 0, locale)}/20</span>
                    : <span className="chip bg-amber-100 text-amber-800">{a.status === 'to_review' ? t.sujet.toReview : t.sujet.inProgress}</span>}
                </Link>
              </li>
            ))}
          </ul>
        </section>
      )}

      {totalAttempts === 0 ? (
        <div className="card mt-6 text-center">
          <p className="text-4xl">🚀</p>
          <p className="mt-2 text-slate-600">{t.dashboard.empty}</p>
          <Link href={`/${locale}/examens`} className="btn-primary mt-4">{t.dashboard.startFirst}</Link>
        </div>
      ) : (
        <>
          {/* Indicateurs */}
          <section className="mt-6 grid grid-cols-2 gap-3 sm:grid-cols-4">
            {[[t.dashboard.attempts, String(totalAttempts)], [t.dashboard.average, `${formatScore(Math.round(average * 100) / 100, locale)}/20`], [t.dashboard.success, `${success}%`], [t.dashboard.answered, String(answered)]].map(([label, value]) => (
              <div key={label} className="card p-4">
                <p className="text-2xl font-extrabold text-brand-700">{value}</p>
                <p className="text-xs text-slate-500">{label}</p>
              </div>
            ))}
          </section>

          {/* Niveau par matière (progression des quiz) */}
          {levels.length > 0 && (
            <section className="card mt-6">
              <h2 className="font-bold">📈 {t.dashboard.levelTitle}</h2>
              <p className="mt-1 text-xs text-slate-500">{fmt(t.dashboard.levelIntro, { n: MASTERY_MIN })}</p>
              <ul className="mt-3 space-y-4">
                {levels.map(([subjectId, p]) => {
                  // Avancement : au moins MASTERY_MIN questions de ce niveau ET 80 % de réussite
                  const rate = p.answered ? p.correct / p.answered : 0
                  const pct = p.level === MAX_LEVEL ? 100 : Math.round(Math.min(rate / MASTERY_RATE, 1) * Math.min(p.answered / MASTERY_MIN, 1) * 100)
                  return (
                    <li key={subjectId} className="flex items-center justify-between gap-3">
                      <div className="min-w-0 flex-1">
                        <p className="flex flex-wrap items-center gap-2 text-sm font-medium">{subjectLabel(subjectId)} <DifficultyBadge level={p.level} locale={locale} /></p>
                        <div className="mt-1 h-2 rounded-full bg-slate-100"><div className="h-2 rounded-full bg-brand-600" style={{ width: `${Math.max(pct, 3)}%` }} /></div>
                        <p className="mt-0.5 text-xs text-slate-500">
                          {p.level === MAX_LEVEL ? t.dashboard.levelMax : fmt(t.dashboard.levelProgress, { rate: Math.round(rate * 100), answered: p.answered, min: MASTERY_MIN })}
                        </p>
                      </div>
                      <StartButton trackId={trackForSubject(subjectId)} subjectId={subjectId} label={t.dashboard.levelTrain} className="btn-ghost shrink-0 px-3 py-2 text-sm" />
                    </li>
                  )
                })}
              </ul>
            </section>
          )}

          {/* Chapitres à renforcer */}
          <section className="card mt-6">
            <h2 className="font-bold">🎯 {t.dashboard.weakTitle}</h2>
            {weak.length === 0 ? (
              <p className="mt-2 text-sm text-slate-600">{t.dashboard.weakEmpty}</p>
            ) : (
              <ul className="mt-3 space-y-3">
                {weak.map((c) => (
                  <li key={`${c.subjectId}:${c.chapterId}`} className="flex items-center justify-between gap-3">
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-sm font-medium">{chapterLabel(c.chapterId)} <span className="text-slate-400">· {subjectLabel(c.subjectId)}</span></p>
                      <div className="mt-1 h-2 rounded-full bg-slate-100"><div className="h-2 rounded-full bg-red-400" style={{ width: `${Math.max(c.successRate, 3)}%` }} /></div>
                      <p className="mt-0.5 text-xs text-slate-500">{c.correct}/{c.answered} · {Math.round(c.successRate)}%</p>
                    </div>
                    <StartButton trackId={trackForSubject(c.subjectId)} subjectId={c.subjectId} chapterId={c.chapterId} label={t.dashboard.practiceChapter} className="btn-primary shrink-0 px-3 py-2 text-sm" />
                  </li>
                ))}
              </ul>
            )}
            {strong.length > 0 && (
              <>
                <h3 className="mt-5 text-sm font-semibold text-slate-600">💪 {t.dashboard.strongTitle}</h3>
                <p className="mt-1 flex flex-wrap gap-2">
                  {strong.map((c) => <span key={`${c.subjectId}:${c.chapterId}`} className="chip bg-emerald-100 text-emerald-800">{chapterLabel(c.chapterId)} · {Math.round(c.successRate)}%</span>)}
                </p>
              </>
            )}
          </section>

          {/* Par matière */}
          <section className="card mt-6">
            <h2 className="mb-3 font-bold">{t.dashboard.bySubject}</h2>
            <ul className="space-y-3">
              {[...bySubject.entries()].map(([subjectId, s]) => {
                const avg = s.sum / s.attempts
                return (
                  <li key={subjectId}>
                    <div className="flex items-baseline justify-between gap-3 text-sm">
                      <span className="font-medium">{subjectLabel(subjectId)}</span>
                      <b className="whitespace-nowrap">{formatScore(Math.round(avg * 100) / 100, locale)}/20</b>
                    </div>
                    <p className="text-xs text-slate-400">{fmt(t.dashboard.best, { n: formatScore(s.best, locale) })}</p>
                    <div className="mt-1 h-2 rounded-full bg-slate-100"><div className={`h-2 rounded-full ${avg >= 10 ? 'bg-brand-600' : 'bg-amber-400'}`} style={{ width: `${Math.max((avg / 20) * 100, 3)}%` }} /></div>
                  </li>
                )
              })}
            </ul>
          </section>

          {/* Derniers tests */}
          <section className="card mt-6">
            <h2 className="mb-3 font-bold">{t.dashboard.recent}</h2>
            <ul className="divide-y divide-slate-100">
              {recent.map((a) => (
                <li key={a.id}>
                  <Link href={`/${locale}/resultats/${a.id}`} className="flex items-center justify-between gap-3 py-2.5">
                    <span className="min-w-0">
                      <span className="block truncate text-sm font-medium">{subjectLabel(a.subjectId)}</span>
                      <span className="text-xs text-slate-500">{formatDateTime(a.submittedAt ?? a.startedAt, locale)} · {a.mode === 'practice' ? t.dashboard.modePractice : t.dashboard.modeTimed}</span>
                    </span>
                    <span className={`font-bold ${(a.score20 ?? 0) >= 10 ? 'text-brand-700' : 'text-red-600'}`}>{formatScore(a.score20 ?? 0, locale)}/20</span>
                  </Link>
                </li>
              ))}
            </ul>
          </section>
        </>
      )}
    </div>
  )
}
