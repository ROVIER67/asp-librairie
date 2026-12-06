// GET /api/admin/export-sujets : télécharge le fichier Excel de relecture des
// épreuves complètes (toujours à jour). Réservé à l'administrateur déverrouillé.
// Filtres facultatifs : ?exam=Baccalauréat&subject=mathematiques, pour envoyer
// à chaque enseignant uniquement sa matière.
import { NextResponse } from 'next/server'
import { getAdminUser, isAdminUnlocked } from '@/lib/admin'
import { buildSujetsWorkbook } from '@/lib/sujets/export-xlsx'
import { SUJETS } from '@/lib/sujets'
import { filterFileSlug, filterSujets } from '@/lib/sujets/filter'

export const dynamic = 'force-dynamic'

export async function GET(req: Request) {
  const user = await getAdminUser()
  if (!user) return NextResponse.json({ error: 'not_found' }, { status: 404 })
  if (!(await isAdminUnlocked(user.id))) return NextResponse.json({ error: 'locked' }, { status: 403 })

  const q = new URL(req.url).searchParams
  const exam = q.get('exam') || null, subject = q.get('subject') || null
  if ((exam && !SUJETS.some((s) => s.exam === exam)) || (subject && !SUJETS.some((s) => s.subject === subject))) {
    return NextResponse.json({ error: 'bad_filter' }, { status: 400 })
  }
  const filter = { exam, subject }
  if (!filterSujets(SUJETS, filter).length) return NextResponse.json({ error: 'empty_selection' }, { status: 404 })

  const file = await buildSujetsWorkbook(filter)
  const slug = filterFileSlug(filter)
  const date = new Date().toLocaleDateString('fr-CA', { timeZone: 'Africa/Douala' }) // AAAA-MM-JJ
  return new NextResponse(new Uint8Array(file), {
    headers: {
      'Content-Type': 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
      'Content-Disposition': `attachment; filename="sujets-relecture${slug ? `-${slug}` : ''}-${date}.xlsx"`,
      'Cache-Control': 'no-store',
    },
  })
}
