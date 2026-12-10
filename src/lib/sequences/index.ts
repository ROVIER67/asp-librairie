// Épreuves de séquence (sujets PDF + corrigés détaillés) proposées par examen.
// Les PDF sont rangés dans content/epreuves-sequence/ (hors de public/, donc servis
// seulement par /api/sequences), sous les noms <id>-sujet.pdf et <id>-correction.pdf.
// Les en-têtes des établissements (nom, logo, adresse, téléphone, enseignants) ont été retirés.
import catalog from './catalog.json'

export interface SequenceEpreuve {
  id: string
  matiere: string
  tracks: string[]
  classe: string
  annee: string
}

export const SEQUENCE_DIR = 'content/epreuves-sequence'
/** Seau privé Supabase où sont rangées les photos des copies des élèves. */
export const COPY_BUCKET = 'epreuves-sequence'
export const MAX_COPY_FILES = 4
/** Taille maximale d'une photo après compression dans le navigateur. */
export const MAX_COPY_BYTES = 1_500_000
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

/** Nombre d'épreuves de séquence corrigées pour un examen (une épreuve commune à deux séries compte pour chacune). */
export function countSequencesForTrack(trackSlug: string): number {
  return SEQUENCES.filter((s) => s.tracks.includes(trackSlug)).length
}
