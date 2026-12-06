import { redirect } from 'next/navigation'
import { getCurrentUser } from '@/lib/auth/session'
import { resolveLocale } from '@/lib/page'
import { AuthForm } from '@/components/AuthForm'

export const metadata = { title: 'Connexion' }

/** N'accepte que des chemins internes (évite les redirections ouvertes). */
const safeNext = (next: string | undefined, fallback: string) => (next && next.startsWith('/') && !next.startsWith('//') ? next : fallback)

export default async function Page({ params, searchParams }: { params: Promise<{ locale: string }>; searchParams: Promise<{ next?: string }> }) {
  const { locale, t } = await resolveLocale(params)
  const next = safeNext((await searchParams).next, `/${locale}/tableau-de-bord`)
  if (await getCurrentUser()) redirect(next)
  return (
    <div className="mx-auto max-w-md px-4 py-10">
      <h1 className="text-2xl font-bold">{t.auth.loginTitle}</h1>
      <div className="mb-5" />
      <AuthForm kind="login" next={next} />
    </div>
  )
}
