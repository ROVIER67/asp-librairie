import { describe, it, expect, vi } from 'vitest'
vi.mock('server-only', () => ({}))
import ExcelJS from 'exceljs'
import { buildSujetsWorkbook, expectedAnswer, toleranceLabel } from './export-xlsx'
import { SUJETS } from './index'
import { filterFileSlug, filterLabel, filterSujets } from './filter'
import { parseReviewWorkbook } from './import-reviews'

describe('export Excel des sujets', () => {
  it('produit les trois onglets avec une ligne par sujet et par question', async () => {
    const wb = new ExcelJS.Workbook()
    await wb.xlsx.load(await buildSujetsWorkbook() as unknown as ArrayBuffer)
    expect(wb.worksheets.map((w) => w.name)).toEqual(['Mode d’emploi', 'Sommaire', 'Questions'])
    const nbQuestions = SUJETS.reduce((a, s) => a + s.exercises.reduce((b, e) => b + e.items.length, 0), 0)
    const q = wb.getWorksheet('Questions')!
    expect(q.rowCount).toBe(nbQuestions + 1)
    expect(q.getCell('A2').value).toBe(SUJETS[0].slug)
    expect(q.getCell('Q2').dataValidation?.type).toBe('list')
    const sum = wb.getWorksheet('Sommaire')!
    expect(sum.rowCount).toBe(SUJETS.length + 2) // en-tête + sujets + TOTAL
    expect((sum.getCell('I2').value as { formula: string }).formula).toContain('SUMIFS(')
  })

  it('exporte une seule matière pour un seul examen, réimportable', async () => {
    const f = { exam: 'Baccalauréat', subject: 'mathematiques' }
    const list = filterSujets(SUJETS, f)
    expect(list.length).toBeGreaterThan(0)
    expect(list.every((s) => s.exam === 'Baccalauréat' && s.subject === 'mathematiques')).toBe(true)
    const buf = await buildSujetsWorkbook(f)
    const wb = new ExcelJS.Workbook()
    await wb.xlsx.load(buf as unknown as ArrayBuffer)
    const q = wb.getWorksheet('Questions')!
    expect(q.rowCount).toBe(list.reduce((a, s) => a + s.exercises.reduce((b, e) => b + e.items.length, 0), 0) + 1)
    expect(wb.getWorksheet('Sommaire')!.rowCount).toBe(list.length + 2)
    q.getCell('Q2').value = 'À corriger'; q.getCell('R2').value = 'test'
    const out = await wb.xlsx.writeBuffer()
    const rep = await parseReviewWorkbook(out as ArrayBuffer, 'maths.xlsx')
    expect(rep.errors).toEqual([]); expect(rep.rows).toHaveLength(1)
    expect(filterLabel(f)).toBe('Mathématiques – Baccalauréat')
    expect(filterFileSlug(f)).toBe('mathematiques-baccalaureat')
    await expect(buildSujetsWorkbook({ exam: 'BEPC', subject: 'philosophie' })).rejects.toThrow('empty_selection')
  })

  it('formate la réponse attendue et la tolérance', () => {
    expect(expectedAnswer({ id: 'x', kind: 'number', prompt: '', solution: '', points: 1, answer: 2.5, unit: 'm' })).toBe('2,5 m')
    expect(expectedAnswer({ id: 'x', kind: 'choice', prompt: '', solution: '', points: 1, options: ['a', 'b'], correct: [1] })).toBe('B) b')
    expect(toleranceLabel({ id: 'x', kind: 'number', prompt: '', solution: '', points: 1, answer: 1, tolerance: { abs: 0 } })).toBe('exacte')
    expect(toleranceLabel({ id: 'x', kind: 'number', prompt: '', solution: '', points: 1, answer: 1, tolerance: { rel: 0.01 } })).toBe('± 1 %')
  })
})
