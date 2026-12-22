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
    if (!visitorId || !path) return new NextResponse(null, { status: 204 })
    const repo = await getRepo()

    // Les visites de l'administrateur ne sont pas comptées. Dès qu'il est
    // connecté sur un appareil, cet appareil est retenu : ses visites ne
    // comptent plus, même déconnecté ou connecté avec un autre compte.
    if (await getAdminUser()) {
      await repo.markAdminDevice(visitorId)
      return new NextResponse(null, { status: 204 })
    }
    if (/^\/(fr|en)\/admin/.test(path) || (await repo.isAdminDevice(visitorId))) return new NextResponse(null, { status: 204 })

    let referrer: string | null = null
    if (typeof body.referrer === 'string' && body.referrer) {
      try { referrer = new URL(body.referrer).hostname.slice(0, 100) } catch { /* ignoré */ }
    }
    // Derrière Railway, l'adresse publique est dans l'en-tête Host
    if (referrer && [new URL(req.url).hostname, req.headers.get('x-forwarded-host') ?? req.headers.get('host')?.split(':')[0]].includes(referrer)) referrer = null

    const user = await getCurrentUser()
    await repo.recordVisit({ visitorId, userId: user?.id ?? null, path, referrer })
  } catch (e) {
    console.error('[track]', e)
  }
  return new NextResponse(null, { status: 204 })
}
