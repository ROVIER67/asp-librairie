// =====================================================================
// Session utilisateur. Identifiant = numéro de téléphone + mot de passe.
// • supabase : Supabase Auth (pseudo-e-mail dérivé du téléphone), cookies via @supabase/ssr
// • memory   : comptes en mémoire + cookie signé (démo uniquement)
// =====================================================================
import 'server-only'
import { cookies } from 'next/headers'
import { createHmac, randomUUID, scryptSync, randomBytes, timingSafeEqual } from 'node:crypto'
import { createServerClient } from '@supabase/ssr'
import { dataBackend } from '../data/repo'
import { memoryStore } from '../data/memory-repo'
import { supabaseAdmin } from '../data/supabase-repo'
import { phoneToAuthEmail } from '../phone'

export interface SessionUser {
  id: string
  phone: string | null
  fullName: string | null
}

export type AuthResult = { ok: true; user: SessionUser } | { ok: false; error: 'phone_taken' | 'invalid_credentials' | 'server_error' }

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

async function setDemoCookie(userId: string) {
  const store = await cookies()
  store.set(DEMO_COOKIE, `${userId}.${sign(userId)}`, {
    httpOnly: true, sameSite: 'lax', secure: process.env.NODE_ENV === 'production', path: '/', maxAge: 60 * 60 * 24 * 30,
  })
}

// ---------------------------------------------------------------------
// API publique
// ---------------------------------------------------------------------
export async function getCurrentUser(): Promise<SessionUser | null> {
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
  s.profiles.set(id, { id, fullName: input.fullName, phone: input.phone, locale: 'fr', targetTrackId: null, role: 'student' })
  await setDemoCookie(id)
  return { ok: true, user: { id, phone: input.phone, fullName: input.fullName } }
}

export async function signIn(input: { phone: string; password: string }): Promise<AuthResult> {
  if (dataBackend() === 'supabase') {
    const sb = await supabaseServer()
    const { data, error } = await sb.auth.signInWithPassword({ email: phoneToAuthEmail(input.phone), password: input.password })
    if (error || !data.user) return { ok: false, error: 'invalid_credentials' }
    const meta = data.user.user_metadata ?? {}
    return { ok: true, user: { id: data.user.id, phone: meta.phone ?? input.phone, fullName: meta.full_name ?? null } }
  }

  const s = memoryStore()
  const u = s.users.get(input.phone)
  if (!u || !checkPassword(input.password, u.passwordHash)) return { ok: false, error: 'invalid_credentials' }
  await setDemoCookie(u.id)
  const p = s.profiles.get(u.id)!
  return { ok: true, user: { id: u.id, phone: u.phone, fullName: p.fullName } }
}

export async function signOut(): Promise<void> {
  if (dataBackend() === 'supabase') {
    await (await supabaseServer()).auth.signOut()
    return
  }
  ;(await cookies()).delete(DEMO_COOKIE)
}
