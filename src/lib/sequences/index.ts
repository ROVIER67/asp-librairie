// Épreuves de séquence (sujets PDF + corrigés détaillés) proposées par examen.
// Les PDF sont rangés dans content/epreuves-sequence/ (hors de public/, donc servis
// seulement par /api/sequences), sous les noms <id>-sujet.pdf et <id>-correction.pdf.
// Les en-têtes des établissements (nom, logo, adresse, téléphone, enseignants) ont été retirés.
import catalog from './catalog.json'
import { getOfficiel } from '../officiels'

export interface SequenceEpreuve {
  id: string
  matiere: string
  tracks: string[]
  classe: string
  annee: string
  /** Numéro de la séquence (1 à 6). Les premières épreuves mises en ligne sont toutes de la séquence 3. */
  sequence: number
}

export const SEQUENCE_DIR = 'content/epreuves-sequence'
/** Seau privé Supabase où sont rangées les photos des copies des élèves. */
export const COPY_BUCKET = 'epreuves-sequence'
export const MAX_COPY_FILES = 4
/** Taille maximale d'une photo après compression dans le navigateur. */
export const MAX_COPY_BYTES = 1_500_000
export const SEQUENCES: SequenceEpreuve[] = catalog as SequenceEpreuve[]

const ORDER = ['Mathématiques', 'Physique', 'Chimie', 'PCT', 'SVT', 'Informatique', 'Français', 'Littérature', 'Philosophie', 'Histoire', 'Géographie', 'ECM', 'Anglais', 'Espagnol', 'Allemand']

/** Une épreuve de séquence, ou un sujet officiel d'examen (mêmes fichiers, même API, même copie). */
export function getSequence(id: string): SequenceEpreuve | undefined {
  const found = SEQUENCES.find((s) => s.id === id)
  if (found) return found
  const off = getOfficiel(id)
  return off && { id: off.id, matiere: off.matiere, tracks: off.tracks, classe: off.examen, annee: String(off.session), sequence: 0 }
}

export type SequenceItem = SequenceEpreuve & { numero: number }

/** Épreuves d'un examen, regroupées par matière puis par séquence (1 à 6), numérotées dans chaque séquence. */
export function sequencesForTrack(trackSlug: string): { matiere: string; count: number; groups: { sequence: number; items: SequenceItem[] }[] }[] {
  const mine = SEQUENCES.filter((s) => s.tracks.includes(trackSlug))
  const matieres = [...new Set(mine.map((s) => s.matiere))]
    .sort((a, b) => (ORDER.indexOf(a) + 1 || 99) - (ORDER.indexOf(b) + 1 || 99) || a.localeCompare(b))
  return matieres.map((matiere) => {
    const ofMatiere = mine.filter((s) => s.matiere === matiere)
    const seqs = [...new Set(ofMatiere.map((s) => s.sequence))].sort((a, b) => a - b)
    return {
      matiere,
      count: ofMatiere.length,
      groups: seqs.map((sequence) => ({
        sequence,
        items: ofMatiere.filter((s) => s.sequence === sequence).map((s, i) => ({ ...s, numero: i + 1 })),
      })),
    }
  })
}

/** Séquences disponibles pour un examen (1 à 6), avec le nombre d'épreuves et de matières de chacune. */
export function sequenceListForTrack(trackSlug: string): { sequence: number; count: number; matieres: number }[] {
  const mine = SEQUENCES.filter((s) => s.tracks.includes(trackSlug))
  return [...new Set(mine.map((s) => s.sequence))].sort((a, b) => a - b).map((sequence) => {
    const of = mine.filter((s) => s.sequence === sequence)
    return { sequence, count: of.length, matieres: new Set(of.map((s) => s.matiere)).size }
  })
}

/** Toutes les matières d'une séquence pour un examen, avec leurs épreuves numérotées. */
export function matieresForSequence(trackSlug: string, sequence: number): { matiere: string; items: SequenceItem[] }[] {
  return sequencesForTrack(trackSlug)
    .map((g) => ({ matiere: g.matiere, items: g.groups.find((sg) => sg.sequence === sequence)?.items ?? [] }))
    .filter((g) => g.items.length > 0)
}

export function sequenceFile(id: string, kind: 'sujet' | 'correction'): string {
  return `${id}-${kind}.pdf`
}

/** Nombre d'épreuves de séquence corrigées pour un examen (une épreuve commune à deux séries compte pour chacune). */
export function countSequencesForTrack(trackSlug: string): number {
  return SEQUENCES.filter((s) => s.tracks.includes(trackSlug)).length
}

/** Nombre d'épreuves de séquence d'un examen pour une séquence donnée (1 à 6). */
export function countSequencesForTrackAndSequence(trackSlug: string, sequence: number): number {
  return SEQUENCES.filter((s) => s.tracks.includes(trackSlug) && s.sequence === sequence).length
}
