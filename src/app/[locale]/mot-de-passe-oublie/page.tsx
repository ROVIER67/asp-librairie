import { resolveLocale } from '@/lib/page'
import { ResetPasswordForm } from '@/components/ResetPasswordForm'

export const metadata = { title: 'Mot de passe oublié' }
export const dynamic = 'force-dynamic'

/** Numéro WhatsApp du support (variable SUPPORT_WHATSAPP, ex. 2376XXXXXXXX), ou null s'il n'est pas configuré. */
function supportWhatsapp(): string | null {
  const digits = (process.env.SUPPORT_WHATSAPP ?? '').replace(/[^\d]/g, '')
  return digits.length >= 9 ? digits : null
}

export default async function Page({ params }: { params: Promise<{ locale: string }> }) {
  const { t } = await resolveLocale(params)
  const wa = supportWhatsapp()
  return (
    <div className="mx-auto max-w-md space-y-5 px-4 py-10">
      <div>
        <h1 className="text-2xl font-bold">{t.auth.resetTitle}</h1>
        <p className="mt-1 text-sm text-slate-600">{t.auth.resetIntro}</p>
      </div>
      <div className="card space-y-3">
        {wa ? (
          <>
            <p className="text-sm">{t.auth.resetStep1}</p>
            <a className="btn w-full bg-emerald-600 text-white hover:bg-emerald-700" target="_blank" rel="noreferrer"
              href={`https://wa.me/${wa}?text=${encodeURIComponent(t.auth.resetWhatsappText)}`}>
              💬 {t.auth.resetStep1Button}
            </a>
          </>
        ) : (
          <p className="text-sm">{t.auth.resetStep1NoSupport}</p>
        )}
      </div>
      <ResetPasswordForm />
    </div>
  )
}
