import { redirect } from 'next/navigation'
import { getCurrentUser, lastSessionEndReason } from '@/lib/auth/session'
import { resolveLocale } from '@/lib/page'
import { PhoneEntryForm } from '@/components/PhoneEntryForm'
import { supportWhatsapp } from '@/lib/support'
import { getAdminUser } from '@/lib/admin'

export const metadata = { title: 'Connexion' }

/** N'accepte que des chemins internes (évite les redirections ouvertes). */
const safeNext = (next: string | undefined, fallback: string) => (next && next.startsWith('/') && !next.startsWith('//') ? next : fallback)

export default async function Page({ params, searchParams }: { params: Promise<{ locale: string }>; searchParams: Promise<{ next?: string; changer?: string }> }) {
  const { locale, t } = await resolveLocale(params)
  const sp = await searchParams
  const next = safeNext(sp.next, `/${locale}/tableau-de-bord`)
  const current = await getCurrentUser()
  // Déjà connecté : on montre quand même le formulaire pour pouvoir changer de compte,
  // sauf si le lien mène à l'admin et que le compte actuel est déjà administrateur.
  const switching = !!current && !(/\/admin(\/|$|\?)/.test(next) && (await getAdminUser()))
  if (current && !switching) redirect(next)
  const endReason = await lastSessionEndReason()
  return (
    <div className="mx-auto max-w-md px-4 py-10">
      <h1 className="text-2xl font-bold">{t.auth.loginTitle}</h1>
      <p className="mb-5 mt-1 text-slate-600">{t.auth.loginSubtitle}</p>
      {switching && <p className="mb-4 rounded-lg bg-amber-50 p-3 text-sm text-amber-900" role="status">{t.auth.switchAccount}</p>}
      {(endReason === 'replaced' || endReason === 'device_removed') && (
        <p className="mb-4 rounded-lg bg-amber-50 p-3 text-sm text-amber-900" role="status">
          {endReason === 'replaced' ? t.auth.sessionReplaced : t.auth.deviceRemoved}
        </p>
      )}
      <PhoneEntryForm next={next} whatsapp={supportWhatsapp()} />
    </div>
  )
}
