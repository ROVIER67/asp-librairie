// Épreuve complète : copie en cours → auto-évaluation des questions rédigées → note et corrigé.
import { notFound, redirect } from 'next/navigation'
import Link from 'next/link'
import { getRepo } from '@/lib/data/repo'
import { getCurrentUser } from '@/lib/auth/session'
import { getSujet } from '@/lib/sujets'
import { allItems } from '@/lib/sujets/grading'
import { renderCorrection, renderSujet } from '@/lib/sujets/service'
import { mention } from '@/lib/scoring'
import { fmt } from '@/lib/i18n'
import { resolveLocale } from '@/lib/page'
import { formatScore } from '@/lib/format'
import { SujetRunner } from '@/components/SujetRunner'
import { SujetReview } from '@/components/SujetReview'

export const metadata = { title: 'Épreuve', robots: { index: false } }

const LETTERS = 'ABCDEFGH'

export default async function SujetPage({ params }: { params: Promise<{ locale: string; id: string }> }) {
  const { locale, t } = await resolveLocale(params)
  const { id } = await params
  const user = await getCurrentUser()
  if (!user) redirect(`/${locale}/connexion?next=/${locale}/epreuve/${id}`)

  const repo = await getRepo()
  const attempt = await repo.getSujetAttempt(id)
  if (!attempt || attempt.userId !== user.id) notFound()
  const sujet = getSujet(attempt.sujetSlug)
  if (!sujet) notFound()
  const track = attempt.trackId ? await repo.getTrack(attempt.trackId) : null

  if (attempt.status === 'in_progress') {
    return (
      <SujetRunner attemptId={attempt.id} sujet={renderSujet(sujet)} expiresAt={attempt.expiresAt} serverNow={Date.now()}
        initial={attempt.answers} />
    )
  }

  const correction = renderCorrection(sujet)
  const nf = (n: number) => n.toLocaleString(locale === 'fr' ? 'fr-FR' : 'en-GB', { maximumFractionDigits: 2 })
  const openItems = correction.exercises.flatMap((e) => e.items).filter((i) => i.kind === 'open')
  const openMax = openItems.reduce((a, i) => a + i.points, 0)
  const autoMax = (attempt.maxScore ?? 0) - openMax

  if (attempt.status === 'to_review') {
    return (
      <div className="mx-auto max-w-3xl px-4 py-8">
        <SujetReview attemptId={attempt.id} items={openItems} autoScore={attempt.autoScore ?? 0} autoMax={autoMax}
          answers={Object.fromEntries(openItems.map((i) => [i.id, typeof attempt.answers[i.id] === 'string' ? (attempt.answers[i.id] as string) : '']))} />
      </div>
    )
  }

  // ---------- Résultat ----------
  const score = attempt.score20 ?? 0
  const m = mention(score)
  const ringColor = score >= 14 ? 'text-emerald-500' : score >= 10 ? 'text-brand-600' : 'text-flag-red'
  const results = attempt.results ?? {}
  const verdictCls = { correct: 'bg-emerald-100 text-emerald-800', wrong: 'bg-red-100 text-red-700', blank: 'bg-slate-100 text-slate-600', self: 'bg-sky-100 text-sky-800' }
  const itemsById = new Map(allItems(sujet).map((i) => [i.id, i]))

  return (
    <div className="mx-auto max-w-3xl px-4 py-8">
      <h1 className="text-2xl font-bold">{t.sujet.resultTitle}</h1>
      <p className="text-sm text-slate-500">{sujet.title}</p>

      <section className="card mt-4 text-center">
        <div className={`mx-auto flex h-36 w-36 flex-col items-center justify-center rounded-full border-[10px] border-current ${ringColor}`}>
          <span className="text-4xl font-extrabold text-slate-900">{formatScore(score, locale)}</span>
          <span className="text-sm font-semibold text-slate-500">{t.results.outOf20}</span>
        </div>
        <p className="mt-3 text-lg font-bold">{locale === 'fr' ? m.fr : m.en}</p>
        <p className="mt-1 text-sm text-slate-600">{fmt(t.sujet.rawScore, { n: nf((attempt.autoScore ?? 0) + (attempt.selfScore ?? 0)), max: nf(attempt.maxScore ?? 0) })}</p>
        <div className="mx-auto mt-3 max-w-sm space-y-1 text-left text-sm">
          <p>🤖 {fmt(t.sujet.autoPart, { n: nf(attempt.autoScore ?? 0), max: nf(autoMax) })}</p>
          {openMax > 0 && <p>✍️ {fmt(t.sujet.selfPart, { n: nf(attempt.selfScore ?? 0), max: nf(openMax) })}</p>}
        </div>
        <div className="mt-5 flex flex-col gap-2 sm:flex-row sm:justify-center">
          {track && <Link href={`/${locale}/examens/${track.slug}#epreuves`} className="btn-primary">{t.sujet.backToExam}</Link>}
          <Link href={`/${locale}/tableau-de-bord`} className="btn-ghost">{t.results.dashboard}</Link>
        </div>
      </section>

      {/* Détail par exercice */}
      <section className="card mt-4">
        <ul className="space-y-3">
          {correction.exercises.map((e) => {
            const got = e.items.reduce((a, i) => a + (results[i.id]?.points ?? 0), 0)
            const pct = e.points ? Math.round((got / e.points) * 100) : 0
            return (
              <li key={e.title}>
                <div className="flex justify-between gap-3 text-sm"><span>{e.title}</span><span className="shrink-0 font-semibold">{nf(got)} / {nf(e.points)}</span></div>
                <div className="mt-1 h-2 rounded-full bg-slate-100"><div className={`h-2 rounded-full ${pct >= 50 ? 'bg-emerald-500' : 'bg-red-400'}`} style={{ width: `${Math.max(pct, 3)}%` }} /></div>
              </li>
            )
          })}
        </ul>
      </section>

      {/* Corrigé détaillé */}
      {correction.exercises.map((e) => (
        <section key={e.title} className="mt-6">
          <h2 className="text-lg font-bold">{e.title}</h2>
          {e.statementHtml && <div className="rich mt-2 rounded-xl bg-white p-3 text-sm ring-1 ring-slate-200" dangerouslySetInnerHTML={{ __html: e.statementHtml }} />}
          <ol className="mt-3 space-y-3">
            {e.items.map((item) => {
              const r = results[item.id] ?? { points: 0, max: item.points, verdict: 'blank' as const }
              const answer = attempt.answers[item.id]
              const def = itemsById.get(item.id)
              const answerText = Array.isArray(answer) ? '' : (answer ?? '').trim()
              return (
                <li key={item.id} className="card">
                  <div className="flex items-start justify-between gap-3">
                    <p className="leading-relaxed"><b className="mr-1">{item.id}.</b><span className="rich" dangerouslySetInnerHTML={{ __html: item.promptHtml }} /></p>
                    <span className={`chip shrink-0 ${verdictCls[r.verdict]}`}>{t.sujet.verdict[r.verdict]} · {nf(r.points)}/{nf(r.max)}</span>
                  </div>
                  {item.kind === 'choice' && (
                    <ul className="mt-2 space-y-1 text-sm">
                      {item.optionsHtml!.map((html, pos) => {
                        const i = item.optionIndex![pos]
                        const right = item.correctOptions!.includes(i)
                        const picked = Array.isArray(answer) && answer.includes(i)
                        return (
                          <li key={i} className={`flex gap-2 rounded-lg px-2 py-1 ${right ? 'bg-emerald-50 font-medium' : picked ? 'bg-red-50' : ''}`}>
                            <span>{right ? '✓' : picked ? '✗' : LETTERS[pos]}</span><span className="rich" dangerouslySetInnerHTML={{ __html: html }} />
                          </li>
                        )
                      })}
                    </ul>
                  )}
                  {item.kind !== 'choice' && (
                    <div className="mt-2 grid gap-2 text-sm sm:grid-cols-2">
                      <p className="rounded-lg bg-slate-50 p-2"><span className="font-semibold text-slate-600">{t.sujet.yourAnswer} : </span>
                        <span className="whitespace-pre-wrap">{answerText || <i className="text-slate-400">{t.sujet.noAnswer}</i>}</span></p>
                      {item.expected && <p className="rounded-lg bg-emerald-50 p-2"><span className="font-semibold text-emerald-800">{t.sujet.expected} : </span>{item.expected}</p>}
                    </div>
                  )}
                  {item.kind === 'open' && def?.kind === 'open' && (
                    <ul className="mt-2 space-y-1 text-sm">
                      {item.criteriaHtml!.map((c, i) => {
                        const ok = (attempt.selfAssessment[item.id] ?? []).includes(i)
                        return <li key={i} className="flex gap-2"><span>{ok ? '☑' : '☐'}</span><span className="rich flex-1" dangerouslySetInnerHTML={{ __html: c.html }} /><span className="text-slate-500">{nf(c.points)}</span></li>
                      })}
                    </ul>
                  )}
                  <div className="mt-3 rounded-xl bg-sky-50 p-3">
                    <p className="text-sm font-semibold text-sky-900">{t.sujet.correction}</p>
                    <div className="rich mt-1 text-[15px] leading-relaxed text-slate-700" dangerouslySetInnerHTML={{ __html: item.solutionHtml }} />
                  </div>
                </li>
              )
            })}
          </ol>
        </section>
      ))}
    </div>
  )
}
