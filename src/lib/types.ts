// Types métier partagés (camelCase). Les adaptateurs de données convertissent
// les lignes SQL (snake_case) vers ces types.

export type Locale = 'fr' | 'en'

export type TrackKind = 'exam' | 'contest'
export type QuestionType = 'single' | 'multiple'
export type AttemptMode = 'practice' | 'timed'
export type AttemptStatus = 'in_progress' | 'submitted' | 'expired' | 'abandoned'
export type PaymentStatus = 'pending' | 'success' | 'failed' | 'expired' | 'refunded'
export type Operator = 'orange' | 'mtn'

export interface Track {
  id: string
  slug: string
  kind: TrackKind
  level: string
  series: string | null
  nameFr: string
  nameEn: string | null
  descriptionFr: string | null
  descriptionEn: string | null
  nextSessionDate: string | null // AAAA-MM-JJ
  position: number
}

export interface Subject {
  id: string
  slug: string
  nameFr: string
  nameEn: string | null
  icon: string | null
  usesMath: boolean
}

export interface TrackSubject extends Subject {
  coefficient: number
}

export interface Chapter {
  id: string
  subjectId: string
  slug: string
  nameFr: string
  nameEn: string | null
  position: number
}

export interface PublicOption {
  id: string
  position: number
  textFr: string
  textEn: string | null
}

export interface OptionWithAnswer extends PublicOption {
  isCorrect: boolean
}

/** Question telle qu'envoyée au client PENDANT un test : sans bonne réponse ni explication. */
export interface PublicQuestion {
  id: string
  subjectId: string
  chapterId: string | null
  type: QuestionType
  stemFr: string
  stemEn: string | null
  mediaUrl: string | null
  difficulty: number
  sourceLabel: string | null
  options: PublicOption[]
}

/** Question complète : uniquement côté serveur ou après soumission. */
export interface FullQuestion extends Omit<PublicQuestion, 'options'> {
  explanationFr: string
  explanationEn: string | null
  isFree: boolean
  options: OptionWithAnswer[]
}

export interface ExamPaper {
  id: string
  trackId: string
  subjectId: string | null
  titleFr: string
  titleEn: string | null
  durationMinutes: number
  pointsCorrect: number
  pointsWrong: number
  pointsBlank: number
  isFree: boolean
  questionCount: number
  position: number
}

export interface Plan {
  id: string
  code: string
  nameFr: string
  nameEn: string | null
  descriptionFr: string | null
  priceXaf: number
  durationDays: number | null
  fixedEndDate: string | null
  trackId: string | null
  isHighlighted: boolean
  position: number
  /** false = offre retirée de la vente (les pass déjà achetés restent valables). */
  isActive?: boolean
}

export interface Scoring {
  pointsCorrect: number
  pointsWrong: number
  pointsBlank: number
}

export interface Attempt extends Scoring {
  id: string
  userId: string
  trackId: string
  subjectId: string | null
  chapterId: string | null
  paperId: string | null
  mode: AttemptMode
  status: AttemptStatus
  questionIds: string[]
  usedFreeQuota: boolean
  startedAt: string
  expiresAt: string | null
  submittedAt: string | null
  correctCount: number | null
  wrongCount: number | null
  blankCount: number | null
  rawScore: number | null
  maxScore: number | null
  score20: number | null
}

export interface AttemptAnswer {
  questionId: string
  selectedOptionIds: string[]
  isCorrect: boolean | null
  timeSpentMs: number | null
  answeredAt: string
}

export interface Profile {
  id: string
  fullName: string | null
  phone: string | null
  locale: Locale
  targetTrackId: string | null
  role: 'student' | 'editor' | 'admin'
  /** Date d'inscription (mode démo uniquement ; en base : profiles.created_at). */
  createdAt?: string
}

export interface Payment {
  id: string
  userId: string
  planId: string
  amountXaf: number
  provider: string
  providerTxId: string | null
  operator: Operator | null
  payerPhone: string
  status: PaymentStatus
  failureReason: string | null
  idempotencyKey: string
  createdAt: string
  confirmedAt: string | null
}

export interface UserPass {
  id: string
  userId: string
  planId: string
  paymentId: string | null
  trackId: string | null
  startsAt: string
  endsAt: string
  status: 'active' | 'cancelled'
}

