// Informations de l'éditeur reprises dans les pages légales.
// Les mentions administratives (adresse, RCCM, NIU) viennent de variables
// d'environnement : elles ne s'affichent que si elles sont renseignées.
import 'server-only'

export const LEGAL_UPDATED = '6 décembre 2026'

export interface LegalInfo {
  publisher: string
  product: string
  site: string
  address: string | null
  rccm: string | null
  niu: string | null
  whatsappDigits: string | null
  whatsappLabel: string | null
}

/** « 237673352820 » → « +237 673 35 28 20 » */
export function formatWhatsapp(digits: string): string {
  const m = /^237(\d)(\d{2})(\d{2})(\d{2})(\d{2})$/.exec(digits)
  return m ? `+237 ${m[1]}${m[2]} ${m[3]} ${m[4]} ${m[5]}` : `+${digits}`
}

export function getLegalInfo(): LegalInfo {
  const clean = (v: string | undefined) => (v && v.trim() ? v.trim() : null)
  const digits = (process.env.SUPPORT_WHATSAPP ?? '').replace(/\D/g, '') || null
  return {
    publisher: 'African Scientific Publisher',
    product: 'ReussirTonExamenMax',
    site: (process.env.APP_URL ?? 'https://examens.asp-editions-africa.com').replace(/\/$/, ''),
    address: clean(process.env.LEGAL_ADDRESS),
    rccm: clean(process.env.LEGAL_RCCM),
    niu: clean(process.env.LEGAL_NIU),
    whatsappDigits: digits,
    whatsappLabel: digits ? formatWhatsapp(digits) : null,
  }
}
