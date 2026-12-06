// Accès à l'espace administrateur : profil au rôle « admin »
// (ou numéro listé dans ADMIN_PHONES, utile en mode démo).
import 'server-only'
import { cache } from 'react'
import { getCurrentUser, type SessionUser } from './auth/session'
import { getRepo } from './data/repo'

export const getAdminUser = cache(async (): Promise<SessionUser | null> => {
  const user = await getCurrentUser()
  if (!user) return null
  const profile = await (await getRepo()).getProfile(user.id)
  if (profile?.role === 'admin') return user
  const listed = (process.env.ADMIN_PHONES ?? '').split(',').map((s) => s.trim()).filter(Boolean)
  const phone = profile?.phone ?? user.phone
  return phone && listed.includes(phone) ? user : null
})

// ---------------------------------------------------------------------
// Deuxième verrou : mot de passe d'administration (variable ADMIN_PASSWORD,
// saisie dans Railway, jamais dans le code). Une fois saisi, l'accès reste
// ouvert 30 minutes sur cet appareil, puis il est redemandé.
// Changer ADMIN_PASSWORD ferme immédiatement tous les accès ouverts.
// ---------------------------------------------------------------------
import { createHash, createHmac, timingSafeEqual } from 'node:crypto'
import { cookies } from 'next/headers'

export const ADMIN_COOKIE = 'rtem_admin'
export const ADMIN_UNLOCK_SECONDS = 30 * 60

export const adminPasswordConfigured = () => (process.env.ADMIN_PASSWORD ?? '').length >= 8

function sign(userId: string, exp: number): string {
  const key = `${process.env.SESSION_SECRET ?? 'dev-secret-a-changer'}:${process.env.ADMIN_PASSWORD ?? ''}`
  return createHmac('sha256', key).update(`${userId}.${exp}`).digest('hex')
}

const sameText = (a: string, b: string) => {
  const ha = createHash('sha256').update(a).digest(), hb = createHash('sha256').update(b).digest()
  return timingSafeEqual(ha, hb)
}

export function checkAdminPassword(input: string): boolean {
  return adminPasswordConfigured() && sameText(input, process.env.ADMIN_PASSWORD!)
}

export function adminUnlockToken(userId: string): string {
  const exp = Math.floor(Date.now() / 1000) + ADMIN_UNLOCK_SECONDS
  return `${exp}.${sign(userId, exp)}`
}

export async function isAdminUnlocked(userId: string): Promise<boolean> {
  if (!adminPasswordConfigured()) return false
  const raw = (await cookies()).get(ADMIN_COOKIE)?.value ?? ''
  const [expStr, sig] = raw.split('.')
  const exp = Number(expStr)
  if (!sig || !Number.isFinite(exp) || exp * 1000 < Date.now()) return false
  return sameText(sig, sign(userId, exp))
}

// Anti-essais en série : 5 erreurs → blocage 15 minutes (par compte)
const failures = new Map<string, { count: number; until: number }>()
export function adminLockedOut(userId: string): boolean {
  const f = failures.get(userId)
  return !!f && f.count >= 5 && f.until > Date.now()
}
export function recordAdminFailure(userId: string) {
  const f = failures.get(userId)
  const fresh = !f || f.until < Date.now()
  failures.set(userId, { count: fresh ? 1 : f!.count + 1, until: Date.now() + 15 * 60_000 })
}
export const clearAdminFailures = (userId: string) => failures.delete(userId)
