// Enregistre le numéro tapé sur la page d'inscription, même si l'élève ne
// valide pas (mention visible sous la case). Sert seulement à le relancer à
// la main sur WhatsApp depuis l'admin. Réponse toujours 204 : rien ne fuit.
import { handler, readJson } from '@/lib/api'
import { getRepo } from '@/lib/data/repo'
import { normalizeCameroonPhone } from '@/lib/phone'

export const POST = handler(async (req: Request) => {
  const body = await readJson<{ phone?: string; fullName?: string }>(req)
  const phone = normalizeCameroonPhone(String(body.phone ?? ''))
  if (phone) {
    const name = String(body.fullName ?? '').trim().slice(0, 80)
    await (await getRepo()).recordSignupLead(phone, name.length >= 2 ? name : null)
  }
  return new Response(null, { status: 204 })
})
