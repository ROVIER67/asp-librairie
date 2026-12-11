// =====================================================================
// Session utilisateur. Identifiant = numéro de téléphone + mot de passe.
// • supabase : Supabase Auth (pseudo-e-mail dérivé du téléphone), cookies via @supabase/ssr
// • memory   : comptes en mémoire + cookie signé (démo uniquement)
// =====================================================================
import 'server-only'
import { cache } from 'react'
import { cookies, headers } from 'next/headers'
import { createHmac, randomUUID, scryptSync, randomBytes, timingSafeEqual } from 'node:crypto'
import { createServerClient } from '@supabase/ssr'
import { dataBackend, getRepo } from '../data/repo'
import { decideDevice, deviceLabel } from './devices'
import { memoryStore } from '../data/memory-repo'
import { supabaseAdmin } from '../data/supabase-repo'
import { phoneToAuthEmail } from '../phone'

export interface SessionUser {
  id: string
  phone: string | null
  fullName: string | null
}

export type AuthResult =
  | { ok: true; user: SessionUser }
  | { ok: false; error: 'phone_taken' | 'invalid_credentials' | 'server_error' }
  | { ok: false; error: 'device_limit'; canReplace: boolean; nextReplaceAt: string | null }

type DeviceRefusal = Extract<AuthResult, { error: 'device_limit' }>

// ---------------------------------------------------------------------
// Supabase
// ---------------------------------------------------------------------
export async function supabaseServer() {
  const store = await cookies()
  return createServerClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!, {
    cookies: {
      getAll: () => store.getAll(),
      setAll: (list) => {
        try {
          list.forEach(({ name, value, options }) => store.set(name, value, options))
        } catch {
          // Appelé depuis un Server Component : le proxy se charge du rafraîchissement.
        }
      },
    },
  })
}

// ---------------------------------------------------------------------
// Démo (mémoire)
// ---------------------------------------------------------------------
const DEMO_COOKIE = 'rtem_session'
const secret = () => process.env.SESSION_SECRET ?? 'dev-secret-a-changer'
const sign = (v: string) => createHmac('sha256', secret()).update(v).digest('base64url')

function hashPassword(pw: string): string {
  const salt = randomBytes(16).toString('hex')
  return `${salt}:${scryptSync(pw, salt, 32).toString('hex')}`
}
function checkPassword(pw: string, stored: string): boolean {
  const [salt, hash] = stored.split(':')
  const candidate = scryptSync(pw, salt, 32)
  return timingSafeEqual(candidate, Buffer.from(hash, 'hex'))
}

export async function setDemoCookie(userId: string) {
  const store = await cookies()
  store.set(DEMO_COOKIE, `${userId}.${sign(userId)}`, {
    httpOnly: true, sameSite: 'lax', secure: process.env.NODE_ENV === 'production', path: '/', maxAge: 60 * 60 * 24 * 30,
  })
}

// ---------------------------------------------------------------------
// Anti-partage : appareil enregistré + une seule session active
// ---------------------------------------------------------------------
const DEVICE_COOKIE = 'rtem_device' // identifiant aléatoire de l'appareil (2 ans)
const SESSION_COOKIE = 'rtem_sid'   // session en cours (fermée si le compte s'ouvre ailleurs)
const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i
const cookieOptions = (maxAge: number) => ({ httpOnly: true, sameSite: 'lax' as const, secure: process.env.NODE_ENV === 'production', path: '/', maxAge })

/** Vérifie l'appareil puis ouvre LA session du compte (les autres sont fermées). */
export async function openSession(userId: string, replaceDevice: boolean): Promise<DeviceRefusal | null> {
  const store = await cookies()
  let deviceId = store.get(DEVICE_COOKIE)?.value
  if (!deviceId || !UUID_RE.test(deviceId)) {
    deviceId = randomUUID()
    store.set(DEVICE_COOKIE, deviceId, cookieOptions(60 * 60 * 24 * 730))
  }
  const repo = await getRepo()
  let decision = decideDevice(await repo.listDevices(userId), deviceId, { replace: replaceDevice })
  // L'administrateur (protégé par mot de passe) peut ouvrir son compte sur plusieurs appareils.
  if (decision.kind === 'blocked' && (await repo.getProfile(userId))?.role === 'admin') decision = { kind: 'add' }
  if (decision.kind === 'blocked') return { ok: false, error: 'device_limit', canReplace: decision.canReplace, nextReplaceAt: decision.nextReplaceAt }
  if (decision.kind === 'replace') await repo.revokeDevices(userId, decision.revoke)
  if (decision.kind === 'known') await repo.touchDevice(userId, deviceId)
  else await repo.addDevice(userId, deviceId, deviceLabel((await headers()).get('user-agent')))
  const session = await repo.createSession(userId, deviceId)
  store.set(SESSION_COOKIE, session.id, cookieOptions(60 * 60 * 24 * 30))
  return null
}

async function sessionIsValid(userId: string): Promise<boolean> {
  const sid = (await cookies()).get(SESSION_COOKIE)?.value
  if (!sid || !UUID_RE.test(sid)) return false
  const session = await (await getRepo()).getSession(sid)
  return !!session && session.userId === userId && !session.revokedAt
}

