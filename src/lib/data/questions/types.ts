// Format de saisie d'une question (converti en lignes SQL par seed-data.ts).
export type Classe = '3e' | '1re' | 'Tle'
export type Serie = 'A' | 'C' | 'D'

export interface QDef {
  subject: string
  chapter: string
  /**
   * Classe(s) du programme camerounais où la notion est étudiée ou exigible :
   * '3e' → BEPC, '1re' → Probatoire, 'Tle' → Baccalauréat (et concours qui recrutent après le Bac).
   * Un prérequis toujours utile (ex. dérivée d'un polynôme) peut être marqué ['1re', 'Tle'].
   */
  classes: Classe[]
  /**
   * Séries concernées au lycée. Par défaut : C et D pour les sciences
   * (mathématiques, physique, chimie, SVT), toutes les séries pour les autres matières.
   */
  series?: Serie[]
  /** Énoncé : texte + formules LaTeX entre $…$ */
  stem: string
  /** Propositions (4 conseillées). Elles sont mélangées automatiquement à la génération. */
  options: string[]
  /** Indices (0 = A) des bonnes réponses ; plusieurs = QCM à réponses multiples */
  correct: number[]
  explanation: string
  /** Visible dans l'offre gratuite */
  free?: boolean
  /** 1 Facile · 2 Moyen · 3 Difficile · 4 Niveau examen (défaut : 2) */
  difficulty?: 1 | 2 | 3 | 4
  source?: string
}
