// =====================================================================
// Entrée par numéro seul (demande de Rovier, 11 déc. 2026).
// • Numéro inconnu : le compte est créé tout de suite (sans nom ni mot de passe).
// • Numéro connu, même téléphone qu'avant : l'élève entre directement.
// • Numéro connu, autre téléphone :
//     – compte sans pass : on entre, l'ancien téléphone est déconnecté ;
//     – compte avec pass : il faut le code à 6 chiffres donné sur WhatsApp
//       par l'équipe (même code que « mot de passe oublié »).
// • Comptes administrateurs : mot de passe toujours exigé.
// =====================================================================
import 'server-only'
import { cookies } from 'next/headers'
import { randomBytes, randomUUID } from 'node:crypto'
import { dataBackend, getRepo } from '../data/repo'
import { memoryStore } from '../data/memory-repo'
import { supabaseAdmin } from '../data/supabase-repo'
import { phoneToAuthEmail } from '../phone'
import { decideDevice } from './devices'
import { openSession, setDemoCookie, supabaseServer, type SessionUser } from './session'
import { consumeCode } from './password-reset'

export type EntryResult =
  | { ok: true; user: SessionUser; created: boolean }
  | { ok: false; error: 'need_password' | 'need_code' | 'invalid_code' | 'too_many_attempts' | 'server_error' }

const randomPassword = () => randomBytes(24).toString('base64url')

async function currentDeviceId(): Promise<string | null> {
  return (await cookies()).get('rtem_device')?.value ?? null
}

/** Crée le compte s'il n'existe pas. Renvoie son id. */
async function findOrCreate(phone: string): Promise<{ id: string; created: boolean } | null> {
  const repo = await getRepo()
  const existing = await repo.findUserIdByPhone(phone)
  if (existing) return { id: existing, created: false }
  if (dataBackend() === 'supabase') {
    const { data, error } = await supabaseAdmin().auth.admin.createUser({
      email: phoneToAuthEmail(phone), password: randomPassword(), email_confirm: true,
      user_metadata: { phone, full_name: null },
    })
    if (error || !data.user) {
      // Course entre deux clics : le compte vient d'être créé
      const again = await repo.findUserIdByPhone(phone)
      return again ? { id: again, created: false } : null
    }
    return { id: data.user.id, created: true }
  }
  const s = memoryStore()
  const id = randomUUID()
  s.users.set(phone, { id, phone, passwordHash: 'x:x' })
  s.profiles.set(id, { id, fullName: null, phone, locale: 'fr', targetTrackId: null, role: 'student', createdAt: new Date().toISOString() })
  return { id, created: true }
}

/** Ouvre la session Supabase du compte sans mot de passe (lien magique généré côté serveur, rien n'est envoyé). */
async function openAuth(userId: string, phone: string): Promise<boolean> {
  if (dataBackend() !== 'supabase') {
    await setDemoCookie(userId)
    return true
  }
  const { data, error } = await supabaseAdmin().auth.admin.generateLink({ type: 'magiclink', email: phoneToAuthEmail(phone) })
  const hash = data?.properties?.hashed_token
  if (error || !hash) return false
  const { error: e2 } = await (await supabaseServer()).auth.verifyOtp({ type: 'magiclink', token_hash: hash })
  return !e2
}

export async function enterWithPhone(phone: string, code?: string): Promise<EntryResult> {
  const repo = await getRepo()
  const account = await findOrCreate(phone)
  if (!account) return { ok: false, error: 'server_error' }
  const profile = await repo.getProfile(account.id)
  const adminPhones = (process.env.ADMIN_PHONES ?? '').split(',').map((x) => x.trim()).filter(Boolean)
  if (profile?.role === 'admin' || adminPhones.includes(phone)) return { ok: false, error: 'need_password' }

  if (!account.created) {
    const deviceId = await currentDeviceId()
    const devices = await repo.listDevices(account.id)
    const decision = decideDevice(devices, deviceId ?? 'nouvel-appareil', { replace: false })
    if (decision.kind === 'blocked') {
      const hasPass = (await repo.getActivePasses(account.id)).length > 0
      if (hasPass) {
        if (!code) return { ok: false, error: 'need_code' }
        const c = await consumeCode(phone, code)
        if (!c.ok) return c
      }
      // Ce téléphone remplace l'ancien (l'ancien est déconnecté)
      await repo.revokeDevices(account.id, devices.filter((d) => !d.revokedAt).map((d) => d.deviceId))
    }
  }

  if (!(await openAuth(account.id, phone))) return { ok: false, error: 'server_error' }
  const refusal = await openSession(account.id, false)
  if (refusal) return { ok: false, error: 'server_error' }
  return { ok: true, created: account.created, user: { id: account.id, phone, fullName: profile?.fullName ?? null } }
}
