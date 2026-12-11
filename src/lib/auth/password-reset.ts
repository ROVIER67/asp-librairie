// =====================================================================
// Mot de passe oublié, sans SMS payant :
//  1. l'élève écrit au support sur WhatsApp DEPUIS SON NUMÉRO (preuve qu'il le possède) ;
//  2. l'administrateur génère un code à 6 chiffres (valable 24 h) et le lui renvoie ;
//  3. l'élève saisit le code et choisit un nouveau mot de passe.
// Seule l'empreinte HMAC du code est stockée ; 5 essais maximum par code.
// =====================================================================
import 'server-only'
import { createHmac, randomInt, timingSafeEqual } from 'node:crypto'
import { getRepo } from '../data/repo'
import { setPassword } from './session'

export const RESET_CODE_HOURS = 24
export const RESET_MAX_ATTEMPTS = 5

const secret = () => process.env.SESSION_SECRET ?? 'dev-secret-a-changer'
export const hashResetCode = (userId: string, code: string) =>
  createHmac('sha256', secret()).update(`reset:${userId}:${code}`).digest('hex')

export const newResetCode = () => String(randomInt(0, 1_000_000)).padStart(6, '0')

/** Génère un nouveau code pour ce compte (les anciens sont annulés). Réservé à l'administrateur. */
export async function issueResetCode(userId: string): Promise<{ code: string; expiresAt: string }> {
  const code = newResetCode()
  const expiresAt = new Date(Date.now() + RESET_CODE_HOURS * 3_600_000).toISOString()
  await (await getRepo()).createPasswordReset(userId, hashResetCode(userId, code), expiresAt)
  return { code, expiresAt }
}

export type ResetResult = { ok: true } | { ok: false; error: 'invalid_code' | 'too_many_attempts' | 'server_error' }

/** Vérifie (et consomme) le code donné par le support. Sert aussi à ouvrir un compte payant sur un nouveau téléphone. */
export async function consumeCode(phone: string, code: string): Promise<{ ok: true; userId: string } | { ok: false; error: 'invalid_code' | 'too_many_attempts' }> {
  const repo = await getRepo()
  const userId = await repo.findUserIdByPhone(phone)
  const reset = userId ? await repo.getActivePasswordReset(userId) : null
  if (!userId || !reset) return { ok: false, error: 'invalid_code' }
  if (reset.attempts >= RESET_MAX_ATTEMPTS) return { ok: false, error: 'too_many_attempts' }
  const expected = Buffer.from(reset.codeHash, 'hex')
  const given = Buffer.from(hashResetCode(userId, code.replace(/\s/g, '')), 'hex')
  if (expected.length !== given.length || !timingSafeEqual(expected, given)) {
    await repo.recordPasswordResetAttempt(reset.id)
    return { ok: false, error: reset.attempts + 1 >= RESET_MAX_ATTEMPTS ? 'too_many_attempts' : 'invalid_code' }
  }
  await repo.consumePasswordReset(reset.id)
  return { ok: true, userId }
}

export async function resetPasswordWithCode(phone: string, code: string, password: string): Promise<ResetResult> {
  const repo = await getRepo()
  const userId = await repo.findUserIdByPhone(phone)
  const reset = userId ? await repo.getActivePasswordReset(userId) : null
  if (!userId || !reset) return { ok: false, error: 'invalid_code' }
  if (reset.attempts >= RESET_MAX_ATTEMPTS) return { ok: false, error: 'too_many_attempts' }

  const expected = Buffer.from(reset.codeHash, 'hex')
  const given = Buffer.from(hashResetCode(userId, code.replace(/\s/g, '')), 'hex')
  if (expected.length !== given.length || !timingSafeEqual(expected, given)) {
    await repo.recordPasswordResetAttempt(reset.id)
    return { ok: false, error: reset.attempts + 1 >= RESET_MAX_ATTEMPTS ? 'too_many_attempts' : 'invalid_code' }
  }
  await repo.consumePasswordReset(reset.id)
  return (await setPassword(userId, password)) ? { ok: true } : { ok: false, error: 'server_error' }
}
