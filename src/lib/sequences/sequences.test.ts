import { existsSync } from 'node:fs'
import path from 'node:path'
import { describe, expect, it } from 'vitest'
import { SEQUENCES, SEQUENCE_DIR, sequenceFile, sequencesForTrack } from '.'

describe('épreuves de séquence', () => {
  it('chaque épreuve a son sujet et son corrigé en PDF', () => {
    const missing = SEQUENCES.flatMap((s) => (['sujet', 'correction'] as const)
      .map((k) => sequenceFile(s.id, k))
      .filter((f) => !existsSync(path.join(process.cwd(), SEQUENCE_DIR, f))))
    expect(missing).toEqual([])
  })
  it('les identifiants sont uniques et chaque examen a ses épreuves', () => {
    expect(new Set(SEQUENCES.map((s) => s.id)).size).toBe(SEQUENCES.length)
    for (const t of ['bepc', 'seconde-c', 'probatoire-a4', 'probatoire-c', 'probatoire-d', 'bac-a4', 'bac-c', 'bac-d']) {
      expect(sequencesForTrack(t).length).toBeGreaterThan(0)
    }
  })
})
