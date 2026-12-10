// Résultat : note sur 20, mention, détail par chapitre et correction de chaque question.
import { notFound, redirect } from 'next/navigation'
import Link from 'next/link'
import { getRepo } from '@/lib/data/repo'
import { getCurrentUser } from '@/lib/auth/session'
import { renderReviewedQuestion } from '@/lib/attempts'
import { mention } from '@/lib/scoring'
import { passCoversNow } from '@/lib/access'
import { fmt, pick } from '@/lib/i18n'
import { resolveLocale } from '@/lib/page'
import { formatScore, formatXaf } from '@/lib/format'
import { OptionList } from '@/components/OptionList'

export const metadata = { title: 'Résultat', robots: { index: false } }

export default async function ResultPage({ params }: { params: Promise<{ locale: string; id: string }> }) {
  const { locale, t } = await resolveLocale(params)
  const { id } = await params
  const user = await getCurrentUser()
  if (!user) redirect(`/${locale}/connexion?next=/${locale}/resultats/${id}`)

  const repo = await getRepo()
  const attempt = await repo.getAttempt(id)
  if (!attempt || attempt.userId !== user.id) notFound()
  if (attempt.status === 'in_progress') redirect(`/${locale}/test/${id}`)

  const [questions, answers, track, passes, plans] = await Promise.all([
    repo.getQuestions(attempt.questionIds), repo.listAnswers(id), repo.getTrack(attempt.trackId),
    repo.getActivePasses(user.id), repo.listPlans(),
  ])
  const chapters = await repo.listChapters([...new Set(questions.map((q) => q.subjectId))])
  const byQ = new Map(answers.map((a) => [a.questionId, a]))
  const score = attempt.score20 ?? 0
  const m = mention(score)
  const total = questions.length
  const successRate = total ? Math.round(((attempt.correctCount ?? 0) / total) * 100) : 0

  // Réussite par chapitre dans CE test
  const perChapter = new Map<string, { name: string; ok: number; n: number }>()
  for (const q of questions) {
    const ch = chapters.find((c) => c.id === q.chapterId)
    const key = q.chapterId ?? 'none'
    const cur = perChapter.get(key) ?? { name: ch ? pick(locale, ch.nameFr, ch.nameEn) : '—', ok: 0, n: 0 }
    cur.n++
    if (byQ.get(q.id)?.isCorrect) cur.ok++
    perChapter.set(key, cur)
  }

  const ringColor = score >= 14 ? 'text-emerald-500' : score >= 10 ? 'text-brand-600' : 'text-flag-red'

  return (
    <div className="mx-auto max-w-2xl px-4 py-8">
      <h1 className="text-2xl font-bold">{t.results.title}</h1>

      {/* Note */}
      <section className="card mt-4 text-center">
        <div className={`mx-auto flex h-36 w-36 flex-col items-center justify-center rounded-full border-[10px] border-current ${ringColor}`}>
          <span className="text-4xl font-extrabold text-slate-900">{formatScore(score, locale)}</span>
          <span className="text-sm font-semibold text-slate-500">{t.results.outOf20}</span>
        </div>
        <p className="mt-3 text-lg font-bold">{locale === 'fr' ? m.fr : m.en}</p>
        <dl className="mt-4 grid grid-cols-4 gap-2 text-center text-sm">
          {[[t.results.correct, attempt.correctCount, 'text-emerald-600'], [t.results.wrong, attempt.wrongCount, 'text-red-600'], [t.results.blank, attempt.blankCount, 'text-slate-500'], [t.results.successRate, `${successRate}%`, 'text-brand-700']].map(([label, value, cls]) => (
            <div key={String(label)} className="rounded-xl bg-slate-50 p-2">
              <dd className={`text-xl font-bold ${cls}`}>{value}</dd>
              <dt className="text-xs text-slate-500">{label}</dt>
            </div>
          ))}
        </dl>
        <div className="mt-5 flex flex-col gap-2 sm:flex-row sm:justify-center">
          {track && <Link href={`/${locale}/examens/${track.slug}`} className="btn-primary">{t.results.retry}</Link>}
          <Link href={`/${locale}/tableau-de-bord`} className="btn-ghost">{t.results.dashboard}</Link>
        </div>
      </section>

      {/* Par chapitre */}
      <section className="card mt-4">
        <h2 className="mb-3 font-bold">{t.results.byChapter}</h2>
        <ul className="space-y-3">
          {[...perChapter.values()].map((c) => {
            const pct = Math.round((c.ok / c.n) * 100)
            return (
              <li key={c.name}>
                <div className="flex justify-between text-sm"><span>{c.name}</span><span className="font-semibold">{c.ok}/{c.n}</span></div>
                <div className="mt-1 h-2 rounded-full bg-slate-100"><div className={`h-2 rounded-full ${pct >= 60 ? 'bg-emerald-500' : 'bg-red-400'}`} style={{ width: `${Math.max(pct, 3)}%` }} /></div>
              </li>
            )
          })}
        </ul>
      </section>

      {/* Incitation à l'achat (élèves sans pass) */}
      {!passCoversNow(passes, attempt.trackId) && plans.length > 0 && (
        <section className="mt-4 rounded-2xl bg-sun-300 p-5">
          <h2 className="font-bold">{t.results.upsellTitle}</h2>
          <p className="mt-1 text-sm">{fmt(t.results.upsellText, { price: formatXaf(Math.min(...plans.map((p) => p.priceXaf)), locale) })}</p>
          <Link href={`/${locale}/abonnement?serie=${attempt.trackId ?? ""}`} className="btn-primary mt-3">{t.results.upsellCta}</Link>
        </section>
      )}

      {/* Correction détaillée */}
      <h2 className="mb-3 mt-8 text-xl font-bold">{t.results.review}</h2>
      <ol className="space-y-4">
        {questions.map((q, i) => {
          const r = renderReviewedQuestion(q, locale)
          const a = byQ.get(q.id)
          const selected = a?.selectedOptionIds ?? []
          const verdict = !selected.length ? 'blank' : a?.isCorrect ? 'correct' : 'wrong'
          return (
            <li key={q.id} className="card">
              <div className="mb-2 flex items-center justify-between text-sm">
                <span className="font-semibold text-slate-600">{fmt(t.test.question, { i: i + 1, n: total })}</span>
                <span className={`chip ${verdict === 'correct' ? 'bg-emerald-100 text-emerald-800' : verdict === 'wrong' ? 'bg-red-100 text-red-700' : 'bg-slate-100 text-slate-600'}`}>
                  {verdict === 'correct' ? t.test.correct : verdict === 'wrong' ? t.test.wrong : t.test.blank}
                </span>
              </div>
              <div className="rich mb-3 font-medium leading-relaxed" dangerouslySetInnerHTML={{ __html: r.stemHtml }} />
              <OptionList question={r} selected={selected} correctOptionIds={r.correctOptionIds} />
              <div className="mt-3 rounded-xl bg-slate-50 p-3">
                <p className="text-sm font-semibold text-slate-600">{t.test.explanation}</p>
                <div className="rich mt-1 text-[15px] leading-relaxed text-slate-700" dangerouslySetInnerHTML={{ __html: r.explanationHtml }} />
              </div>
            </li>
          )
        })}
      </ol>
    </div>
  )
}
