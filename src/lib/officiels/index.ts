// Sujets officiels d'examen (BEPC, Probatoire, Baccalauréat) avec corrigés.
// Les sujets viennent des sessions officielles (Office du Baccalauréat du Cameroun, MINESEC).
// Corrigés : « officiel » = corrigé harmonisé national de l'Office du Bac ; « redige » = corrigé
// rédigé par l'équipe (décision de Rovier, 15 déc. 2026 : pas de corrigés signés par d'autres professeurs).
// Les PDF sont rangés avec ceux des séquences dans content/epreuves-sequence/ (<id>-sujet.pdf et
// <id>-correction.pdf) et servis par /api/sequences/<id>/<sujet|correction>, avec les mêmes règles
// (Pass de la série, photo de la copie avant le corrigé, note que l'élève se donne).
import catalog from './catalog.json'

export interface SujetOfficiel {
  id: string
  matiere: string
  tracks: string[]
  /** Examen tel qu'il s'affiche, par ex. « Baccalauréat C ». */
  examen: string
  /** Année de la session officielle. */
  session: number
  /** « aucun » : sujet publié seul, sans corrigé pour l'instant (demande de Rovier, 16 déc. 2026). */
  corrige: 'officiel' | 'redige' | 'aucun'
}

export const OFFICIELS: SujetOfficiel[] = catalog as SujetOfficiel[]

const ORDER = ['Mathématiques', 'Physique', 'Chimie', 'PCT', 'SVT', 'Informatique', 'Français', 'Français : étude de texte', 'Français : expression écrite', 'Français : dictée', 'Français : correction orthographique', 'Littérature', 'Philosophie', 'Histoire', 'Géographie', 'ECM', 'Anglais', 'Espagnol', 'Allemand']

export function getOfficiel(id: string): SujetOfficiel | undefined {
  return OFFICIELS.find((s) => s.id === id)
}

/** Sujets officiels d'un examen, par matière, de la session la plus récente à la plus ancienne. */
export function officielsForTrack(trackSlug: string): { matiere: string; items: SujetOfficiel[] }[] {
  const mine = OFFICIELS.filter((s) => s.tracks.includes(trackSlug))
  const matieres = [...new Set(mine.map((s) => s.matiere))]
    .sort((a, b) => (ORDER.indexOf(a) + 1 || 99) - (ORDER.indexOf(b) + 1 || 99) || a.localeCompare(b))
  return matieres.map((matiere) => ({
    matiere,
    items: mine.filter((s) => s.matiere === matiere).sort((a, b) => b.session - a.session),
  }))
}

export function countOfficielsForTrack(trackSlug: string): number {
  return OFFICIELS.filter((s) => s.tracks.includes(trackSlug)).length
}

/** Sujets officiels qui ont un corrigé (officiel ou rédigé). */
export const OFFICIELS_CORRIGES: SujetOfficiel[] = OFFICIELS.filter((s) => s.corrige !== 'aucun')

export function countOfficielsCorrigesForTrack(trackSlug: string): number {
  return OFFICIELS_CORRIGES.filter((s) => s.tracks.includes(trackSlug)).length
}
