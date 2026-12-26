import { describe, expect, it } from 'vitest'
import { OFFICIELS, officielsForTrack } from './officiels'
import { examPaths, officielsForMatiere, sessionRange, slugMatiere } from './seo'

describe('pages pour Google', () => {
  it('donne une adresse propre à chaque matière', () => {
    expect(slugMatiere('Français : étude de texte')).toBe('francais-etude-de-texte')
    expect(slugMatiere('Mathématiques')).toBe('mathematiques')
  })
  it('chaque matière de chaque examen se retrouve par son adresse, sans doublon', () => {
    for (const track of new Set(OFFICIELS.flatMap((o) => o.tracks))) {
      const groups = officielsForTrack(track)
      expect(new Set(groups.map((g) => slugMatiere(g.matiere))).size).toBe(groups.length)
      for (const g of groups) expect(officielsForMatiere(track, slugMatiere(g.matiere))?.matiere).toBe(g.matiere)
    }
  })
  it('déclare les pages d’examen, de matière et de séquence une seule fois', () => {
    const paths = examPaths()
    expect(new Set(paths).size).toBe(paths.length)
    expect(paths).toContain('/examens/bac-c/officiels/mathematiques')
    expect(paths).toContain('/examens/bepc/sequence/1')
  })
  it('écrit la période des sessions', () => {
    expect(sessionRange([2025, 2014, 2026])).toBe('2014 à 2026')
    expect(sessionRange([2025])).toBe('2025')
  })
})
