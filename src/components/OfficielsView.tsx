// Sujets officiels d'un examen (BEPC, Probatoire, Bac), par matière et par session, avec corrigés.
// Le sujet est gratuit. Le corrigé demande le Pass de la série et la photo de la copie.
import { notFound } from 'next/navigation'
import Link from 'next/link'
import { getRepo } from '@/lib/data/repo'
import { getCurrentUser } from '@/lib/auth/session'
import { passCoversTrack } from '@/lib/access'
import { fmt, pick } from '@/lib/i18n'
import { resolveLocale } from '@/lib/page'
import { officielsForTrack } from '@/lib/officiels'
import { sessionRange, shortExam, slugMatiere } from '@/lib/seo'
import { SequenceCorrection } from './SequenceCorrection'

/** Toutes les matières d'un examen, ou une seule quand `matiere` est donnée. */
export async function OfficielsView({ locale: rawLocale, track: slug, matiere }: { locale: string; track: string; matiere?: string }) {
  const { locale, t } = await resolveLocale(Promise.resolve({ locale: rawLocale }))
  const repo = await getRepo()
  const track = await repo.getTrackBySlug(slug)
  if (!track) notFound()
  const toutes = officielsForTrack(track.slug)
  const matieres = matiere ? toutes.filter((g) => slugMatiere(g.matiere) === matiere) : toutes
  if (matieres.length === 0) notFound()

  const user = await getCurrentUser()
  const passes = user ? await repo.getActivePasses(user.id) : []
  const hasPass = passCoversTrack(passes, track)
  const myCopies = user && hasPass ? await repo.listSequenceCopies(user.id) : []
  const examName = pick(locale, track.nameFr, track.nameEn)
  const base = `/${locale}/examens/${track.slug}/officiels`
  const here = matiere ? `${base}/${matiere}` : base
  const only = matiere ? matieres[0] : null
  const heading = only
    ? fmt(t.seo.subjectHeading, { subject: only.matiere, exam: shortExam(examName), years: sessionRange(only.items.map((i) => i.session), t.seo.to) })
    : t.officiels.pageTitle

  return (
    <div className="mx-auto max-w-3xl px-4 py-8">
      <Link href={`/${locale}/examens/${track.slug}#officiels`} className="text-sm text-slate-500">← {examName} · {t.officiels.back}</Link>

      <div className="sticky top-[57px] z-20 -mx-4 mt-2 bg-brand-700 px-4 py-3 text-white shadow sm:rounded-xl">
        <p className="text-xs uppercase tracking-wide opacity-80">{examName}</p>
        <h1 className="text-2xl font-bold sm:text-3xl">🏛️ {heading}</h1>
      </div>
      <p className="mt-3 text-slate-600">{t.officiels.pageHint}</p>

      {toutes.length > 1 && (
        <nav className="mt-3 flex flex-wrap items-center gap-2 text-sm">
          {matiere && <Link href={base} className="rounded-full bg-white px-3 py-1 font-semibold text-brand-700 ring-1 ring-brand-100 hover:ring-brand-600">{t.seo.allSubjects}</Link>}
          {toutes.map((g) => {
            const current = slugMatiere(g.matiere) === matiere
            return (
              <Link key={g.matiere} href={`${base}/${slugMatiere(g.matiere)}`} aria-current={current ? 'page' : undefined}
                className={`rounded-full px-3 py-1 font-semibold ring-1 ${current ? 'bg-brand-700 text-white ring-brand-700' : 'bg-white text-brand-700 ring-brand-100 hover:ring-brand-600'}`}>
                {g.matiere}
              </Link>
            )
          })}
        </nav>
      )}

      {!hasPass && (
        <div className="mt-4 rounded-xl border border-amber-200 bg-amber-50 p-4 text-sm text-slate-800">
          <p>{t.track.onePassBanner}</p>
          <Link href={`/${locale}/abonnement?raison=correction_requires_pass&serie=${track.slug}`} className="btn-sun mt-3 inline-block px-4 py-2 text-sm">{t.sequences.lockedCta}</Link>
        </div>
      )}

      <div className="mt-6 space-y-4">
        {matieres.map((g) => (
          <section key={g.matiere} className="card p-4">
            <h2 className="font-bold">{g.matiere}</h2>
            <ul className="mt-3 space-y-2">
              {g.items.map((ep) => (
                <li key={ep.id} className="flex flex-wrap items-center justify-between gap-2 rounded-xl bg-slate-50 p-3">
                  <span className="min-w-0">
                    <span className="block font-medium">{fmt(t.officiels.session, { n: ep.session })}</span>
                    <span className="text-xs text-slate-500">{ep.examen} · {ep.corrige === 'officiel' ? t.officiels.corrigeOfficiel : ep.corrige === 'aucun' ? t.officiels.corrigeAucun : t.officiels.corrigeRedige}</span>
                  </span>
                  <span className="flex flex-wrap items-center gap-3 text-sm">
                    {hasPass ? (<>
                      <a href={`/api/sequences/${ep.id}/sujet`} target="_blank" rel="noopener" className="font-semibold text-brand-700">📄 {t.sequences.sujet}</a>
                      {ep.corrige !== 'aucun' && <SequenceCorrection id={ep.id} returnTo={here}
                        sent={myCopies.some((c) => c.sequenceId === ep.id)}
                        score={myCopies.find((c) => c.sequenceId === ep.id)?.selfScore20 ?? null} />}
                    </>) : (<>
                      {/* Le sujet officiel est gratuit ; seul le corrigé demande le Pass. */}
                      <a href={`/api/sequences/${ep.id}/sujet`} target="_blank" rel="noopener" className="font-semibold text-brand-700">📄 {t.officiels.sujetGratuit}</a>
                      {ep.corrige !== 'aucun' && <Link href={`/${locale}/abonnement?raison=correction_requires_pass&serie=${track.slug}`} className="text-xs font-semibold text-slate-500">🔒 {t.officiels.corrigeDansPass}</Link>}
                    </>)}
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
