// Espace administrateur : visites, inscriptions et paiements.
// Réservé aux comptes au rôle « admin » ; tout autre visiteur voit une page 404.
import { redirect } from 'next/navigation'
import Link from 'next/link'
import { adminPasswordConfigured, getAdminUser, isAdminUnlocked } from '@/lib/admin'
import { AdminLockButton, AdminUnlockForm } from '@/components/AdminLock'
import { getRepo } from '@/lib/data/repo'
import { formatDateTime, formatXaf } from '@/lib/format'
import type { AdminPeriodStats } from '@/lib/types'
import { AdminReviewsSection } from '@/components/AdminReviewsSection'
import { ResetCodeButton } from '@/components/AdminResetCode'
import { CancelGiftButton, GiftPassButton, type GiftPlan } from '@/components/AdminGiftPass'

export const dynamic = 'force-dynamic'
export const metadata = { title: 'Administration', robots: { index: false, follow: false } }

const xaf = (n: number) => formatXaf(n, 'fr')
const dt = (iso: string | null) => (iso ? formatDateTime(iso, 'fr') : '—')
const nf = new Intl.NumberFormat('fr-FR')

const PERIODS: { key: 'today' | 'd7' | 'd30' | 'total'; label: string }[] = [
  { key: 'today', label: "Aujourd'hui" },
  { key: 'd7', label: '7 derniers jours' },
  { key: 'd30', label: '30 derniers jours' },
  { key: 'total', label: 'Depuis le début' },
]

const STATUS: Record<string, { label: string; cls: string }> = {
  success: { label: 'Payé', cls: 'bg-emerald-100 text-emerald-800' },
  pending: { label: 'En attente', cls: 'bg-amber-100 text-amber-800' },
  failed: { label: 'Échoué', cls: 'bg-red-100 text-red-700' },
  expired: { label: 'Abandonné', cls: 'bg-slate-100 text-slate-600' },
  refunded: { label: 'Remboursé', cls: 'bg-slate-100 text-slate-600' },
}

function Phone({ phone, name }: { phone: string | null; name?: string | null }) {
  if (!phone) return <span>—</span>
  const digits = phone.replace(/\D/g, '')
  const hello = `Bonjour${name ? ` ${name}` : ''}, c'est l'équipe de Réussis ton examen Max. `
  return (
    <span className="flex flex-wrap items-center gap-2 whitespace-nowrap">
      <a href={`tel:${phone}`} className="font-medium text-brand-700">{phone}</a>
      <a href={`https://wa.me/${digits}?text=${encodeURIComponent(hello)}`} target="_blank" rel="noreferrer"
        className="rounded-full bg-emerald-600 px-2.5 py-0.5 text-xs font-semibold text-white" title="Ouvrir la discussion WhatsApp (rien n'est envoyé automatiquement)">💬 WhatsApp</a>
    </span>
  )
}

function PeriodCard({ label, s }: { label: string; s: AdminPeriodStats }) {
  const rate = s.visitors ? Math.round((s.signups / s.visitors) * 100) : null
  return (
    <div className="card">
      <h2 className="text-sm font-semibold text-slate-500">{label}</h2>
      <dl className="mt-3 grid grid-cols-2 gap-x-3 gap-y-2 text-sm">
        <dt className="text-slate-600">Visiteurs</dt><dd className="text-right font-bold">{nf.format(s.visitors)}</dd>
        <dt className="text-slate-600">Pages vues</dt><dd className="text-right">{nf.format(s.views)}</dd>
        <dt className="text-slate-600">Inscriptions</dt><dd className="text-right font-bold">{nf.format(s.signups)}{rate !== null && <span className="ml-1 text-xs font-normal text-slate-500">({rate} %)</span>}</dd>
        <dt className="text-slate-600">Paiements</dt><dd className="text-right font-bold">{nf.format(s.paidCount)}</dd>
        <dt className="text-slate-600">Recettes</dt><dd className="text-right font-extrabold text-brand-700">{xaf(s.revenue)}</dd>
      </dl>
    </div>
  )
}

