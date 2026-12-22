// GET /api/cron/reconcile-payments : rattrapage des webhooks perdus (toutes les 10 min).
// Protégé par l'en-tête « Authorization: Bearer <CRON_SECRET> » (format de Vercel Cron).
import { NextResponse } from 'next/server'
import { getRepo } from '@/lib/data/repo'
import { refreshPayment } from '@/lib/payments/service'

export async function GET(req: Request) {
  if (!process.env.CRON_SECRET || req.headers.get('authorization') !== `Bearer ${process.env.CRON_SECRET}`) {
    return NextResponse.json({ error: 'unauthorized' }, { status: 401 })
  }
  const repo = await getRepo()
  const stale = [...await repo.listStalePendingPayments(5 * 60_000), ...await repo.listRecheckablePayments()]
  const summary: Record<string, number> = {}
  for (const p of stale) {
    const { payment } = await refreshPayment(p)
    summary[payment.status] = (summary[payment.status] ?? 0) + 1
  }
  return NextResponse.json({ checked: stale.length, summary })
}
