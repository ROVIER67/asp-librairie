// Catalogue des épreuves complètes (contenu versionné avec le code).
import { sujetsMathematiques } from './data/mathematiques'
import { sujetsMathematiques2 } from './data/mathematiques-2'
import { sujetsMathematiquesBacC } from './data/mathematiques-bac-c'
import { sujetsPhysique } from './data/physique'
import { sujetsChimie } from './data/chimie'
import { sujetsSvt } from './data/svt'
import { sujetsLettres } from './data/lettres'
import { sujetsProbatoireSvtFrancais } from './data/probatoire-svt-francais'
import { sujetsMathematiques3 } from './data/mathematiques-3'
import { sujetsSciences3 } from './data/sciences-3'
import { sujetsLettres3 } from './data/lettres-3'
import { totalPoints } from './grading'
import type { SujetDef } from './types'

export const SUJETS: SujetDef[] = [...sujetsMathematiques, ...sujetsMathematiques2, ...sujetsMathematiquesBacC, ...sujetsPhysique, ...sujetsChimie, ...sujetsSvt, ...sujetsLettres, ...sujetsProbatoireSvtFrancais, ...sujetsMathematiques3, ...sujetsSciences3, ...sujetsLettres3]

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
