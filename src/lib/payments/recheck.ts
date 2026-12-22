import type { Payment } from '../types'

/** Un lien Fapshi reste payable 24 h ; marge de 2 h pour la dernière vérification. */
export const FAPSHI_LINK_MS = 26 * 3600_000

/**
 * Chez Fapshi, « FAILED » veut dire « une tentative a échoué » : l'élève peut réessayer
 * sur la même page et réussir. Notre « expired » (30 min) est lui aussi plus court que
 * la vie du lien. Ces paiements doivent donc encore être vérifiés, sinon un élève
 * débité resterait sans pass. Même règle pour Chariow, qui peut rouvrir une vente abandonnée.
 */
export function canStillBePaid(p: Payment, now = Date.now()): boolean {
  if ((p.provider !== 'fapshi' && p.provider !== 'chariow') || !p.providerTxId) return false
  if (now - new Date(p.createdAt).getTime() > FAPSHI_LINK_MS) return false
  return p.status === 'expired' || (p.status === 'failed' && p.failureReason === 'failed')
}
