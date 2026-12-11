/** Numéro WhatsApp du support (variable SUPPORT_WHATSAPP, ex. 2376XXXXXXXX), ou null s'il n'est pas configuré. */
export function supportWhatsapp(): string | null {
  const digits = (process.env.SUPPORT_WHATSAPP ?? '').replace(/[^\d]/g, '')
  return digits.length >= 9 ? digits : null
}
