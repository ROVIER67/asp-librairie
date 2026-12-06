// POST /api/track : compte une visite (envoyé par le navigateur, donc pas par
// les robots ni par les aperçus de lien WhatsApp / Facebook).
import { NextResponse } from 'next/server'
import { getCurrentUser } from '@/lib/auth/session'
import { getAdminUser } from '@/lib/admin'
import { getRepo } from '@/lib/data/repo'

export async function POST(req: Request) {
  try {
    const body = JSON.parse(await req.text()) as { visitorId?: unknown; path?: unknown; referrer?: unknown }
    const visitorId = typeof body.visitorId === 'string' && /^[A-Za-z0-9-]{8,64}$/.test(body.visitorId) ? body.visitorId : null
    const path = typeof body.path === 'string' && body.path.startsWith('/') ? body.path.slice(0, 200) : null
    if (!visitorId || !path || /^\/(fr|en)\/admin/.test(path)) return new NextResponse(null, { status: 204 })

    let referrer: string | null = null
    if (typeof body.referrer === 'string' && body.referrer) {
      try { referrer = new URL(body.referrer).hostname.slice(0, 100) } catch { /* ignoré */ }
    }
    if (referrer && referrer === new URL(req.url).hostname) referrer = null

    // Les visites de l'administrateur ne sont pas comptées
    if (await getAdminUser()) return new NextResponse(null, { status: 204 })
    const user = await getCurrentUser()
    await (await getRepo()).recordVisit({ visitorId, userId: user?.id ?? null, path, referrer })
  } catch (e) {
    console.error('[track]', e)
  }
  return new NextResponse(null, { status: 204 })
}
