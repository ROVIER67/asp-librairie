// =====================================================================
// Chariow : 2e moyen de payer, quand Fapshi / Orange Money bloque.
// La clé Chariow est dans les secrets Supabase ; on passe donc par la
// fonction Edge « ex-chariow », authentifiée par la clé de service.
// Pas de webhook : le statut est relu au retour de l'élève, puis par la
// tâche planifiée (toutes les 10 min).
// =====================================================================
import type { PaymentProvider, VerifyResult } from './provider'

async function relay<T>(body: Record<string, unknown>): Promise<T> {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY
  if (!url || !key) throw new Error('Supabase non configuré')
  const res = await fetch(`${url}/functions/v1/ex-chariow`, {
    method: 'POST', headers: { 'Content-Type': 'application/json', 'x-cle-service': key },
    body: JSON.stringify(body), cache: 'no-store', signal: AbortSignal.timeout(20_000),
  })
  const data = await res.json().catch(() => ({}))
  if (!res.ok) throw new Error(`Chariow ${res.status}: ${String((data as { erreur?: string }).erreur ?? '')}`)
  return data as T
}

const STATUS: Record<string, VerifyResult['status']> = {
  completed: 'success', settled: 'success', failed: 'failed', abandoned: 'failed',
}

export const chariowProvider: PaymentProvider = {
  name: 'chariow',

  async initiate(payment, { returnUrl }) {
    try {
      const r = await relay<{ vente: string; lien: string }>({ action: 'initier', paiement: payment.id, tel: payment.payerPhone, retour: returnUrl })
      return { providerTxId: r.vente, status: 'pending', checkoutUrl: r.lien }
    } catch (e) {
      return { providerTxId: '', status: 'failed', message: (e as Error).message }
    }
  },

  async verify(payment) {
    if (!payment.providerTxId) return { status: 'pending' }
    const r = await relay<{ statut: string; montant: number | string | null; bon_produit: boolean }>({ action: 'verifier', vente: payment.providerTxId })
    const status = STATUS[r.statut] ?? 'pending'
    if (status === 'success') {
      if (!r.bon_produit) return { status: 'failed', reason: 'reference_mismatch' }
      const amount = Number(r.montant)
      return { status, amountXaf: r.montant !== null && Number.isFinite(amount) ? amount : 0 }
    }
    return { status, reason: status === 'failed' ? 'failed' : undefined }
  },

  async parseWebhook() { throw new Error('pas de webhook Chariow') },
}

let ready: { ok: boolean; at: number } | null = null

/** Le produit à 2500 FCFA est-il publié chez Chariow ? Sinon « Payer autrement » reste caché. */
export async function chariowReady(): Promise<boolean> {
  if (process.env.PAYMENT_PROVIDER !== 'fapshi') return false
  if (ready && Date.now() - ready.at < (ready.ok ? 10 : 1) * 60_000) return ready.ok
  let ok = false
  try {
    const res = await fetch(`${process.env.NEXT_PUBLIC_SUPABASE_URL}/functions/v1/ex-chariow`, {
      method: 'POST', headers: { 'Content-Type': 'application/json' }, body: '{"action":"etat"}',
      cache: 'no-store', signal: AbortSignal.timeout(4_000),
    })
    ok = res.ok && ((await res.json()) as { produit_pret?: boolean }).produit_pret === true
    if (!ok) console.warn('[payments] Chariow pas prêt', res.status)
  } catch (e) {
    console.warn('[payments] Chariow injoignable', (e as Error).message)
  }
  ready = { ok, at: Date.now() }
  return ok
}
