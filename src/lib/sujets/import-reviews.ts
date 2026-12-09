// Import du fichier Excel de relecture rempli par les enseignants.
// Lit l'onglet « Questions » (colonnes repérées par leur en-tête, l'ordre peut
// changer), garde les lignes où l'enseignant a donné un avis, un commentaire ou
// une correction, et vérifie que chaque question existe dans le catalogue.
import ExcelJS from 'exceljs'
import { SUJETS } from './index'
import type { SujetReviewAvis, SujetReviewInput } from '../types'
import { norm, reviewerKey } from './review-plan'

export const MAX_IMPORT_BYTES = 10 * 1024 * 1024

const HEADERS = {
  slug: 'sujet (identifiant)', item: 'n°', avis: 'avis', comment: 'commentaire',
  correction: 'correction proposée', reviewer: 'relu par',
} as const

export function parseAvis(raw: string): SujetReviewAvis | null {
  const v = norm(raw)
  if (v === 'ok') return 'ok'
  if (v === 'a corriger') return 'a_corriger'
  if (v === 'a discuter') return 'a_discuter'
  return null
}

/** Texte d'une cellule, quel que soit son type (texte enrichi, formule, nombre, lien…). */
export function cellText(v: ExcelJS.CellValue): string {
  if (v === null || v === undefined) return ''
  if (typeof v === 'string') return v.trim()
  if (typeof v === 'number' || typeof v === 'boolean') return String(v)
  if (v instanceof Date) return v.toISOString().slice(0, 10)
  if (typeof v === 'object') {
    if ('richText' in v) return v.richText.map((t) => t.text).join('').trim()
    if ('text' in v) return String(v.text).trim()
    if ('result' in v) return cellText(v.result as ExcelJS.CellValue)
    if ('error' in v) return ''
  }
  return String(v).trim()
}

export interface ImportReport {
  rows: SujetReviewInput[]
  stats: { lignesLues: number; ok: number; aCorriger: number; aDiscuter: number }
  errors: string[]
}

export async function parseReviewWorkbook(data: ArrayBuffer, sourceFile: string): Promise<ImportReport> {
  const wb = new ExcelJS.Workbook()
  try {
    await wb.xlsx.load(data)
  } catch {
    return { rows: [], stats: { lignesLues: 0, ok: 0, aCorriger: 0, aDiscuter: 0 }, errors: ['Fichier illisible : envoie le fichier .xlsx exporté depuis l’administration.'] }
  }
  const ws = wb.getWorksheet('Questions')
  if (!ws) return { rows: [], stats: { lignesLues: 0, ok: 0, aCorriger: 0, aDiscuter: 0 }, errors: ['Onglet « Questions » introuvable dans le fichier.'] }

  const col: Partial<Record<keyof typeof HEADERS, number>> = {}
  ws.getRow(1).eachCell((c, i) => {
    const h = norm(cellText(c.value))
    for (const [key, label] of Object.entries(HEADERS)) if (h === norm(label)) col[key as keyof typeof HEADERS] = i
  })
  const missing = Object.entries(HEADERS).filter(([k]) => !col[k as keyof typeof HEADERS]).map(([, l]) => `« ${l} »`)
  if (missing.length) {
    return { rows: [], stats: { lignesLues: 0, ok: 0, aCorriger: 0, aDiscuter: 0 }, errors: [`Colonnes introuvables : ${missing.join(', ')}. Ne renomme pas les en-têtes du fichier exporté.`] }
  }

  const known = new Map(SUJETS.map((s) => [s.slug, new Set(s.exercises.flatMap((e) => e.items.map((it) => it.id)))]))
  const rows: SujetReviewInput[] = []
  const errors: string[] = []
  const seen = new Set<string>()
  const stats = { lignesLues: 0, ok: 0, aCorriger: 0, aDiscuter: 0 }

  for (let r = 2; r <= ws.rowCount; r++) {
    const row = ws.getRow(r)
    const get = (k: keyof typeof HEADERS) => cellText(row.getCell(col[k]!).value)
    const slug = get('slug'), itemId = get('item')
    if (!slug && !itemId) continue
    stats.lignesLues++
    const avisRaw = get('avis'), comment = get('comment'), correction = get('correction'), reviewer = get('reviewer')
    if (!avisRaw && !comment && !correction) continue // question non relue

    if (!known.get(slug)?.has(itemId)) {
      errors.push(`Ligne ${r} : question « ${slug} / ${itemId} » inconnue (identifiant modifié ?), ignorée.`)
      continue
    }
    let avis = parseAvis(avisRaw)
    if (!avis) {
      if (avisRaw) { errors.push(`Ligne ${r} : avis « ${avisRaw} » non reconnu (OK, À corriger ou À discuter), ignorée.`); continue }
      avis = 'a_discuter' // commentaire ou correction sans avis : à examiner
    }
    const key = `${slug}|${itemId}|${reviewerKey(reviewer)}`
    if (seen.has(key)) { errors.push(`Ligne ${r} : question « ${slug} / ${itemId} » en double pour le même relecteur, seule la première est gardée.`); continue }
    seen.add(key)
    rows.push({ sujetSlug: slug, itemId, avis, comment, correction, reviewer, sourceFile })
    if (avis === 'ok') stats.ok++
    else if (avis === 'a_corriger') stats.aCorriger++
    else stats.aDiscuter++
  }
  return { rows, stats, errors }
}
