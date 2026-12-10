// Épreuves de séquence (sujets PDF + corrigés détaillés) proposées par examen.
// Les PDF sont rangés dans le stockage Supabase (seau privé « epreuves-sequence »),
// sous les noms <id>-sujet.pdf et <id>-correction.pdf. Les en-têtes des établissements
// ont été retirés avant l'envoi.
import catalog from './catalog.json'

export interface SequenceEpreuve {
  id: string
  matiere: string
  tracks: string[]
  classe: string
  annee: string
}

export const SEQUENCE_BUCKET = 'epreuves-sequence'
export const SEQUENCES: SequenceEpreuve[] = catalog as SequenceEpreuve[]

const ORDER = ['Mathématiques', 'Physique', 'Chimie', 'PCT', 'SVT', 'Informatique', 'Français', 'Littérature', 'Philosophie', 'Anglais', 'Espagnol', 'Allemand']

export function getSequence(id: string): SequenceEpreuve | undefined {
  return SEQUENCES.find((s) => s.id === id)
}

/** Épreuves d'un examen, regroupées par matière et numérotées dans chaque matière. */
export function sequencesForTrack(trackSlug: string): { matiere: string; items: (SequenceEpreuve & { numero: number })[] }[] {
  const mine = SEQUENCES.filter((s) => s.tracks.includes(trackSlug))
  const matieres = [...new Set(mine.map((s) => s.matiere))]
    .sort((a, b) => (ORDER.indexOf(a) + 1 || 99) - (ORDER.indexOf(b) + 1 || 99) || a.localeCompare(b))
  return matieres.map((matiere) => ({
    matiere,
    items: mine.filter((s) => s.matiere === matiere).map((s, i) => ({ ...s, numero: i + 1 })),
  }))
}

export function sequenceFile(id: string, kind: 'sujet' | 'correction'): string {
  return `${id}-${kind}.pdf`
}
