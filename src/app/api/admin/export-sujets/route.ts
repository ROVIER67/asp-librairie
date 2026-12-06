// GET /api/admin/export-sujets : télécharge le fichier Excel de relecture des
// épreuves complètes (toujours à jour). Réservé à l'administrateur déverrouillé.
import { NextResponse } from 'next/server'
import { getAdminUser, isAdminUnlocked } from '@/lib/admin'
import { buildSujetsWorkbook } from '@/lib/sujets/export-xlsx'

export const dynamic = 'force-dynamic'

export async function GET() {
  const user = await getAdminUser()
  if (!user) return NextResponse.json({ error: 'not_found' }, { status: 404 })
  if (!(await isAdminUnlocked(user.id))) return NextResponse.json({ error: 'locked' }, { status: 403 })

  const file = await buildSujetsWorkbook()
  const date = new Date().toLocaleDateString('fr-CA', { timeZone: 'Africa/Douala' }) // AAAA-MM-JJ
  return new NextResponse(new Uint8Array(file), {
    headers: {
      'Content-Type': 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
      'Content-Disposition': `attachment; filename="sujets-relecture-enseignants-${date}.xlsx"`,
      'Cache-Control': 'no-store',
    },
  })
}
