// Sélection des sujets à faire relire (par examen et/ou par matière), pour
// envoyer à chaque enseignant uniquement sa matière.
import type { SujetDef } from './types'
import { SUBJECT_NAMES } from '../data/seed-data'
import { norm } from './review-plan'

export interface SujetFilter { exam?: string | null; subject?: string | null }

export function filterSujets(list: SujetDef[], f: SujetFilter = {}): SujetDef[] {
  return list.filter((s) => (!f.exam || s.exam === f.exam) && (!f.subject || s.subject === f.subject))
}

/** « Mathématiques – Baccalauréat », « Toutes matières – BEPC », « Toutes les épreuves » */
export function filterLabel(f: SujetFilter = {}): string {
  const subject = f.subject ? (SUBJECT_NAMES[f.subject] ?? f.subject) : null
  if (subject && f.exam) return `${subject} – ${f.exam}`
  if (subject) return `${subject} – tous examens`
  if (f.exam) return `Toutes matières – ${f.exam}`
  return 'Toutes les épreuves'
}

/** Partie de nom de fichier : « mathematiques-baccalaureat » */
export function filterFileSlug(f: SujetFilter = {}): string {
  const parts = [f.subject, f.exam].filter(Boolean).join('-')
  return norm(parts).replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '')
}
