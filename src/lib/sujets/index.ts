// Catalogue des épreuves complètes (contenu versionné avec le code).
import { sujetsMathematiques } from './data/mathematiques'
import { totalPoints } from './grading'
import type { SujetDef } from './types'

export const SUJETS: SujetDef[] = [...sujetsMathematiques]

export function getSujet(slug: string): SujetDef | null {
  return SUJETS.find((s) => s.slug === slug) ?? null
}

export function listSujetsForTrack(trackSlug: string): SujetDef[] {
  return SUJETS.filter((s) => s.tracks.includes(trackSlug))
}

export function sujetSummary(s: SujetDef) {
  return {
    slug: s.slug, title: s.title, subject: s.subject, durationMinutes: s.durationMinutes,
    free: !!s.free, totalPoints: totalPoints(s), exerciseCount: s.exercises.length,
  }
}
