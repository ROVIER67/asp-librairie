// =====================================================================
// Couche d'accès aux données. Toute l'application passe par `getRepo()`.
// • memory   : démo sans base (données de test en mémoire)
// • supabase : production (Postgres via la clé service_role, côté serveur)
// =====================================================================
import 'server-only'
import type { Candidate, QuestionHistory } from '../progression'
import type {
  AdminOverview, AdminPaymentRow, AdminUserRow, AdminVisitRow, Attempt, AttemptAnswer, Chapter, ChapterStat, ExamPaper, FullQuestion, Payment, Plan,
  Profile, Subject, SubjectScore, SujetAttempt, Track, TrackSubject, UserDevice, UserPass, UserSession, SujetReview, SujetReviewInput, SujetReviewStatus,
  PasswordReset, GiftedPassRow, SequenceCopy, SignupLead,
} from '../types'

export interface QuestionFilter {
  trackId: string
  subjectId?: string | null
  chapterId?: string | null
  freeOnly: boolean
}

export type NewAttempt = Omit<Attempt,
  'id' | 'status' | 'startedAt' | 'submittedAt' | 'correctCount' | 'wrongCount' | 'blankCount' | 'rawScore' | 'maxScore' | 'score20'>

export interface AttemptCompletion {
  correctCount: number
  wrongCount: number
  blankCount: number
  rawScore: number
  maxScore: number
  score20: number
  answers: AttemptAnswer[] // une ligne par question (y compris sans réponse)
}

export type NewPayment = Pick<Payment, 'userId' | 'planId' | 'amountXaf' | 'provider' | 'operator' | 'payerPhone' | 'idempotencyKey'>

export interface Repo {
  // Catalogue
  listTracks(): Promise<Track[]>
  getTrackBySlug(slug: string): Promise<Track | null>
  getTrack(id: string): Promise<Track | null>
  listTrackSubjects(trackId: string): Promise<TrackSubject[]>
  getSubject(id: string): Promise<Subject | null>
  listSubjects(): Promise<Subject[]>
  listChapters(subjectIds: string[]): Promise<Chapter[]>
  listPapers(trackId: string): Promise<ExamPaper[]>
  getPaper(id: string): Promise<ExamPaper | null>
  listPlans(): Promise<Plan[]>
  getPlan(id: string): Promise<Plan | null>
  countPublishedQuestions(): Promise<number>

  // Contenu (serveur uniquement)
  /** Questions publiées correspondant au filtre, avec matière et difficulté (pour la progression). */
  listCandidateQuestions(filter: QuestionFilter): Promise<Candidate[]>
  /** Dernière réponse corrigée de l'élève à chaque question (filtrable par matières). */
  getQuestionHistory(userId: string, subjectIds?: string[]): Promise<QuestionHistory[]>
  getPaperQuestionIds(paperId: string): Promise<string[]>
  /** Renvoie les questions complètes DANS L'ORDRE des ids demandés. */
  getQuestions(ids: string[]): Promise<FullQuestion[]>
  listDemoQuestions(limit: number): Promise<FullQuestion[]>

  // Profils
  getProfile(userId: string): Promise<Profile | null>
  updateProfile(userId: string, patch: Partial<Pick<Profile, 'fullName' | 'locale' | 'targetTrackId'>>): Promise<void>

  // Quota gratuit
  getFreeUsage(userId: string, day: string): Promise<number>
  consumeFreeQuota(userId: string, day: string, count: number): Promise<number>

  // Tentatives
  createAttempt(a: NewAttempt): Promise<Attempt>
  getAttempt(id: string): Promise<Attempt | null>
  hasAttemptOnPaper(userId: string, paperId: string): Promise<boolean>
  listAnswers(attemptId: string): Promise<AttemptAnswer[]>
  upsertAnswers(attemptId: string, answers: AttemptAnswer[]): Promise<void>
  completeAttempt(attemptId: string, c: AttemptCompletion): Promise<Attempt>
  listRecentAttempts(userId: string, limit: number): Promise<Attempt[]>
  getChapterStats(userId: string): Promise<ChapterStat[]>
  getSubjectScores(userId: string): Promise<SubjectScore[]>

  // Épreuves complètes
  createSujetAttempt(a: Pick<SujetAttempt, 'userId' | 'sujetSlug' | 'trackId' | 'expiresAt'>): Promise<SujetAttempt>
  getSujetAttempt(id: string): Promise<SujetAttempt | null>
  updateSujetAttempt(id: string, patch: Partial<Omit<SujetAttempt, 'id' | 'userId' | 'sujetSlug' | 'startedAt'>>): Promise<SujetAttempt>
  listSujetAttempts(userId: string, limit: number): Promise<SujetAttempt[]>
  hasSujetAttempt(userId: string, sujetSlug: string): Promise<boolean>

  // Épreuves de séquence : copie envoyée (débloque le corrigé)
  recordSequenceCopy(userId: string, sequenceId: string, files: string[], totalBytes: number): Promise<void>
  /** Une ligne par épreuve (la dernière copie envoyée), la plus récente d'abord. */
  listSequenceCopies(userId: string): Promise<SequenceCopy[]>
  /** Numéro tapé à l'inscription, même si l'élève ne valide pas. */
  recordSignupLead(phone: string, fullName: string | null): Promise<void>
  /** Numéros tapés sans compte créé ensuite (les plus récents d'abord). */
  listSignupLeads(limit?: number): Promise<SignupLead[]>
  /** Note que l'élève se donne après avoir lu le corrigé (sur sa dernière copie). */
  setSequenceSelfScore(userId: string, sequenceId: string, score20: number): Promise<boolean>