export default async function AdminPage({ params, searchParams }: {
  params: Promise<{ locale: string }>
  searchParams: Promise<{ q?: string; payants?: string }>
}) {
  const { locale } = await params
  const admin = await getAdminUser()
  // Pas connecté avec le compte admin : on envoie vers la connexion (et non plus une page 404)
  if (!admin) redirect(`/${locale}/connexion?next=${encodeURIComponent(`/${locale}/admin`)}`)
  if (!(await isAdminUnlocked(admin.id))) {
    return <div className="px-4 py-16"><AdminUnlockForm configured={adminPasswordConfigured()} /></div>
  }
  const { q = '', payants } = await searchParams
  const paidOnly = payants === '1'

  const repo = await getRepo()
  const [overview, users, payments, reviews, gifted, plans, leads] = await Promise.all([
    repo.getAdminOverview(),
    repo.listAdminUsers({ search: q.trim(), paidOnly, limit: 500 }),
    repo.listAdminPayments(100),
    repo.listSujetReviews(),
    repo.listGiftedPasses(200),
    repo.listPlans(),
    repo.listSignupLeads(200),
  ])
  const giftPlans: GiftPlan[] = plans.sort((a, b) => a.position - b.position).map((p) => ({
    id: p.id, name: p.nameFr, duration: p.fixedEndDate ? `jusqu’au ${new Date(`${p.fixedEndDate}T12:00:00Z`).toLocaleDateString('fr-FR', { day: 'numeric', month: 'long', year: 'numeric' })}` : `${p.durationDays} jours`,
  }))
  const nowMs = Date.now()
  const giftedActive = gifted.filter((g) => g.status === 'active' && new Date(g.endsAt).getTime() > nowMs)
  const totalSold = overview.plans.reduce((a, p) => a + p.count, 0)
  const totalRevenue = overview.plans.reduce((a, p) => a + p.revenue, 0)

  return (
    <div className="mx-auto max-w-6xl space-y-8 px-4 py-8">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold sm:text-3xl">Administration</h1>
          <p className="text-sm text-slate-500">Heures du Cameroun · vos propres visites ne sont pas comptées</p>
        </div>
        <div className="flex gap-2">
          <Link href={`/${locale}/admin`} className="btn-ghost text-sm">↻ Actualiser</Link>
          <AdminLockButton />
        </div>
      </div>

      {/* Chiffres clés */}
      <section className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {PERIODS.map((p) => <PeriodCard key={p.key} label={p.label} s={overview.periods[p.key]} />)}
      </section>

      {/* Épreuves complètes : export Excel et relectures des enseignants */}
      <AdminReviewsSection reviews={reviews} />

      {/* Ventes par pass */}
      <section className="card">
        <h2 className="text-lg font-bold">Ventes par pass</h2>
        <div className="mt-3 overflow-x-auto">
          <table className="w-full [&_td]:pr-4 [&_th]:pr-4 text-sm">
            <thead className="text-left text-slate-500">
              <tr><th className="py-2">Pass</th><th className="py-2 text-right">Prix</th><th className="py-2 text-right">Vendus</th><th className="py-2 text-right">Recettes</th></tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {overview.plans.map((p) => (
                <tr key={p.code}>
                  <td className="py-2 font-medium">{p.name}</td>
                  <td className="py-2 text-right">{xaf(p.price)}</td>
                  <td className="py-2 text-right font-bold">{nf.format(p.count)}</td>
                  <td className="py-2 text-right">{xaf(p.revenue)}</td>
                </tr>
              ))}
            </tbody>
            <tfoot className="border-t-2 border-slate-200 font-bold">
              <tr><td className="py-2">Total</td><td /><td className="py-2 text-right">{nf.format(totalSold)}</td><td className="py-2 text-right text-brand-700">{xaf(totalRevenue)}</td></tr>
            </tfoot>
          </table>
        </div>
        <p className="mt-3 flex flex-wrap gap-x-6 gap-y-1 text-sm text-slate-600">
          <span>✅ Élèves avec un pass actif : <b>{nf.format(overview.activePasses)}</b>{giftedActive.length > 0 && <> (dont {nf.format(new Set(giftedActive.map((g) => g.userId)).size)} avec un pass offert)</>}</span>
          <span>⏳ Paiements en attente : <b>{nf.format(overview.pending)}</b></span>
          <span>❌ Échoués ou abandonnés : <b>{nf.format(overview.failed)}</b></span>
        </p>
      </section>

      {/* Inscrits */}
      <section className="card">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 className="text-lg font-bold">Inscrits <span className="text-sm font-normal text-slate-500">({nf.format(users.length)}{users.length === 500 ? '+' : ''})</span></h2>
          <form className="flex flex-wrap items-center gap-2" action={`/${locale}/admin`}>
            <input name="q" defaultValue={q} placeholder="Nom ou téléphone" className="input w-48 py-1.5 text-sm" />
            <label className="flex items-center gap-1 text-sm"><input type="checkbox" name="payants" value="1" defaultChecked={paidOnly} /> Payants seulement</label>
            <button className="btn-primary px-3 py-1.5 text-sm">Filtrer</button>
          </form>
        </div>
        <div className="mt-3 overflow-x-auto">
          <table className="w-full [&_td]:pr-4 [&_th]:pr-4 min-w-[880px] text-sm">
            <thead className="text-left text-slate-500">
              <tr>
                <th className="py-2">Nom</th><th className="py-2">Téléphone / WhatsApp</th><th className="py-2">Inscrit le</th>
                <th className="py-2">Pass achetés</th><th className="py-2 text-right">Total payé</th><th className="py-2">Pass actif jusqu’au</th><th className="py-2">Dernière visite</th><th className="py-2">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {users.map((u) => (
                <tr key={u.id} className={u.paymentsCount ? 'bg-emerald-50/40' : ''}>
                  <td className="py-2 font-medium">{u.fullName ?? '—'}</td>
                  <td className="py-2"><Phone phone={u.phone} name={u.fullName} /></td>
                  <td className="py-2 whitespace-nowrap">{dt(u.createdAt)}</td>
                  <td className="py-2">{u.plans ?? <span className="text-slate-400">Aucun (gratuit)</span>}</td>
                  <td className="py-2 text-right font-bold">{u.paidTotal ? xaf(u.paidTotal) : '—'}</td>
                  <td className="py-2 whitespace-nowrap">{dt(u.passEndsAt)}</td>
                  <td className="py-2 whitespace-nowrap text-slate-500">{dt(u.lastSeenAt)}</td>
                  <td className="py-2"><div className="flex flex-col items-start gap-1">
                    <ResetCodeButton userId={u.id} name={u.fullName} phone={u.phone} />
                    <GiftPassButton userId={u.id} name={u.fullName} phone={u.phone} plans={giftPlans} />
                  </div></td>
                </tr>
              ))}
              {users.length === 0 && <tr><td colSpan={8} className="py-6 text-center text-slate-500">Aucun inscrit pour ce filtre.</td></tr>}
            </tbody>
          </table>
        </div>
      </section>

      {/* Numéros tapés sans inscription terminée */}
      <section className="card" id="a-relancer">
        <h2 className="text-lg font-bold">À relancer <span className="text-sm font-normal text-slate-500">({nf.format(leads.length)})</span></h2>
        <p className="text-sm text-slate-500">
          Élèves qui ont tapé leur numéro sur la page d’inscription sans terminer. Ils disparaissent de cette liste dès qu’ils créent leur compte.
          Ceux qui ont commencé un paiement sans le finir sont dans « Derniers paiements » (statut Abandonné ou Échoué).
        </p>
        {leads.length > 0 && (
          <div className="mt-3 overflow-x-auto">
            <table className="w-full [&_td]:pr-4 [&_th]:pr-4 min-w-[560px] text-sm">
              <thead className="text-left text-slate-500">
                <tr><th className="py-2">Nom tapé</th><th className="py-2">Téléphone / WhatsApp</th><th className="py-2">Première fois</th><th className="py-2">Dernière fois</th></tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {leads.map((l) => (
                  <tr key={l.phone}>
                    <td className="py-2">{l.fullName ?? '—'}</td>
                    <td className="py-2"><Phone phone={l.phone} name={l.fullName} /></td>
                    <td className="py-2 whitespace-nowrap">{dt(l.createdAt)}</td>
                    <td className="py-2 whitespace-nowrap text-slate-500">{dt(l.updatedAt)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      {/* Pass offerts */}
      <section className="card" id="pass-offerts">
        <h2 className="text-lg font-bold">Pass offerts <span className="text-sm font-normal text-slate-500">({nf.format(giftedActive.length)} actif{giftedActive.length > 1 ? 's' : ''} · {nf.format(gifted.length)} au total)</span></h2>
        <p className="text-sm text-slate-500">
          Pour le test pilote : offre un pass depuis la liste des inscrits (🎁 Offrir un pass). Ces pass sont gratuits et ne comptent pas dans les ventes.
        </p>
        {gifted.length > 0 && (
          <div className="mt-3 overflow-x-auto">
            <table className="w-full [&_td]:pr-4 [&_th]:pr-4 min-w-[760px] text-sm">
              <thead className="text-left text-slate-500">
                <tr><th className="py-2">Offert le</th><th className="py-2">Élève</th><th className="py-2">Téléphone</th><th className="py-2">Pass</th><th className="py-2">Jusqu’au</th><th className="py-2">Note</th><th className="py-2">Statut</th></tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {gifted.map((g) => {
                  const expired = new Date(g.endsAt).getTime() <= nowMs
                  return (
                    <tr key={g.id}>
                      <td className="py-2 whitespace-nowrap">{dt(g.createdAt)}</td>
                      <td className="py-2">{g.fullName ?? '—'}</td>
                      <td className="py-2"><Phone phone={g.phone} name={g.fullName} /></td>
                      <td className="py-2">{g.planName}</td>
                      <td className="py-2 whitespace-nowrap">{dt(g.endsAt)}</td>
                      <td className="py-2 text-slate-600">{g.note ?? '—'}</td>
                      <td className="py-2">
                        {g.status === 'cancelled' ? <span className="chip bg-slate-100 text-slate-600">Annulé</span>
                          : expired ? <span className="chip bg-slate-100 text-slate-600">Terminé</span>
                          : <span className="flex flex-wrap items-center gap-2"><span className="chip bg-emerald-100 text-emerald-800">Actif</span><CancelGiftButton passId={g.id} name={g.fullName} /></span>}
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
        )}
      </section>

      {/* Paiements */}
      <section className="card">
        <h2 className="text-lg font-bold">Derniers paiements</h2>
        <div className="mt-3 overflow-x-auto">
          <table className="w-full [&_td]:pr-4 [&_th]:pr-4 min-w-[760px] text-sm">
            <thead className="text-left text-slate-500">
              <tr><th className="py-2">Date</th><th className="py-2">Élève</th><th className="py-2">Téléphone</th><th className="py-2">Pass</th><th className="py-2 text-right">Montant</th><th className="py-2">Statut</th></tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {payments.map((p) => {
                const s = STATUS[p.status] ?? { label: p.status, cls: 'bg-slate-100 text-slate-600' }
                return (
                  <tr key={p.id}>
                    <td className="py-2 whitespace-nowrap">{dt(p.confirmedAt ?? p.createdAt)}</td>
                    <td className="py-2">{p.fullName ?? '—'}</td>
                    <td className="py-2"><Phone phone={p.phone ?? p.payerPhone} name={p.fullName} /></td>
                    <td className="py-2">{p.planName}</td>
                    <td className="py-2 text-right font-bold">{xaf(p.amountXaf)}</td>
                    <td className="py-2"><span className={`chip ${s.cls}`}>{s.label}</span></td>
                  </tr>
                )
              })}
              {payments.length === 0 && <tr><td colSpan={6} className="py-6 text-center text-slate-500">Aucun paiement pour l’instant.</td></tr>}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  )
}
