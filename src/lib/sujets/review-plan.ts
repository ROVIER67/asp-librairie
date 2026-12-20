// Relectures des enseignants : rapprochement d'un import avec l'existant (sans dépendance lourde).
import type { SujetReview, SujetReviewInput } from '../types'

export const norm = (s: string) => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/\s+/g, ' ').trim()

/** Clé d'unicité d'un relecteur : « M. Abena » et « m. abena » sont la même personne. */
export const reviewerKey = (s: string) => norm(s)

/** Compare un import aux relectures déjà enregistrées. Un avis identique garde sa décision. */
export function planReviewUpsert(existing: SujetReview[], incoming: SujetReviewInput[]) {
  const byKey = new Map(existing.map((e) => [`${e.sujetSlug}|${e.itemId}|${reviewerKey(e.reviewer)}`, e]))
  const toCreate: SujetReviewInput[] = []
  const toUpdate: { id: string; input: SujetReviewInput }[] = []
  let unchanged = 0
  for (const inc of incoming) {
    const cur = byKey.get(`${inc.sujetSlug}|${inc.itemId}|${reviewerKey(inc.reviewer)}`)
    if (!cur) toCreate.push(inc)
    else if (cur.avis === inc.avis && cur.comment === inc.comment && cur.correction === inc.correction) unchanged++
    else toUpdate.push({ id: cur.id, input: inc })
  }
  return { toCreate, toUpdate, unchanged }
}
