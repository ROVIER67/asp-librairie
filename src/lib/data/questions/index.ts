// Banque de questions : un fichier par matière.
// ⚠️ À faire relire par un enseignant avant la mise en ligne.
import { mathematiques } from './mathematiques'
import { physique } from './physique'
import { chimie } from './chimie'
import { svt } from './svt'
import { francais } from './francais'
import { cultureGenerale } from './culture-generale'
import { philosophie } from './philosophie'
import type { QDef } from './types'

export type { QDef }
export const QUESTIONS: QDef[] = [...mathematiques, ...physique, ...chimie, ...svt, ...francais, ...cultureGenerale, ...philosophie]
