// Page d'une séquence pour un examen : toutes les matières de cette séquence,
// avec sujets et corrigés. Le rappel « Séquence N » reste visible en haut de l'écran.
import { notFound } from 'next/navigation'
import Link from 'next/link'
import { getRepo } from '@/lib/data/repo'
import { getCurrentUser } from '@/lib/auth/session'
import { passCoversTrack } from '@/lib/access'
import { fmt, pick } from '@/lib/i18n'
import { resolveLocale } from '@/lib/page'
import { matieresForSequence, sequenceListForTrack } from '@/lib/sequences'
import { shortExam } from '@/lib/seo'
import type { Metadata } from 'next'
import { SequenceCorrection } from '@/components/SequenceCorrection'

export async function generateMetadata({ params }: { params: Promise<{ locale: string; track: string; n: string }> }): Promise<Metadata> {
  const { locale, t } = await resolveLocale(params)
  const { track: slug, n } = await params
  const track = await (await getRepo()).getTrackBySlug(slug)
  const matieres = track ? matieresForSequence(track.slug, Number(n)) : []
  if (!track || !matieres.length) return {}
  const exam = shortExam(pick(locale, track.nameFr, track.nameEn))
  return {
    title: fmt(t.seo.sequenceTitle, { exam, n }),
    description: fmt(t.seo.sequenceDescription, { exam, n, m: matieres.reduce((a, g) => a + g.items.length, 0), subjects: matieres.map((g) => g.matiere).join(', ') }),
  }
}

export default async function SequencePage({ params }: { params: Promise<{ locale: string; track: string; n: string }> }) {
  const { locale, t } = await resolveLocale(params)
  const { track: slug, n: nParam } = await params
  const n = Number(nParam)
  if (!Number.isInteger(n)) notFound()
  const repo = await getRepo()
  const track = await repo.getTrackBySlug(slug)
  if (!track) notFound()
  const matieres = matieresForSequence(track.slug, n)
  if (matieres.length === 0) notFound()
  const allSequences = sequenceListForTrack(track.slug)

  const user = await getCurrentUser()
  const passes = user ? await repo.getActivePasses(user.id) : []
  const hasPass = passCoversTrack(passes, track)
  const myCopies = user && hasPass ? await repo.listSequenceCopies(user.id) : []
  const examName = pick(locale, track.nameFr, track.nameEn)
  const label = fmt(t.sequences.sequenceLabel, { n })
  const here = `/${locale}/examens/${track.slug}/sequence/${n}`

  return (
    <div className="mx-auto max-w-3xl px-4 py-8">
      <Link href={`/${locale}/examens/${track.slug}#sequences`} className="text-sm text-slate-500">← {examName} · {t.sequences.backToSequences}</Link>

      <div className="sticky top-[57px] z-20 -mx-4 mt-2 bg-brand-700 px-4 py-3 text-white shadow sm:rounded-xl">
        <p className="text-xs uppercase tracking-wide opacity-80">{examName}</p>
        <h1 className="text-2xl font-bold sm:text-3xl">📌 {label}</h1>
      </div>
      <p className="mt-3 text-slate-600">{fmt(t.sequences.sequencePageHint, { n, exam: examName })}</p>

      <nav className="mt-3 flex flex-wrap items-center gap-2 text-sm">
        <span className="text-slate-500">{t.sequences.otherSequences}</span>
        {allSequences.map((sq) => (
          <Link key={sq.sequence} href={`/${locale}/examens/${track.slug}/sequence/${sq.sequence}`}
            className={`rounded-full px-3 py-1 font-semibold ring-1 ${sq.sequence === n ? 'bg-brand-700 text-white ring-brand-700' : 'bg-white text-brand-700 ring-brand-100 hover:ring-brand-600'}`}>
            {sq.sequence}
          </Link>
        ))}
      </nav>

      {!hasPass && (
        <div className="mt-4 rounded-xl border border-amber-200 bg-amber-50 p-4 text-sm text-slate-800">
          <p>{track.level === 'SECONDE' ? t.sequences.bonusBanner : t.track.onePassBanner}</p>
          <Link href={`/${locale}/abonnement?raison=correction_requires_pass&serie=${track.slug}`} className="btn-sun mt-3 inline-block px-4 py-2 text-sm">{t.sequences.lockedCta}</Link>
        </div>
      )}

      <div className="mt-6 space-y-4">
        {matieres.map((g) => (
          <section key={g.matiere} className="card p-4">
            <h2 className="flex flex-wrap items-baseline justify-between gap-2 font-bold">
              <span>{g.matiere}</span>
              <span className="chip bg-brand-50 text-brand-700">{label}</span>
            </h2>
            <ul className="mt-3 space-y-2">
              {g.items.map((ep) => (
                <li key={ep.id} className="flex flex-wrap items-center justify-between gap-2 rounded-xl bg-slate-50 p-3">
                  <span className="min-w-0">
                    <span className="block font-medium">{fmt(t.sequences.item, { n: ep.numero })}</span>
                    {ep.annee && <span className="text-xs text-slate-500">{ep.annee}</span>}
                  </span>
                  <span className="flex flex-wrap items-center gap-3 text-sm">
                    {hasPass ? (<>
                      <a href={`/api/sequences/${ep.id}/sujet`} target="_blank" rel="noopener" className="font-semibold text-brand-700">📄 {t.sequences.sujet}</a>
                      <SequenceCorrection id={ep.id} returnTo={here}
                        sent={myCopies.some((c) => c.sequenceId === ep.id)}
                        score={myCopies.find((c) => c.sequenceId === ep.id)?.selfScore20 ?? null} />
                    </>) : (
                      <Link href={`/${locale}/abonnement?raison=correction_requires_pass&serie=${track.slug}`} className="text-xs font-semibold text-slate-500">🔒 {t.sequences.locked}</Link>
                    )}
                  </span>
                </li>
              ))}
            </ul>
          </section>
        ))}
      </div>
    </div>
  )
}
