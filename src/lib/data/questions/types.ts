// Format de saisie d'une question (converti en lignes SQL par seed-data.ts).
export interface QDef {
  subject: string
  chapter: string
  /** 'college' = BEPC uniquement, 'lycee' = Probatoire/Bac/Concours, 'all' = partout */
  level: 'college' | 'lycee' | 'all'
  /** Énoncé : texte + formules LaTeX entre $…$ */
  stem: string
  /** Propositions (4 conseillées). Elles sont mélangées automatiquement à la génération. */
  options: string[]
  /** Indices (0 = A) des bonnes réponses ; plusieurs = QCM à réponses multiples */
  correct: number[]
  explanation: string
  /** Visible dans l'offre gratuite */
  free?: boolean
  difficulty?: 1 | 2 | 3
  source?: string
}
