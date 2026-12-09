// Administration : épreuves complètes (export Excel, import des relectures des
// enseignants et décisions sur chaque proposition de correction).
import { SUJETS } from '@/lib/sujets'
import { expectedAnswer } from '@/lib/sujets/labels'
import { renderRich } from '@/lib/rich-text'
import { formatDateTime } from '@/lib/format'
import type { SujetReview, SujetReviewAvis } from '@/lib/types'
import type { SujetDef, SujetItem } from '@/lib/sujets/types'
import { ReviewDecision, ReviewImportForm } from './AdminReviews'
import { ReviewKit, type KitCombo } from './AdminReviewKit'
import { SUBJECT_NAMES } from '@/lib/data/seed-data'

const nf = new Intl.NumberFormat('fr-FR')
const AVIS: Record<SujetReviewAvis, { label: string; className: string }> = {
  ok: { label: 'OK', className: 'bg-emerald-100 text-emerald-800' },
  a_corriger: { label: 'À corriger', className: 'bg-red-100 text-red-800' },
  a_discuter: { label: 'À discuter', className: 'bg-amber-100 text-amber-800' },
}

const EXAM_ORDER = ['BEPC', 'Probatoire', 'Baccalauréat']
const exams = [...new Set(SUJETS.map((s) => s.exam as string))].sort((a, b) => (EXAM_ORDER.indexOf(a) + 1 || 99) - (EXAM_ORDER.indexOf(b) + 1 || 99))
const combos: KitCombo[] = (() => {
  const m = new Map<string, KitCombo>()
  for (const s of SUJETS) {
    const k = `${s.exam}|${s.subject}`
    const c = m.get(k) ?? { exam: s.exam, subject: s.subject, subjectName: SUBJECT_NAMES[s.subject] ?? s.subject, sujets: 0, questions: 0 }
    c.sujets++
    c.questions += s.exercises.reduce((a, e) => a + e.items.length, 0)
    m.set(k, c)
  }
  return [...m.values()]
})()

const lookup = new Map<string, { sujet: SujetDef; item: SujetItem; exercise: string }>()
for (const s of SUJETS) for (const ex of s.exercises) for (const it of ex.items) lookup.set(`${s.slug}|${it.id}`, { sujet: s, item: it, exercise: ex.title })

function ReviewCard({ r }: { r: SujetReview }) {
  const ctx = lookup.get(`${r.sujetSlug}|${r.itemId}`)
  return (
    <li className="rounded-xl border border-slate-200 p-4">
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div className="min-w-0">
          <p className="text-sm font-semibold">{ctx?.sujet.title ?? r.sujetSlug} · question {r.itemId}</p>
          {ctx && <p className="text-xs text-slate-500">{ctx.exercise}</p>}
        </div>
        <span className={`rounded-full px-2 py-0.5 text-xs font-semibold ${AVIS[r.avis].className}`}>{AVIS[r.avis].label}</span>
      </div>
      {ctx ? (
        <div className="mt-2 space-y-1 rounded-lg bg-slate-50 p-3 text-sm">
          <div dangerouslySetInnerHTML={{ __html: renderRich(ctx.item.prompt) }} />
          <p className="text-slate-600"><span className="font-medium">Réponse attendue :</span>{' '}
            <span dangerouslySetInnerHTML={{ __html: renderRich(expectedAnswer(ctx.item)) }} /></p>
        </div>
      ) : (
        <p className="mt-2 text-sm text-amber-700">Cette question n’existe plus dans le catalogue (déjà modifiée ?).</p>
      )}
      <dl className="mt-3 space-y-2 text-sm">
        {r.comment && <div><dt className="font-medium text-slate-500">Commentaire</dt><dd dangerouslySetInnerHTML={{ __html: renderRich(r.comment) }} /></div>}
        {r.correction && <div><dt className="font-medium text-slate-500">Correction proposée</dt><dd className="rounded-lg border border-amber-200 bg-amber-50 p-2" dangerouslySetInnerHTML={{ __html: renderRich(r.correction) }} /></div>}
      </dl>
      <div className="mt-3 flex flex-wrap items-center justify-between gap-2">
        <p className="text-xs text-slate-500">Relu par {r.reviewer || 'un enseignant (non signé)'} · {r.sourceFile} · importé le {formatDateTime(r.importedAt, 'fr')}</p>
        <ReviewDecision id={r.id} status={r.status} />
      </div>
    </li>
  )
}