  // Relectures des épreuves complètes (import Excel des enseignants)
  listSujetReviews(): Promise<SujetReview[]>
  /** Crée ou met à jour (même sujet, question et relecteur) ; un avis modifié repasse « à examiner ». */
  saveSujetReviews(rows: SujetReviewInput[]): Promise<{ created: number; updated: number; unchanged: number }>
  setSujetReviewStatus(id: string, status: SujetReviewStatus): Promise<boolean>

  // Passes et paiements
  getActivePasses(userId: string): Promise<UserPass[]>
  createPayment(p: NewPayment): Promise<Payment>
  getPayment(id: string): Promise<Payment | null>
  findPaymentByIdempotencyKey(key: string): Promise<Payment | null>
  findPaymentByProviderTx(provider: string, providerTxId: string): Promise<Payment | null>
  updatePayment(id: string, patch: Partial<Pick<Payment, 'providerTxId' | 'status' | 'failureReason'>>): Promise<Payment>
  listStalePendingPayments(olderThanMs: number): Promise<Payment[]>
  /** Paiements échoués ou expirés que l'élève peut encore régler sur la page Fapshi. */
  listRecheckablePayments(): Promise<Payment[]>
  /** Enregistre un webhook. Renvoie false si l'événement a déjà été reçu (rejeu). */
  recordPaymentEvent(e: { provider: string; providerEventId: string; paymentId: string | null; signatureValid: boolean; payload: unknown }): Promise<boolean>
  /** Idempotent : un paiement n'active jamais deux passes. */
  activatePassFromPayment(paymentId: string): Promise<UserPass>
  /** Pass offert (sans paiement) : cumulé avec un pass en cours comme un pass payé. */
  grantPass(input: { userId: string; planId: string; grantedBy: string; note: string | null }): Promise<UserPass>
  listGiftedPasses(limit?: number): Promise<GiftedPassRow[]>
  /** Annule un pass offert (jamais un pass payé). Renvoie false si introuvable ou payé. */
  cancelGiftedPass(passId: string): Promise<boolean>

  // Appareils et sessions (anti-partage)
  listDevices(userId: string): Promise<UserDevice[]>
  addDevice(userId: string, deviceId: string, label: string): Promise<void>
  touchDevice(userId: string, deviceId: string): Promise<void>
  /** Retire des appareils et ferme leurs sessions. */
  revokeDevices(userId: string, deviceIds: string[]): Promise<void>
  /** Ouvre une session et ferme toutes les autres sessions du compte (une seule connexion à la fois). */
  createSession(userId: string, deviceId: string): Promise<UserSession>
  getSession(id: string): Promise<UserSession | null>
  revokeSession(id: string, reason: string): Promise<void>
  /** Ferme toutes les sessions ouvertes du compte (ex. après un changement de mot de passe). */
  revokeUserSessions(userId: string, reason: string): Promise<void>

  // Mot de passe oublié
  findUserIdByPhone(phone: string): Promise<string | null>
  /** Crée un code de réinitialisation et annule les codes précédents non utilisés. */
  createPasswordReset(userId: string, codeHash: string, expiresAt: string): Promise<PasswordReset>
  /** Dernier code non utilisé et non expiré du compte. */
  getActivePasswordReset(userId: string): Promise<PasswordReset | null>
  recordPasswordResetAttempt(id: string): Promise<void>
  consumePasswordReset(id: string): Promise<void>

  // Statistiques (espace administrateur)
  recordVisit(v: { visitorId: string; userId: string | null; path: string; referrer: string | null }): Promise<void>
  /** Retient un appareil de l'administrateur et efface ses visites déjà comptées. */
  markAdminDevice(visitorId: string): Promise<void>
  isAdminDevice(visitorId: string): Promise<boolean>
  /** Dernières visites, la plus récente d'abord. */
  listAdminVisits(limit: number): Promise<AdminVisitRow[]>
  getAdminOverview(): Promise<AdminOverview>
  listAdminUsers(opts: { search?: string; paidOnly?: boolean; limit?: number }): Promise<AdminUserRow[]>
  listAdminPayments(limit: number): Promise<AdminPaymentRow[]>
}

export function dataBackend(): 'memory' | 'supabase' {
  const explicit = process.env.DATA_BACKEND
  if (explicit === 'memory' || explicit === 'supabase') return explicit
  return process.env.NEXT_PUBLIC_SUPABASE_URL ? 'supabase' : 'memory'
}

let repo: Repo | null = null

export async function getRepo(): Promise<Repo> {
  if (repo) return repo
  repo = dataBackend() === 'supabase'
    ? new (await import('./supabase-repo')).SupabaseRepo()
    : (await import('./memory-repo')).getMemoryRepo()
  return repo
}

/** Calcule les dates d'un nouveau pass (cumul avec un pass en cours de même portée). */
export function computePassWindow(plan: Plan, existing: UserPass[], now = new Date()): { startsAt: Date; endsAt: Date } {
  if (plan.fixedEndDate) {
    // Fin de journée à Douala (UTC+1) le jour de fin de session
    return { startsAt: now, endsAt: new Date(`${plan.fixedEndDate}T23:00:00Z`) }
  }
  const sameScope = existing.filter((p) => p.status === 'active' && (p.trackId ?? '*') === (plan.trackId ?? '*'))
  const latestEnd = Math.max(now.getTime(), ...sameScope.map((p) => new Date(p.endsAt).getTime()))
  const startsAt = new Date(latestEnd)
  return { startsAt, endsAt: new Date(startsAt.getTime() + (plan.durationDays ?? 0) * 86_400_000) }
}