/** Pourquoi la dernière session de ce navigateur a été fermée (affiché sur la page de connexion). */
export async function lastSessionEndReason(): Promise<string | null> {
  const sid = (await cookies()).get(SESSION_COOKIE)?.value
  if (!sid || !UUID_RE.test(sid)) return null
  const session = await (await getRepo()).getSession(sid)
  return session?.revokedAt ? session.revokedReason : null
}

// ---------------------------------------------------------------------
// API publique
// ---------------------------------------------------------------------
async function authenticatedUser(): Promise<SessionUser | null> {
  if (dataBackend() === 'supabase') {
    const sb = await supabaseServer()
    const { data } = await sb.auth.getUser() // vérifie le jeton auprès de Supabase
    if (!data.user) return null
    const meta = data.user.user_metadata ?? {}
    return { id: data.user.id, phone: meta.phone ?? null, fullName: meta.full_name ?? null }
  }
  const raw = (await cookies()).get(DEMO_COOKIE)?.value
  if (!raw) return null
  const [id, sig] = raw.split('.')
  if (!id || !sig || sign(id) !== sig) return null
  const profile = memoryStore().profiles.get(id)
  return profile ? { id, phone: profile.phone, fullName: profile.fullName } : null
}

/** Utilisateur connecté, à condition que sa session soit la session active du compte. */
export const getCurrentUser = cache(async (): Promise<SessionUser | null> => {
  const user = await authenticatedUser()
  if (!user) return null
  return (await sessionIsValid(user.id)) ? user : null
})

export async function signUp(input: { phone: string; password: string; fullName: string }): Promise<AuthResult> {
  if (dataBackend() === 'supabase') {
    const admin = supabaseAdmin()
    // Compte confirmé d'office : pas d'e-mail ni de SMS au MVP (OTP WhatsApp/SMS en phase 2)
    const { error } = await admin.auth.admin.createUser({
      email: phoneToAuthEmail(input.phone),
      password: input.password,
      email_confirm: true,
      user_metadata: { full_name: input.fullName, phone: input.phone },
    })
    if (error) return { ok: false, error: /already|registered|exists/i.test(error.message) ? 'phone_taken' : 'server_error' }
    return signIn({ phone: input.phone, password: input.password })
  }

  const s = memoryStore()
  if (s.users.has(input.phone)) return { ok: false, error: 'phone_taken' }
  const id = randomUUID()
  s.users.set(input.phone, { id, phone: input.phone, passwordHash: hashPassword(input.password) })
  s.profiles.set(id, { id, fullName: input.fullName, phone: input.phone, locale: 'fr', targetTrackId: null, role: 'student', createdAt: new Date().toISOString() })
  await setDemoCookie(id)
  await openSession(id, false) // nouveau compte : premier appareil
  return { ok: true, user: { id, phone: input.phone, fullName: input.fullName } }
}

export async function signIn(input: { phone: string; password: string; replaceDevice?: boolean }): Promise<AuthResult> {
  if (dataBackend() === 'supabase') {
    const sb = await supabaseServer()
    const { data, error } = await sb.auth.signInWithPassword({ email: phoneToAuthEmail(input.phone), password: input.password })
    if (error || !data.user) return { ok: false, error: 'invalid_credentials' }
    const refusal = await openSession(data.user.id, !!input.replaceDevice)
    if (refusal) {
      await sb.auth.signOut({ scope: 'local' })
      return refusal
    }
    const meta = data.user.user_metadata ?? {}
    return { ok: true, user: { id: data.user.id, phone: meta.phone ?? input.phone, fullName: meta.full_name ?? null } }
  }

  const s = memoryStore()
  const u = s.users.get(input.phone)
  if (!u || !checkPassword(input.password, u.passwordHash)) return { ok: false, error: 'invalid_credentials' }
  const refusal = await openSession(u.id, !!input.replaceDevice)
  if (refusal) return refusal
  await setDemoCookie(u.id)
  const p = s.profiles.get(u.id)!
  return { ok: true, user: { id: u.id, phone: u.phone, fullName: p.fullName } }
}

/** Change le mot de passe d'un compte (mot de passe oublié) et ferme toutes ses sessions. */
export async function setPassword(userId: string, password: string): Promise<boolean> {
  if (dataBackend() === 'supabase') {
    const { error } = await supabaseAdmin().auth.admin.updateUserById(userId, { password })
    if (error) return false
  } else {
    const u = [...memoryStore().users.values()].find((x) => x.id === userId)
    if (!u) return false
    u.passwordHash = hashPassword(password)
  }
  await (await getRepo()).revokeUserSessions(userId, 'password_reset')
  return true
}

export async function signOut(): Promise<void> {
  const sid = (await cookies()).get(SESSION_COOKIE)?.value
  if (sid && UUID_RE.test(sid)) await (await getRepo()).revokeSession(sid, 'logout')
  if (dataBackend() === 'supabase') {
    await (await supabaseServer()).auth.signOut()
    return
  }
  ;(await cookies()).delete(DEMO_COOKIE)
}
