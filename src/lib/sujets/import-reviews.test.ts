import { describe, it, expect, vi } from 'vitest'
vi.mock('server-only', () => ({}))
import ExcelJS from 'exceljs'
import { buildSujetsWorkbook } from './export-xlsx'
import { parseAvis, parseReviewWorkbook } from './import-reviews'
import { planReviewUpsert } from './review-plan'
import { SUJETS } from './index'
import type { SujetReview } from '../types'

/** Fichier exporté puis « rempli » par un enseignant. */
async function filled(edit: (ws: ExcelJS.Worksheet) => void) {
  const wb = new ExcelJS.Workbook()
  await wb.xlsx.load(await buildSujetsWorkbook() as unknown as ArrayBuffer)
  edit(wb.getWorksheet('Questions')!)
  return await wb.xlsx.writeBuffer() as ArrayBuffer
}

describe('import des relectures', () => {
  it('reconnaît les avis sans tenir compte des accents ni des majuscules', () => {
    expect(parseAvis('À corriger')).toBe('a_corriger')
    expect(parseAvis('a discuter ')).toBe('a_discuter')
    expect(parseAvis('ok')).toBe('ok')
    expect(parseAvis('peut-être')).toBeNull()
  })

  it('lit le fichier rempli, ignore les questions non relues et signale les lignes invalides', async () => {
    const data = await filled((ws) => {
      ws.getCell('Q2').value = 'À corriger'; ws.getCell('R2').value = 'Coquille'; ws.getCell('S2').value = '1/2'; ws.getCell('T2').value = 'M. Abena'
      ws.getCell('Q3').value = 'OK'; ws.getCell('T3').value = 'M. Abena'
      ws.getCell('R4').value = 'Énoncé ambigu' // commentaire sans avis → à discuter
      ws.getCell('Q5').value = 'Peut-être'
      ws.getCell('H6').value = 'zz'; ws.getCell('Q6').value = 'OK' // identifiant modifié
    })
    const rep = await parseReviewWorkbook(data, 'relecture.xlsx')
    const nbQuestions = SUJETS.reduce((a, s) => a + s.exercises.reduce((b, e) => b + e.items.length, 0), 0)
    expect(rep.stats).toEqual({ lignesLues: nbQuestions, ok: 1, aCorriger: 1, aDiscuter: 1 })
    expect(rep.rows[0]).toMatchObject({ sujetSlug: SUJETS[0].slug, avis: 'a_corriger', comment: 'Coquille', correction: '1/2', reviewer: 'M. Abena', sourceFile: 'relecture.xlsx' })
    expect(rep.errors).toHaveLength(2)
    expect(rep.errors[0]).toMatch(/Ligne 5/)
  })

  it('refuse un fichier qui n’est pas l’export', async () => {
    const wb = new ExcelJS.Workbook(); wb.addWorksheet('Feuil1')
    const rep = await parseReviewWorkbook(await wb.xlsx.writeBuffer() as ArrayBuffer, 'x.xlsx')
    expect(rep.errors[0]).toMatch(/Questions/)
    expect((await parseReviewWorkbook(new TextEncoder().encode('pas un excel').buffer as ArrayBuffer, 'x.xlsx')).errors[0]).toMatch(/illisible/)
  })

  it('réimporter ne crée pas de doublon et un avis modifié repasse à examiner', () => {
    const base = { sujetSlug: 's', itemId: '1a', avis: 'a_corriger' as const, comment: 'c', correction: '', reviewer: 'M. Abena', sourceFile: 'f' }
    const existing: SujetReview[] = [{ ...base, id: 'r1', status: 'accepted', importedAt: '', decidedAt: '' }]
    expect(planReviewUpsert(existing, [{ ...base, reviewer: 'm. abena ' }])).toEqual({ toCreate: [], toUpdate: [], unchanged: 1 })
    const p = planReviewUpsert(existing, [{ ...base, comment: 'autre' }, { ...base, reviewer: 'Mme Ngo' }])
    expect(p.toUpdate.map((u) => u.id)).toEqual(['r1'])
    expect(p.toCreate).toHaveLength(1)
  })
})
