// POST /api/admin/relectures/import : importe le fichier Excel de relecture
// rempli par un enseignant (formulaire multipart, champ « file »).
import { NextResponse } from 'next/server'
import { getAdminUser, isAdminUnlocked } from '@/lib/admin'
import { getRepo } from '@/lib/data/repo'
import { MAX_IMPORT_BYTES, parseReviewWorkbook } from '@/lib/sujets/import-reviews'

export async function POST(req: Request) {
  const user = await getAdminUser()
  if (!user) return NextResponse.json({ error: 'not_found' }, { status: 404 })
  if (!(await isAdminUnlocked(user.id))) return NextResponse.json({ error: 'locked' }, { status: 403 })

  const form = await req.formData().catch(() => null)
  const file = form?.get('file')
  if (!(file instanceof File) || file.size === 0) return NextResponse.json({ error: 'Aucun fichier reçu.' }, { status: 400 })
  if (file.size > MAX_IMPORT_BYTES) return NextResponse.json({ error: 'Fichier trop volumineux (10 Mo maximum).' }, { status: 413 })
  if (!/\.xlsx$/i.test(file.name)) return NextResponse.json({ error: 'Envoie un fichier Excel .xlsx.' }, { status: 400 })

  const report = await parseReviewWorkbook(await file.arrayBuffer(), file.name.slice(0, 200))
  const saved = report.rows.length
    ? await (await getRepo()).saveSujetReviews(report.rows)
    : { created: 0, updated: 0, unchanged: 0 }
  return NextResponse.json({ stats: report.stats, saved, errors: report.errors.slice(0, 50), errorCount: report.errors.length })
}
