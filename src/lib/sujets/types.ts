// =====================================================================
// Épreuves complètes (« sujets types ») : format de saisie du contenu.
// Un sujet = plusieurs exercices ; chaque exercice = plusieurs questions.
// Correction SANS IA :
//  • number / choice / text : corrigés automatiquement par le serveur ;
//  • open (rédaction, démonstration) : l'élève lit le corrigé et coche les
//    critères du barème qu'il a respectés (auto-évaluation guidée).
// Textes : Markdown léger + formules LaTeX entre $…$ (comme les questions).
// =====================================================================

interface ItemBase {
  /** Identifiant unique DANS le sujet, ex. '1a', '2b'. Ne jamais le changer une fois publié. */
  id: string
  prompt: string
  /** Corrigé détaillé, affiché après la soumission. */
  solution: string
  points: number
}

/** Réponse numérique, comparée avec une tolérance. */
export interface NumberItem extends ItemBase {
  kind: 'number'
  answer: number
  /** Écart toléré : absolu ({ abs }) ou relatif ({ rel: 0.01 } = 1 %). Défaut : 1 % (et 1e-9 si la réponse vaut 0). */
  tolerance?: { abs: number } | { rel: number }
  unit?: string
  /** Écriture de la réponse attendue dans le corrigé (ex. '2/3', '√2 ≈ 1,41'). Défaut : la valeur décimale. */
  display?: string
}

/** QCM ou Vrai/Faux. Plusieurs bonnes réponses : tout-ou-rien. */
export interface ChoiceItem extends ItemBase {
  kind: 'choice'
  options: string[]
  correct: number[]
}

/** Réponse courte (un mot, une expression), comparée sans tenir compte des majuscules, accents ni espaces. */
export interface TextItem extends ItemBase {
  kind: 'text'
  accepted: string[]
}

/** Question rédigée : barème détaillé, auto-évalué par l'élève après lecture du corrigé. */
export interface OpenItem extends ItemBase {
  kind: 'open'
  criteria: { label: string; points: number }[]
}

export type SujetItem = NumberItem | ChoiceItem | TextItem | OpenItem

export interface SujetExercise {
  title: string
  /** Énoncé commun aux questions de l'exercice (données, figure décrite…). */
  statement?: string
  items: SujetItem[]
}

export type ExamLevel = 'BEPC' | 'Probatoire' | 'Baccalauréat'

export interface SujetDef {
  /** Identifiant stable dans les URL et la base, ex. 'bac-d-maths-1'. */
  slug: string
  title: string
  exam: ExamLevel
  /** Examens (slugs des tracks) auxquels le sujet s'adresse. */
  tracks: string[]
  subject: string
  durationMinutes: number
  /** Sujet ouvert aux élèves sans pass (une seule fois). */
  free?: boolean
  /** Ex. 'Sujet type inédit, inspiré des épreuves officielles'. */
  source?: string
  /** Consignes générales (calculatrice autorisée…). */
  instructions?: string
  exercises: SujetExercise[]
}

/** Réponse de l'élève : texte saisi (number, text, open) ou indices cochés (choice). */
export type SujetAnswer = string | number[]
export type SujetAnswers = Record<string, SujetAnswer>

export type ItemVerdict = 'correct' | 'wrong' | 'blank' | 'self'

export interface ItemResult {
  points: number
  max: number
  verdict: ItemVerdict
}
