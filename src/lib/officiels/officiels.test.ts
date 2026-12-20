import { existsSync } from 'node:fs'
import path from 'node:path'
import { describe, expect, it } from 'vitest'
import { OFFICIELS, officielsForTrack } from '.'
import { SEQUENCES, SEQUENCE_DIR, getSequence, sequenceFile } from '../sequences'

describe('sujets officiels d’examen', () => {
  it('chaque sujet a son PDF et son corrigé', () => {
    const missing = OFFICIELS.flatMap((s) => (s.corrige === 'aucun' ? (['sujet'] as const) : (['sujet', 'correction'] as const))
      .map((k) => sequenceFile(s.id, k))
      .filter((f) => !existsSync(path.join(process.cwd(), SEQUENCE_DIR, f))))
    expect(missing).toEqual([])
  })
  it('identifiants uniques, distincts des séquences, et servis par la même API', () => {
    const ids = OFFICIELS.map((s) => s.id)
    expect(new Set(ids).size).toBe(ids.length)
    expect(SEQUENCES.some((s) => ids.includes(s.id))).toBe(false)
    for (const id of ids) expect(getSequence(id)?.id).toBe(id)
  })
  it('les sessions sont rangées de la plus récente à la plus ancienne', () => {
    for (const g of officielsForTrack('bac-c')) {
      const items = g.items.map((i) => i.session)
      expect(items).toEqual([...items].sort((a, b) => b - a))
    }
  })
})
