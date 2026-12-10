// GET /api/sequences/<id>/<sujet|correction> : ouvre le PDF d'une épreuve de séquence.
// Le sujet est libre ; le corrigé est réservé aux titulaires d'un Pass couvrant l'examen.
import { NextResponse } from 'next/server'
import { getCurrentUser } from '@/lib/auth/session'
import { getRepo } from '@/lib/data/repo'
import { supabaseAdmin } from '@/lib/data/supabase-repo'
import { passCoversNow } from '@/lib/access'
import { getSequence, sequenceFile, SEQUENCE_BUCKET } from '@/lib/sequences'

export async function GET(req: Request, { params }: { params: Promise<{ id: string; kind: string }> }) {
  const { id, kind } = await params
  const ep = getSequence(id)
  if (!ep || (kind !== 'sujet' && kind !== 'correction')) return NextResponse.json({ error: 'not_found' }, { status: 404 })
  const origin = new URL(req.url)
  const base = (process.env.APP_URL ?? origin.origin).replace(/\/$/, '')

  if (kind === 'correction') {
    const user = await getCurrentUser()
    if (!user) return NextResponse.redirect(new URL(`/fr/connexion?next=${encodeURIComponent(origin.searchParams.get('retour') ?? '/fr/examens')}`, base))
    const repo = await getRepo()
    const passes = await repo.getActivePasses(user.id)
    const tracks = await Promise.all(ep.tracks.map((slug) => repo.getTrackBySlug(slug)))
    const ok = tracks.some((t) => t && passCoversNow(passes, t.id))
    if (!ok) return NextResponse.redirect(new URL('/fr/abonnement?raison=correction_requires_pass', base))
  }

  try {
    const { data, error } = await supabaseAdmin().storage.from(SEQUENCE_BUCKET).createSignedUrl(sequenceFile(id, kind), 600)
    if (error || !data) throw new Error(error?.message ?? 'signed_url')
    return NextResponse.redirect(data.signedUrl)
  } catch {
    return NextResponse.json({ error: 'file_unavailable' }, { status: 503 })
  }
}