/** Pass offert par l'administration (sans paiement), pour la liste « Pass offerts ». */
export interface GiftedPassRow {
  id: string
  userId: string
  fullName: string | null
  phone: string | null
  planName: string
  startsAt: string
  endsAt: string
  status: 'active' | 'cancelled'
  note: string | null
  createdAt: string
}

export interface ChapterStat {
  subjectId: string
  chapterId: string | null
  answered: number
  correct: number
  successRate: number
}

export interface SubjectScore {
  trackId: string
  subjectId: string | null
  mode: AttemptMode
  attempts: number
  avgScore20: number
  bestScore20: number
}

// ---------- Appareils et sessions (anti-partage de compte) ----------
export interface UserDevice {
  userId: string
  deviceId: string
  label: string | null
  createdAt: string
  lastSeenAt: string
  revokedAt: string | null
}

export interface UserSession {
  id: string
  userId: string
  deviceId: string
  createdAt: string
  revokedAt: string | null
  /** 'replaced' = une connexion plus récente l'a remplacée ; 'logout' ; 'device_removed' */
  revokedReason: string | null
}

// ---------- Espace administrateur ----------
export interface AdminPeriodStats { visitors: number; views: number; signups: number; paidCount: number; revenue: number }
export interface AdminOverview {
  periods: Record<'today' | 'd7' | 'd30' | 'total', AdminPeriodStats>
  plans: { code: string; name: string; price: number; count: number; revenue: number }[]
  pending: number
  failed: number
  activePasses: number
}
export interface AdminUserRow {
  id: string
  fullName: string | null
  phone: string | null
  createdAt: string
  paidTotal: number
  paymentsCount: number
  plans: string | null
  lastPaidAt: string | null
  passEndsAt: string | null
  lastSeenAt: string | null
}
/** Une visite : les pages ouvertes à la suite par un même navigateur. */
export interface AdminVisitRow {
  visitorId: string
  startedAt: string
  endedAt: string
  pages: number
  referrer: string | null
  /** Pages différentes, dans l'ordre d'ouverture */
  paths: string[]
  fullName: string | null
  phone: string | null
}
export interface AdminPaymentRow {
  id: string
  createdAt: string
  confirmedAt: string | null
  status: string
  amountXaf: number
  operator: string | null
  payerPhone: string
  planName: string
  fullName: string | null
  phone: string | null
  failureReason: string | null
}

// ---------- Épreuves complètes (sujets types) ----------
export type SujetAttemptStatus = 'in_progress' | 'to_review' | 'completed'

export interface SujetAttempt {
  id: string
  userId: string
  sujetSlug: string
  trackId: string | null
  status: SujetAttemptStatus
  startedAt: string
  expiresAt: string | null
  submittedAt: string | null
  completedAt: string | null
  /** id de question → texte saisi ou indices cochés */
  answers: Record<string, string | number[]>
  /** id de question rédigée → indices des critères du barème cochés par l'élève */
  selfAssessment: Record<string, number[]>
  /** id de question → { points, max, verdict } (rempli à la soumission) */
  results: Record<string, { points: number; max: number; verdict: 'correct' | 'wrong' | 'blank' | 'self' }> | null
  autoScore: number | null
  selfScore: number | null
  maxScore: number | null
  score20: number | null
}

// ---------- Relectures des épreuves complètes (import Excel des enseignants) ----------
export type SujetReviewAvis = 'ok' | 'a_corriger' | 'a_discuter'
/** pending : à examiner ; accepted : à reporter dans les sujets ; rejected : écartée ; applied : reportée. */
export type SujetReviewStatus = 'pending' | 'accepted' | 'rejected' | 'applied'

export interface SujetReviewInput {
  sujetSlug: string
  itemId: string
  avis: SujetReviewAvis
  comment: string
  correction: string
  reviewer: string
  sourceFile: string
}

export interface SujetReview extends SujetReviewInput {
  id: string
  status: SujetReviewStatus
  importedAt: string
  decidedAt: string | null
}

// ---------- Mot de passe oublié ----------
export interface PasswordReset {
  id: string
  userId: string
  codeHash: string
  attempts: number
  createdAt: string
  expiresAt: string
  usedAt: string | null
}

/** Copie d'épreuve de séquence envoyée par un élève (la plus récente par épreuve). */
export interface SignupLead {
  phone: string
  fullName: string | null
  createdAt: string
  updatedAt: string
}

export interface SequenceCopy {
  sequenceId: string
  createdAt: string
  selfScore20: number | null
}
