// Banque de questions : un fichier par matière.
// ⚠️ À faire relire par un enseignant avant la mise en ligne.
import { mathematiques } from './mathematiques'
import { physique } from './physique'
import { chimie } from './chimie'
import { svt } from './svt'
import { francais } from './francais'
import { cultureGenerale } from './culture-generale'
import { philosophie } from './philosophie'
import { anglais } from './anglais'
import { histoireGeographie } from './histoire-geographie'
import { informatique } from './informatique'
import { espagnol } from './espagnol'
import { allemand } from './allemand'
import { mathematiquesAvance } from './avance/mathematiques'
import { physiqueAvance } from './avance/physique'
import { chimieAvance } from './avance/chimie'
import { svtAvance } from './avance/svt'
import { lettresAvance } from './avance/lettres'
import { languesInfoAvance } from './avance/langues-info'
import type { QDef } from './types'

export type { QDef }
export const QUESTIONS: QDef[] = [...mathematiques, ...physique, ...chimie, ...svt, ...francais, ...cultureGenerale, ...philosophie, ...anglais, ...histoireGeographie, ...informatique, ...espagnol, ...allemand,
  // Niveaux 3 (Difficile) et 4 (Niveau examen)
  ...mathematiquesAvance, ...physiqueAvance, ...chimieAvance, ...svtAvance, ...lettresAvance, ...languesInfoAvance]
