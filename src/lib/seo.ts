// Titres, descriptions et liste des pages publiques pour Google.
// Un élève cherche « sujet maths bac C 2025 corrigé », pas le nom du site : chaque page
// d'examen, de matière et de séquence porte donc ses propres mots.
import { OFFICIELS, officielsForTrack } from './officiels'
import { SEQUENCES, sequenceListForTrack } from './sequences'

/** « Français : étude de texte » → « francais-etude-de-texte » */
export function slugMatiere(matiere: string): string {
  return matiere.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '')
}

export function officielsForMatiere(trackSlug: string, matiereSlug: string) {
  return officielsForTrack(trackSlug).find((g) => slugMatiere(g.matiere) === matiereSlug)
}

/** Nom court utilisé par les élèves : « Baccalauréat C » → « Bac C ». */
export function shortExam(name: string): string {
  return name.replace('Baccalauréat', 'Bac')
}

/** « 2014 à 2026 », ou « 2025 » s'il n'y a qu'une session. */
export function sessionRange(sessions: number[], to = 'à'): string {
  const min = Math.min(...sessions)
  const max = Math.max(...sessions)
  return min === max ? String(min) : `${min} ${to} ${max}`
}

/** Pages d'examen à déclarer dans le sitemap (sans le préfixe de langue). */
export function examPaths(): string[] {
  const tracks = [...new Set([...OFFICIELS, ...SEQUENCES].flatMap((s) => s.tracks))].sort()
  return tracks.flatMap((track) => {
    const matieres = officielsForTrack(track)
    return [
      `/examens/${track}`,
      ...(matieres.length ? [`/examens/${track}/officiels`] : []),
      ...matieres.map((g) => `/examens/${track}/officiels/${slugMatiere(g.matiere)}`),
      ...sequenceListForTrack(track).map((s) => `/examens/${track}/sequence/${s.sequence}`),
    ]
  })
}
