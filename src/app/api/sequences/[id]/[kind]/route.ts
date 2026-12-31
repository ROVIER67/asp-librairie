// GET  /api/sequences/<id>/<sujet|correction> : ouvre le PDF d'une épreuve de séquence.
//      Sujet et corrigé demandent un Pass (décision de Rovier, 10 déc. 2026) ; le corrigé demande
//      en plus la copie de l'élève déjà envoyée.
// POST /api/sequences/<id>/note {score20} : note que l'élève se donne après lecture du corrigé.
// POST /api/sequences/<id>/copie : l'élève envoie les photos de sa copie (1 à 4, compressées
//      dans le navigateur). Personne ne les corrige : c'est pour qu'il essaie avant de voir le corrigé.
import { NextResponse } from 'next/server'
import { getCurrentUser } from '@/lib/auth/session'
import { getRepo } from '@/lib/data/repo'
import { readFile } from 'node:fs/promises'
import path from 'node:path'
import { passCoversTrack } from '@/lib/access'
import { getSequence, sequenceFile, SEQUENCE_DIR, COPY_BUCKET, MAX_COPY_FILES, MAX_COPY_BYTES } from '@/lib/sequences'
import { supabaseAdmin } from '@/lib/data/supabase-repo'
import type { SequenceEpreuve } from '@/lib/sequences'
import type { SessionUser } from '@/lib/auth/session'

export async function GET(req: Request, { params }: { params: Promise<{ id: string; kind: string }> }) {
  const { id, kind } = await params
  const ep = getSequence(id)
  if (!ep || (kind !== 'sujet' && kind !== 'correction')) return NextResponse.json({ error: 'not_found' }, { status: 404 })
  const origin = new URL(req.url)
  const base = (process.env.APP_URL ?? origin.origin).replace(/\/$/, '')

  const user = await getCurrentUser()
  if (!user) return NextResponse.redirect(new URL(`/fr/connexion?next=${encodeURIComponent(origin.searchParams.get('retour') ?? '/fr/examens')}`, base))
  if (!(await hasPassFor(user, ep))) return NextResponse.redirect(new URL(`/fr/abonnement?raison=correction_requires_pass&serie=${ep.tracks[0]}`, base))
  if (kind === 'correction') {
    const repo = await getRepo()
    if (!(await repo.listSequenceCopies(user.id)).some((c) => c.sequenceId === ep.id)) {
      return NextResponse.redirect(new URL(`${origin.searchParams.get('retour') ?? '/fr/examens'}#copie-${ep.id}`, base))
    }
  }

  try {
    const file = sequenceFile(id, kind)
    const data = await readFile(path.join(process.cwd(), SEQUENCE_DIR, file))
    return new NextResponse(new Uint8Array(data), {
      headers: {
        'Content-Type': 'application/pdf',
        'Content-Disposition': `inline; filename="${file}"`,
        'Cache-Control': 'private, no-store',
        'X-Robots-Tag': 'noindex',
      },
    })
  } catch {
    return NextResponse.json({ error: 'file_unavailable' }, { status: 404 })
  }
}

async function hasPassFor(user: SessionUser, ep: SequenceEpreuve): Promise<boolean> {
  const repo = await getRepo()
  const passes = await repo.getActivePasses(user.id)
  const tracks = await Promise.all(ep.tracks.map((slug) => repo.getTrackBySlug(slug)))
  return tracks.some((t) => t && passCoversTrack(passes, t))
}

const IMAGE_TYPES: Record<string, string> = { 'image/jpeg': 'jpg', 'image/png': 'png', 'image/webp': 'webp' }

export async function POST(req: Request, { params }: { params: Promise<{ id: string; kind: string }> }) {
  const { id, kind } = await params
  const ep = getSequence(id)
  if (!ep || (kind !== 'copie' && kind !== 'note' && kind !== 'sans-photo')) return NextResponse.json({ error: 'not_found' }, { status: 404 })
  const user = await getCurrentUser()
  if (!user) return NextResponse.json({ error: 'unauthorized' }, { status: 401 })
  if (kind === 'note') {
    let body: { score20?: unknown }
    try { body = await req.json() } catch { return NextResponse.json({ error: 'invalid_json' }, { status: 400 }) }
    const n = Number(String(body.score20 ?? '').replace(',', '.'))
    if (!Number.isFinite(n) || n < 0 || n > 20) return NextResponse.json({ error: 'invalid_score' }, { status: 400 })
    const ok = await (await getRepo()).setSequenceSelfScore(user.id, ep.id, Math.round(n * 4) / 4)
    return ok ? NextResponse.json({ ok: true }) : NextResponse.json({ error: 'no_copy' }, { status: 409 })
  }
  if (!(await hasPassFor(user, ep))) return NextResponse.json({ error: 'pass_required' }, { status: 402 })
  // Téléphone qui bloque les photos : copie enregistrée sans fichier, pour ouvrir le corrigé.
  if (kind === 'sans-photo') {
    await (await getRepo()).recordSequenceCopy(user.id, ep.id, [], 0)
    return NextResponse.json({ ok: true }, { status: 201 })
  }

  let form: FormData
  try { form = await req.formData() } catch { return NextResponse.json({ error: 'invalid_form' }, { status: 400 }) }
  const files = form.getAll('photos').filter((f): f is File => f instanceof File && f.size > 0)
  if (files.length === 0) return NextResponse.json({ error: 'no_photo' }, { status: 400 })
  if (files.length > MAX_COPY_FILES) return NextResponse.json({ error: 'too_many_photos' }, { status: 400 })
  for (const f of files) {
    if (!IMAGE_TYPES[f.type]) return NextResponse.json({ error: 'not_an_image' }, { status: 400 })
    if (f.size > MAX_COPY_BYTES) return NextResponse.json({ error: 'photo_too_big' }, { status: 413 })
  }

  const stamp = Date.now()
  const paths: string[] = []
  if (process.env.DATA_BACKEND !== 'memory') {
    const storage = supabaseAdmin().storage.from(COPY_BUCKET)
    for (const [i, f] of files.entries()) {
      const path = `copies/${user.id}/${ep.id}/${stamp}-${i + 1}.${IMAGE_TYPES[f.type]}`
      const { error } = await storage.upload(path, new Uint8Array(await f.arrayBuffer()), { contentType: f.type, upsert: false })
      if (error) return NextResponse.json({ error: 'upload_failed' }, { status: 503 })
      paths.push(path)
    }
  }
  const repo = await getRepo()
  await repo.recordSequenceCopy(user.id, ep.id, paths, files.reduce((n, f) => n + f.size, 0))
  return NextResponse.json({ ok: true }, { status: 201 })
}
