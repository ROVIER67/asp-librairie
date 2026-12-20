// Numéros mobiles camerounais : 9 chiffres commençant par 6, indicatif +237.
import type { Operator } from './types'

/** Normalise vers le format E.164 « +2376XXXXXXXX », ou renvoie null si invalide. */
export function normalizeCameroonPhone(input: string): string | null {
  let digits = input.replace(/[^\d]/g, '')
  if (digits.startsWith('00237')) digits = digits.slice(5)
  else if (digits.startsWith('237') && digits.length === 12) digits = digits.slice(3)
  if (!/^6\d{8}$/.test(digits)) return null
  return `+237${digits}`
}

/**
 * Devine l'opérateur à partir du préfixe : simple SUGGESTION, car les plages évoluent
 * et la portabilité existe. L'élève confirme toujours son choix à l'écran.
 */
export function guessOperator(e164: string): Operator | null {
  const n = e164.replace('+237', '')
  const p2 = n.slice(0, 2)
  const p3 = Number(n.slice(0, 3))
  if (p2 === '67' || (p3 >= 650 && p3 <= 654) || (p3 >= 680 && p3 <= 684)) return 'mtn'
  if (p2 === '69' || (p3 >= 655 && p3 <= 659) || p3 === 640) return 'orange'
  return null
}

/** Pseudo-e-mail interne pour Supabase Auth (identifiant = téléphone). */
export function phoneToAuthEmail(e164: string): string {
  return `${e164.replace('+', '')}@phone.reussirtonexamenmax.app`
}

export function formatPhone(e164: string): string {
  const n = e164.replace('+237', '')
  return `+237 ${n.slice(0, 1)} ${n.slice(1, 3)} ${n.slice(3, 5)} ${n.slice(5, 7)} ${n.slice(7, 9)}`
}
