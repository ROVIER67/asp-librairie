import { describe, it, expect, vi } from 'vitest'
vi.mock('server-only', () => ({}))
import ExcelJS from 'exceljs'
import { buildSujetsWorkbook, expectedAnswer, toleranceLabel } from './export-xlsx'
import { SUJETS } from './index'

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

  it('formate la réponse attendue et la tolérance', () => {
    expect(expectedAnswer({ id: 'x', kind: 'number', prompt: '', solution: '', points: 1, answer: 2.5, unit: 'm' })).toBe('2,5 m')
    expect(expectedAnswer({ id: 'x', kind: 'choice', prompt: '', solution: '', points: 1, options: ['a', 'b'], correct: [1] })).toBe('B) b')
    expect(toleranceLabel({ id: 'x', kind: 'number', prompt: '', solution: '', points: 1, answer: 1, tolerance: { abs: 0 } })).toBe('exacte')
    expect(toleranceLabel({ id: 'x', kind: 'number', prompt: '', solution: '', points: 1, answer: 1, tolerance: { rel: 0.01 } })).toBe('± 1 %')
  })
})