function ReviewList({ title, hint, reviews }: { title: string; hint: string; reviews: SujetReview[] }) {
  if (!reviews.length) return null
  return (
    <div>
      <h3 className="font-semibold">{title} <span className="font-normal text-slate-500">({nf.format(reviews.length)})</span></h3>
      <p className="text-xs text-slate-500">{hint}</p>
      <ul className="mt-2 space-y-3">{reviews.map((r) => <ReviewCard key={r.id} r={r} />)}</ul>
    </div>
  )
}

export function AdminReviewsSection({ reviews }: { reviews: SujetReview[] }) {
  const questions = SUJETS.reduce((a, s) => a + s.exercises.reduce((b, e) => b + e.items.length, 0), 0)
  // Ordre de lecture : par sujet puis par question
  const order = (a: SujetReview, b: SujetReview) => a.sujetSlug.localeCompare(b.sujetSlug) || a.itemId.localeCompare(b.itemId, 'fr', { numeric: true })
  const proposals = reviews.filter((r) => r.avis !== 'ok')
  const pending = proposals.filter((r) => r.status === 'pending').sort(order)
  const accepted = proposals.filter((r) => r.status === 'accepted').sort(order)
  const done = proposals.filter((r) => r.status === 'applied' || r.status === 'rejected').sort(order)
  const okCount = reviews.length - proposals.length
  const reviewedQuestions = new Set(reviews.map((r) => `${r.sujetSlug}|${r.itemId}`)).size

  return (
    <section className="card space-y-5" id="relectures">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-lg font-bold">Épreuves complètes</h2>
          <p className="text-sm text-slate-500">
            {nf.format(SUJETS.length)} sujets, {nf.format(questions)} questions.
            Fichier Excel à faire relire par les enseignants (réponses, barèmes, corrigés, colonnes d’avis à remplir).
          </p>
        </div>
        <a href="/api/admin/export-sujets" download className="btn border border-slate-300 bg-white text-sm">⬇ Tout exporter</a>
      </div>

      <div className="border-t border-slate-100 pt-4">
        <h3 className="font-semibold">Kit enseignants : test pilote</h3>
        <p className="mb-3 text-sm text-slate-500">
          Envoie à chaque enseignant uniquement sa matière : un fichier plus court est relu plus vite et mieux.
        </p>
        <ReviewKit combos={combos} exams={exams} />
      </div>

      <div className="border-t border-slate-100 pt-4">
        <h3 className="font-semibold">Relectures des enseignants</h3>
        <p className="mb-3 text-sm text-slate-500">
          Importe le fichier rempli par un enseignant. Réimporter le même fichier ne crée pas de doublon ;
          un avis modifié repasse « à examiner ».
        </p>
        <ReviewImportForm />
        <p className="mt-3 text-sm text-slate-600">
          {nf.format(reviewedQuestions)} questions relues sur {nf.format(questions)} · {nf.format(okCount)} avis « OK » ·{' '}
          <strong>{nf.format(pending.length)}</strong> à examiner · <strong>{nf.format(accepted.length)}</strong> validées à reporter ·{' '}
          {nf.format(done.filter((r) => r.status === 'applied').length)} reportées · {nf.format(done.filter((r) => r.status === 'rejected').length)} rejetées
        </p>
      </div>

      <ReviewList title="À examiner" hint="Valide la proposition si l’enseignant a raison, rejette-la sinon." reviews={pending} />
      <ReviewList title="Validées, à reporter dans les sujets"
        hint="Ces corrections seront reportées dans l’application (demande-le à ton développeur), puis marquées comme reportées."
        reviews={accepted} />
      {done.length > 0 && (
        <details>
          <summary className="cursor-pointer text-sm font-semibold text-slate-600">Historique : reportées et rejetées ({nf.format(done.length)})</summary>
          <ul className="mt-2 space-y-3">{done.map((r) => <ReviewCard key={r.id} r={r} />)}</ul>
        </details>
      )}
    </section>
  )
}
