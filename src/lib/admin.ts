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
