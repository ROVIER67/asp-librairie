import { redirect } from 'next/navigation'
import { getCurrentUser } from '@/lib/auth/session'
import { resolveLocale } from '@/lib/page'
import { PhoneEntryForm } from '@/components/PhoneEntryForm'
import { supportWhatsapp } from '@/lib/support'

export const metadata = { title: 'Inscription' }

/** N'accepte que des chemins internes (évite les redirections ouvertes). */
const safeNext = (next: string | undefined, fallback: string) => (next && next.startsWith('/') && !next.startsWith('//') ? next : fallback)

export default async function Page({ params, searchParams }: { params: Promise<{ locale: string }>; searchParams: Promise<{ next?: string }> }) {
  const { locale, t } = await resolveLocale(params)
  const next = safeNext((await searchParams).next, `/${locale}/examens`)
  if (await getCurrentUser()) redirect(next)
  return (
    <div className="mx-auto max-w-md px-4 py-10">
      <h1 className="text-2xl font-bold">{t.auth.signupTitle}</h1>
      <p className="mb-5 mt-1 text-slate-600">{t.auth.signupSubtitle}</p>
      <PhoneEntryForm next={next} whatsapp={supportWhatsapp()} />
    </div>
  )
}
