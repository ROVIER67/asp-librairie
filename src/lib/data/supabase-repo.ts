// =====================================================================
// Implémentation SUPABASE (production).
// Utilise la clé service_role : CE FICHIER NE DOIT JAMAIS ÊTRE IMPORTÉ
// CÔTÉ CLIENT ('server-only' fait échouer le build si c'est le cas).
// =====================================================================
import 'server-only'
import { createClient, type SupabaseClient } from '@supabase/supabase-js'
import { computePassWindow, type AttemptCompletion, type NewAttempt, type NewPayment, type QuestionFilter, type Repo } from './repo'
import type { Candidate, QuestionHistory } from '../progression'
import { planReviewUpsert, reviewerKey } from '../sujets/review-plan'
import type {
  GiftedPassRow, AdminOverview, AdminPaymentRow, AdminUserRow, AdminVisitRow, Attempt, AttemptAnswer, Chapter, ChapterStat, ExamPaper, FullQuestion, Payment, Plan, Profile,
  Subject, SubjectScore, SujetAttempt, SujetReview, SujetReviewInput, SujetReviewStatus, PasswordReset, Track, TrackSubject, UserDevice, UserPass, UserSession, SequenceCopy, SignupLead } from '../types'
import { regrouperVisites } from '../visites'
import { canStillBePaid, FAPSHI_LINK_MS } from '../payments/recheck'

// eslint-disable-next-line @typescript-eslint/no-explicit-any
type Row = Record<string, any>

export function supabaseAdmin(): SupabaseClient {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY
  if (!url || !key) throw new Error('NEXT_PUBLIC_SUPABASE_URL et SUPABASE_SERVICE_ROLE_KEY sont requis')
  return createClient(url, key, { auth: { persistSession: false, autoRefreshToken: false } })
}

function must<T>(res: { data: T | null; error: { message: string } | null }): T {
  if (res.error) throw new Error(res.error.message)
  return res.data as T
}

// ---------- Conversions SQL (snake_case) → types métier ----------
const toPasswordReset = (r: Row): PasswordReset => ({
  id: r.id, userId: r.user_id, codeHash: r.code_hash, attempts: r.attempts, createdAt: r.created_at, expiresAt: r.expires_at, usedAt: r.used_at,
})
const toSujetReview = (r: Row): SujetReview => ({
  id: r.id, sujetSlug: r.sujet_slug, itemId: r.item_id, avis: r.avis, comment: r.comment, correction: r.correction,
  reviewer: r.reviewer, sourceFile: r.source_file, status: r.status, importedAt: r.imported_at, decidedAt: r.decided_at,
})
const toDevice = (r: Row): UserDevice => ({
  userId: r.user_id, deviceId: r.device_id, label: r.label, createdAt: r.created_at, lastSeenAt: r.last_seen_at, revokedAt: r.revoked_at,
})
const toSession = (r: Row): UserSession => ({
  id: r.id, userId: r.user_id, deviceId: r.device_id, createdAt: r.created_at, revokedAt: r.revoked_at, revokedReason: r.revoked_reason,
})
const toTrack = (r: Row): Track => ({
  id: r.id, slug: r.slug, kind: r.kind, level: r.level, series: r.series, nameFr: r.name_fr, nameEn: r.name_en,
  descriptionFr: r.description_fr, descriptionEn: r.description_en, nextSessionDate: r.next_session_date, position: r.position,
})
const toSubject = (r: Row): Subject => ({ id: r.id, slug: r.slug, nameFr: r.name_fr, nameEn: r.name_en, icon: r.icon, usesMath: r.uses_math })
const toChapter = (r: Row): Chapter => ({ id: r.id, subjectId: r.subject_id, slug: r.slug, nameFr: r.name_fr, nameEn: r.name_en, position: r.position })
const toPaper = (r: Row): ExamPaper => ({
  id: r.id, trackId: r.track_id, subjectId: r.subject_id, titleFr: r.title_fr, titleEn: r.title_en,
  durationMinutes: r.duration_minutes, pointsCorrect: Number(r.points_correct), pointsWrong: Number(r.points_wrong),
  pointsBlank: Number(r.points_blank), isFree: r.is_free, position: r.position,
  questionCount: r.exam_paper_questions?.[0]?.count ?? 0,
})
const toPlan = (r: Row): Plan => ({
  id: r.id, code: r.code, nameFr: r.name_fr, nameEn: r.name_en, descriptionFr: r.description_fr, priceXaf: r.price_xaf,
  durationDays: r.duration_days, fixedEndDate: r.fixed_end_date, trackId: r.track_id, isHighlighted: r.is_highlighted, position: r.position,
})
const toQuestion = (r: Row): FullQuestion => ({
  id: r.id, subjectId: r.subject_id, chapterId: r.chapter_id, type: r.type, stemFr: r.stem_fr, stemEn: r.stem_en,
  mediaUrl: r.media_url, difficulty: r.difficulty, sourceLabel: r.source_label, explanationFr: r.explanation_fr,
  explanationEn: r.explanation_en, isFree: r.is_free,
  options: (r.question_options ?? [])
    .sort((a: Row, b: Row) => a.position - b.position)
    .map((o: Row) => ({ id: o.id, position: o.position, textFr: o.text_fr, textEn: o.text_en, isCorrect: o.is_correct })),
})
const toSujetAttempt = (r: Row): SujetAttempt => ({
  id: r.id, userId: r.user_id, sujetSlug: r.sujet_slug, trackId: r.track_id, status: r.status, startedAt: r.started_at,
  expiresAt: r.expires_at, submittedAt: r.submitted_at, completedAt: r.completed_at, answers: r.answers ?? {},
  selfAssessment: r.self_assessment ?? {}, results: r.results, autoScore: num(r.auto_score), selfScore: num(r.self_score),
  maxScore: num(r.max_score), score20: num(r.score_20),
})
const num = (x: unknown) => (x === null || x === undefined ? null : Number(x))
const SUJET_COLUMNS: Record<string, string> = {
  trackId: 'track_id', status: 'status', expiresAt: 'expires_at', submittedAt: 'submitted_at', completedAt: 'completed_at',
  answers: 'answers', selfAssessment: 'self_assessment', results: 'results', autoScore: 'auto_score', selfScore: 'self_score',
  maxScore: 'max_score', score20: 'score_20',
}
const toAttempt = (r: Row): Attempt => ({
  id: r.id, userId: r.user_id, trackId: r.track_id, subjectId: r.subject_id, chapterId: r.chapter_id, paperId: r.paper_id,
  mode: r.mode, status: r.status, questionIds: r.question_ids, usedFreeQuota: r.used_free_quota,
  pointsCorrect: Number(r.points_correct), pointsWrong: Number(r.points_wrong), pointsBlank: Number(r.points_blank),
  startedAt: r.started_at, expiresAt: r.expires_at, submittedAt: r.submitted_at, correctCount: r.correct_count,
  wrongCount: r.wrong_count, blankCount: r.blank_count,
  rawScore: r.raw_score === null ? null : Number(r.raw_score), maxScore: r.max_score === null ? null : Number(r.max_score),
  score20: r.score_20 === null ? null : Number(r.score_20),
})
const toAnswer = (r: Row): AttemptAnswer => ({
  questionId: r.question_id, selectedOptionIds: r.selected_option_ids ?? [], isCorrect: r.is_correct,
  timeSpentMs: r.time_spent_ms, answeredAt: r.answered_at,
})
const toPayment = (r: Row): Payment => ({
  id: r.id, userId: r.user_id, planId: r.plan_id, amountXaf: r.amount_xaf, provider: r.provider, providerTxId: r.provider_tx_id,
  operator: r.operator, payerPhone: r.payer_phone, status: r.status, failureReason: r.failure_reason,
  idempotencyKey: r.idempotency_key, createdAt: r.created_at, confirmedAt: r.confirmed_at,
})
const toPass = (r: Row): UserPass => ({
  id: r.id, userId: r.user_id, planId: r.plan_id, paymentId: r.payment_id, trackId: r.track_id,
  startsAt: r.starts_at, endsAt: r.ends_at, status: r.status,
})

const QUESTION_COLUMNS = '*, question_options(*)'
const PAPER_COLUMNS = '*, exam_paper_questions(count)'

export class SupabaseRepo implements Repo {
  private db = supabaseAdmin()

  // ---------- Catalogue ----------
  async listTracks() {
    return must(await this.db.from('tracks').select('*').eq('is_active', true).order('position')).map(toTrack)
  }
  async getTrackBySlug(slug: string) {
    const r = must(await this.db.from('tracks').select('*').eq('slug', slug).maybeSingle())
    return r ? toTrack(r) : null
  }
  async getTrack(id: string) {
    const r = must(await this.db.from('tracks').select('*').eq('id', id).maybeSingle())
    return r ? toTrack(r) : null
  }
  async listTrackSubjects(trackId: string): Promise<TrackSubject[]> {
    const rows = must(await this.db.from('track_subjects').select('coefficient, position, subjects(*)').eq('track_id', trackId).order('position'))
    return rows.map((r: Row) => ({ ...toSubject(r.subjects), coefficient: Number(r.coefficient) }))
  }
  async getSubject(id: string) {
    const r = must(await this.db.from('subjects').select('*').eq('id', id).maybeSingle())
    return r ? toSubject(r) : null
  }
  async listSubjects() { return must(await this.db.from('subjects').select('*')).map(toSubject) }
  async listChapters(subjectIds: string[]) {
    if (!subjectIds.length) return []
    return must(await this.db.from('chapters').select('*').in('subject_id', subjectIds).order('position')).map(toChapter)
  }
  async listPapers(trackId: string) {
    return must(await this.db.from('exam_papers').select(PAPER_COLUMNS).eq('track_id', trackId).eq('status', 'published').order('position')).map(toPaper)
  }
  async getPaper(id: string) {
    const r = must(await this.db.from('exam_papers').select(PAPER_COLUMNS).eq('id', id).maybeSingle())
    return r ? toPaper(r) : null
  }
  async listPlans() { return must(await this.db.from('plans').select('*').eq('is_active', true).order('position')).map(toPlan) }
  async getPlan(id: string) {
    const r = must(await this.db.from('plans').select('*').eq('id', id).maybeSingle())
    return r ? toPlan(r) : null
  }
  async countPublishedQuestions() {
    const { count, error } = await this.db.from('questions').select('id', { count: 'exact', head: true }).eq('status', 'published')
    if (error) throw new Error(error.message)
    return count ?? 0
  }

  // ---------- Contenu ----------
  async listCandidateQuestions(f: QuestionFilter): Promise<Candidate[]> {
    // Seuls id, matière et difficulté sont rapatriés (léger) ; le tirage pondéré se fait côté Node.
    let q = this.db.from('questions').select('id, subject_id, difficulty, question_tracks!inner(track_id)')
      .eq('status', 'published').eq('question_tracks.track_id', f.trackId)
    if (f.subjectId) q = q.eq('subject_id', f.subjectId)
    if (f.chapterId) q = q.eq('chapter_id', f.chapterId)
    if (f.freeOnly) q = q.eq('is_free', true)
    return must(await q.limit(5000)).map((r: Row) => ({ id: r.id, subjectId: r.subject_id, difficulty: r.difficulty }))
  }
  async getQuestionHistory(userId: string, subjectIds?: string[]): Promise<QuestionHistory[]> {
    const rows = must(await this.db.rpc('user_question_history', { p_user: userId, p_subjects: subjectIds?.length ? subjectIds : null }))
    return (rows as Row[]).map((r) => ({
      questionId: r.question_id, subjectId: r.subject_id, difficulty: r.difficulty, lastCorrect: r.last_correct,
      lastAnsweredAt: r.last_answered_at, timesAnswered: Number(r.times_answered),
    }))
  }
  async getPaperQuestionIds(paperId: string) {
    return must(await this.db.from('exam_paper_questions').select('question_id').eq('paper_id', paperId).order('position')).map((r: Row) => r.question_id as string)
  }
  async getQuestions(ids: string[]) {
    if (!ids.length) return []
    const rows = must(await this.db.from('questions').select(QUESTION_COLUMNS).in('id', ids)).map(toQuestion)
    const byId = new Map(rows.map((q) => [q.id, q]))
    return ids.map((id) => byId.get(id)).filter((q) => q !== undefined)
  }
  async listDemoQuestions(limit: number) {
    const rows = must(await this.db.from('questions').select(QUESTION_COLUMNS).eq('status', 'published').eq('is_free', true).limit(100)).map(toQuestion)
    const seen = new Set<string>()
    return rows.filter((q) => !seen.has(q.subjectId) && seen.add(q.subjectId)).slice(0, limit)
  }

  // ---------- Profils ----------
  async getProfile(userId: string): Promise<Profile | null> {
    const r = must<Row | null>(await this.db.from('profiles').select('*').eq('id', userId).maybeSingle())
    return r ? { id: r.id, fullName: r.full_name, phone: r.phone, locale: r.locale, targetTrackId: r.target_track_id, role: r.role } : null
  }
  async updateProfile(userId: string, patch: Partial<Pick<Profile, 'fullName' | 'locale' | 'targetTrackId'>>) {
    const row: Row = {}
    if (patch.fullName !== undefined) row.full_name = patch.fullName
    if (patch.locale !== undefined) row.locale = patch.locale
    if (patch.targetTrackId !== undefined) row.target_track_id = patch.targetTrackId
    must(await this.db.from('profiles').update(row).eq('id', userId))
  }

  // ---------- Quota ----------
  async getFreeUsage(userId: string, day: string) {
    const r = must<Row | null>(await this.db.from('user_daily_usage').select('questions_served').eq('user_id', userId).eq('day', day).maybeSingle())
    return r?.questions_served ?? 0
  }
  async consumeFreeQuota(userId: string, _day: string, count: number) {
    // Fonction SQL atomique (le jour y est calculé en heure de Douala)
    return must(await this.db.rpc('consume_free_quota', { p_user: userId, p_count: count })) as number
  }

  // ---------- Tentatives ----------
  async createAttempt(a: NewAttempt) {
    return toAttempt(must(await this.db.from('attempts').insert({
      user_id: a.userId, track_id: a.trackId, subject_id: a.subjectId, chapter_id: a.chapterId, paper_id: a.paperId,
      mode: a.mode, question_ids: a.questionIds, used_free_quota: a.usedFreeQuota, expires_at: a.expiresAt,
      points_correct: a.pointsCorrect, points_wrong: a.pointsWrong, points_blank: a.pointsBlank,
    }).select().single()))
  }
  async getAttempt(id: string) {
    const r = must(await this.db.from('attempts').select('*').eq('id', id).maybeSingle())
    return r ? toAttempt(r) : null
  }
  async hasAttemptOnPaper(userId: string, paperId: string) {
    const { count, error } = await this.db.from('attempts').select('id', { count: 'exact', head: true }).eq('user_id', userId).eq('paper_id', paperId)
    if (error) throw new Error(error.message)
    return (count ?? 0) > 0
  }
  async listAnswers(attemptId: string) {
    return must(await this.db.from('attempt_answers').select('*').eq('attempt_id', attemptId)).map(toAnswer)
  }
  async upsertAnswers(attemptId: string, answers: AttemptAnswer[]) {
    if (!answers.length) return
    must(await this.db.from('attempt_answers').upsert(answers.map((a) => ({
      attempt_id: attemptId, question_id: a.questionId, selected_option_ids: a.selectedOptionIds,
      is_correct: a.isCorrect, time_spent_ms: a.timeSpentMs, answered_at: a.answeredAt,
    })), { onConflict: 'attempt_id,question_id' }))
  }
  async completeAttempt(attemptId: string, c: AttemptCompletion) {
    await this.upsertAnswers(attemptId, c.answers)
    return toAttempt(must(await this.db.from('attempts').update({
      status: 'submitted', submitted_at: new Date().toISOString(), correct_count: c.correctCount, wrong_count: c.wrongCount,
      blank_count: c.blankCount, raw_score: c.rawScore, max_score: c.maxScore, score_20: c.score20,
    }).eq('id', attemptId).eq('status', 'in_progress').select().single()))
  }
  async listRecentAttempts(userId: string, limit: number) {
    return must(await this.db.from('attempts').select('*').eq('user_id', userId).eq('status', 'submitted').order('started_at', { ascending: false }).limit(limit)).map(toAttempt)
  }
  async getChapterStats(userId: string): Promise<ChapterStat[]> {
    return must(await this.db.from('v_user_chapter_stats').select('*').eq('user_id', userId)).map((r: Row) => ({
      subjectId: r.subject_id, chapterId: r.chapter_id, answered: Number(r.answered), correct: Number(r.correct), successRate: Number(r.success_rate),
    }))
  }
  async getSubjectScores(userId: string): Promise<SubjectScore[]> {
    return must(await this.db.from('v_user_subject_scores').select('*').eq('user_id', userId)).map((r: Row) => ({
      trackId: r.track_id, subjectId: r.subject_id, mode: r.mode, attempts: Number(r.attempts),
      avgScore20: Number(r.avg_score_20), bestScore20: Number(r.best_score_20),
    }))
  }

  // ---------- Passes et paiements ----------
  // ---------- Épreuves complètes ----------
  async createSujetAttempt(a: Pick<SujetAttempt, 'userId' | 'sujetSlug' | 'trackId' | 'expiresAt'>) {
    return toSujetAttempt(must(await this.db.from('sujet_attempts')
      .insert({ user_id: a.userId, sujet_slug: a.sujetSlug, track_id: a.trackId, expires_at: a.expiresAt }).select().single()))
  }
  async getSujetAttempt(id: string) {
    const row = must(await this.db.from('sujet_attempts').select('*').eq('id', id).maybeSingle())
    return row ? toSujetAttempt(row) : null
  }
  async updateSujetAttempt(id: string, patch: Partial<SujetAttempt>) {
    const row: Row = {}
    for (const [k, v] of Object.entries(patch)) if (SUJET_COLUMNS[k]) row[SUJET_COLUMNS[k]] = v
    return toSujetAttempt(must(await this.db.from('sujet_attempts').update(row).eq('id', id).select().single()))
  }
  async recordSignupLead(phone: string, fullName: string | null) {
    const row: Row = { phone, updated_at: new Date().toISOString() }
    if (fullName) row.full_name = fullName
    must(await this.db.from('signup_leads').upsert(row, { onConflict: 'phone' }))
  }
  async listSignupLeads(limit = 200) {
    const rows = must(await this.db.from('signup_leads').select('*').order('updated_at', { ascending: false }).limit(limit)) as Row[]
    if (!rows.length) return []
    const taken = must(await this.db.from('profiles').select('phone').in('phone', rows.map((r) => r.phone))) as Row[]
    const has = new Set(taken.map((t) => t.phone as string))
    return rows.filter((r) => !has.has(r.phone)).map((r): SignupLead => ({ phone: r.phone, fullName: r.full_name, createdAt: r.created_at, updatedAt: r.updated_at }))
  }
  async recordSequenceCopy(userId: string, sequenceId: string, files: string[], totalBytes: number) {
    must(await this.db.from('sequence_copies').insert({ user_id: userId, sequence_id: sequenceId, files, total_bytes: totalBytes }))
  }
  async listSequenceCopies(userId: string) {
    const rows = must(await this.db.from('sequence_copies').select('sequence_id, created_at, self_score20').eq('user_id', userId).order('created_at', { ascending: false })) as Row[]
    const latest = new Map<string, SequenceCopy>()
    for (const r of rows) {
      if (!latest.has(r.sequence_id)) latest.set(r.sequence_id, { sequenceId: r.sequence_id, createdAt: r.created_at, selfScore20: r.self_score20 === null ? null : Number(r.self_score20) })
    }
    return [...latest.values()]
  }
  async setSequenceSelfScore(userId: string, sequenceId: string, score20: number) {
    const last = must(await this.db.from('sequence_copies').select('id').eq('user_id', userId).eq('sequence_id', sequenceId).order('created_at', { ascending: false }).limit(1)) as Row[]
    if (!last.length) return false
    must(await this.db.from('sequence_copies').update({ self_score20: score20, scored_at: new Date().toISOString() }).eq('id', last[0].id))
    return true
  }
  async listSujetAttempts(userId: string, limit: number) {
    return must(await this.db.from('sujet_attempts').select('*').eq('user_id', userId).order('started_at', { ascending: false }).limit(limit)).map(toSujetAttempt)
  }
  async hasSujetAttempt(userId: string, sujetSlug: string) {
    const { count, error } = await this.db.from('sujet_attempts').select('id', { count: 'exact', head: true }).eq('user_id', userId).eq('sujet_slug', sujetSlug)
    if (error) throw new Error(error.message)
    return (count ?? 0) > 0
  }

  // ---------- Relectures des épreuves complètes ----------
  async listSujetReviews() {
    return must(await this.db.from('sujet_reviews').select('*').order('imported_at', { ascending: false }).limit(5000)).map(toSujetReview)
  }
  async saveSujetReviews(rows: SujetReviewInput[]) {
    const existing = await this.listSujetReviews()
    const { toCreate, toUpdate, unchanged } = planReviewUpsert(existing, rows)
    const now = new Date().toISOString()
    const write = [...toCreate, ...toUpdate.map((u) => u.input)].map((r) => ({
      sujet_slug: r.sujetSlug, item_id: r.itemId, reviewer: r.reviewer, reviewer_key: reviewerKey(r.reviewer), avis: r.avis,
      comment: r.comment, correction: r.correction, source_file: r.sourceFile, status: 'pending', imported_at: now, decided_at: null,
    }))
    for (let i = 0; i < write.length; i += 500) {
      must(await this.db.from('sujet_reviews').upsert(write.slice(i, i + 500), { onConflict: 'sujet_slug,item_id,reviewer_key' }))
    }
    return { created: toCreate.length, updated: toUpdate.length, unchanged }
  }
  async setSujetReviewStatus(id: string, status: SujetReviewStatus) {
    const rows = must(await this.db.from('sujet_reviews')
      .update({ status, decided_at: status === 'pending' ? null : new Date().toISOString() }).eq('id', id).select('id'))
    return rows.length > 0
  }

  async getActivePasses(userId: string) {
    return must(await this.db.from('user_passes').select('*').eq('user_id', userId).eq('status', 'active').gt('ends_at', new Date().toISOString()).order('ends_at')).map(toPass)
  }
  async createPayment(p: NewPayment) {
    return toPayment(must(await this.db.from('payments').insert({
      user_id: p.userId, plan_id: p.planId, amount_xaf: p.amountXaf, provider: p.provider, operator: p.operator,
      payer_phone: p.payerPhone, idempotency_key: p.idempotencyKey,
    }).select().single()))
  }
  async getPayment(id: string) {
    const r = must(await this.db.from('payments').select('*').eq('id', id).maybeSingle())
    return r ? toPayment(r) : null
  }
  async findPaymentByIdempotencyKey(key: string) {
    const r = must(await this.db.from('payments').select('*').eq('idempotency_key', key).maybeSingle())
    return r ? toPayment(r) : null
  }
  async findPaymentByProviderTx(provider: string, txId: string) {
    const r = must(await this.db.from('payments').select('*').eq('provider', provider).eq('provider_tx_id', txId).maybeSingle())
    return r ? toPayment(r) : null
  }
  async updatePayment(id: string, patch: Partial<Pick<Payment, 'providerTxId' | 'status' | 'failureReason'>>) {
    const row: Row = {}
    if (patch.providerTxId !== undefined) row.provider_tx_id = patch.providerTxId
    if (patch.status !== undefined) row.status = patch.status
    if (patch.failureReason !== undefined) row.failure_reason = patch.failureReason
    return toPayment(must(await this.db.from('payments').update(row).eq('id', id).select().single()))
  }
  async listStalePendingPayments(olderThanMs: number) {
    const limit = new Date(Date.now() - olderThanMs).toISOString()
    return must(await this.db.from('payments').select('*').eq('status', 'pending').lt('created_at', limit).limit(200)).map(toPayment)
  }
  async listRecheckablePayments() {
    const since = new Date(Date.now() - FAPSHI_LINK_MS).toISOString()
    return must(await this.db.from('payments').select('*').in('status', ['failed', 'expired']).gt('created_at', since)
      .order('created_at', { ascending: false }).limit(200)).map(toPayment).filter((p) => canStillBePaid(p))
  }
  async recordPaymentEvent(e: { provider: string; providerEventId: string; paymentId: string | null; signatureValid: boolean; payload: unknown }) {
    const { error } = await this.db.from('payment_events').insert({
      provider: e.provider, provider_event_id: e.providerEventId, payment_id: e.paymentId,
      signature_valid: e.signatureValid, payload: e.payload,
    })
    if (error?.code === '23505') return false // déjà reçu
    if (error) throw new Error(error.message)
    return true
  }
  async activatePassFromPayment(paymentId: string) {
    // Transaction + verrou de ligne dans la fonction SQL (voir 0001_init.sql)
    const passId = must(await this.db.rpc('activate_pass_from_payment', { p_payment_id: paymentId })) as string
    return toPass(must(await this.db.from('user_passes').select('*').eq('id', passId).single()))
  }

  async grantPass(input: { userId: string; planId: string; grantedBy: string; note: string | null }) {
    const plan = toPlan(must(await this.db.from('plans').select('*').eq('id', input.planId).single()))
    const { startsAt, endsAt } = computePassWindow(plan, await this.getActivePasses(input.userId))
    return toPass(must(await this.db.from('user_passes').insert({
      user_id: input.userId, plan_id: plan.id, payment_id: null, track_id: plan.trackId,
      starts_at: startsAt.toISOString(), ends_at: endsAt.toISOString(),
      granted_by: input.grantedBy, grant_note: input.note,
    }).select('*').single()))
  }
  async listGiftedPasses(limit = 200) {
    const rows = must(await this.db.from('user_passes').select('*, plans(name_fr)').is('payment_id', null).order('created_at', { ascending: false }).limit(limit)) as Row[]
    const ids = [...new Set(rows.map((r) => r.user_id as string))]
    const profiles = ids.length ? must(await this.db.from('profiles').select('id, full_name, phone').in('id', ids)) as Row[] : []
    const byId = new Map(profiles.map((p) => [p.id as string, p]))
    return rows.map((r): GiftedPassRow => ({
      id: r.id, userId: r.user_id, fullName: byId.get(r.user_id)?.full_name ?? null, phone: byId.get(r.user_id)?.phone ?? null,
      planName: r.plans?.name_fr ?? '—', startsAt: r.starts_at, endsAt: r.ends_at, status: r.status, note: r.grant_note, createdAt: r.created_at,
    }))
  }
  async cancelGiftedPass(passId: string) {
    const rows = must(await this.db.from('user_passes').update({ status: 'cancelled', cancelled_at: new Date().toISOString() })
      .eq('id', passId).is('payment_id', null).select('id')) as Row[]
    return rows.length > 0
  }

  // ---------- Appareils et sessions ----------
  async listDevices(userId: string) {
    return must(await this.db.from('user_devices').select('*').eq('user_id', userId)).map(toDevice)
  }
  async addDevice(userId: string, deviceId: string, label: string) {
    must(await this.db.from('user_devices').upsert({ user_id: userId, device_id: deviceId, label, last_seen_at: new Date().toISOString(), revoked_at: null }))
  }
  async touchDevice(userId: string, deviceId: string) {
    must(await this.db.from('user_devices').update({ last_seen_at: new Date().toISOString() }).eq('user_id', userId).eq('device_id', deviceId))
  }
  async revokeDevices(userId: string, deviceIds: string[]) {
    if (!deviceIds.length) return
    const now = new Date().toISOString()
    must(await this.db.from('user_devices').update({ revoked_at: now }).eq('user_id', userId).in('device_id', deviceIds).is('revoked_at', null))
    must(await this.db.from('user_sessions').update({ revoked_at: now, revoked_reason: 'device_removed' }).eq('user_id', userId).in('device_id', deviceIds).is('revoked_at', null))
  }
  async createSession(userId: string, deviceId: string) {
    must(await this.db.from('user_sessions').update({ revoked_at: new Date().toISOString(), revoked_reason: 'replaced' }).eq('user_id', userId).is('revoked_at', null))
    return toSession(must(await this.db.from('user_sessions').insert({ user_id: userId, device_id: deviceId }).select('*').single()))
  }
  async getSession(id: string) {
    const r = must(await this.db.from('user_sessions').select('*').eq('id', id).maybeSingle<Row>())
    return r ? toSession(r) : null
  }
  async revokeSession(id: string, reason: string) {
    must(await this.db.from('user_sessions').update({ revoked_at: new Date().toISOString(), revoked_reason: reason }).eq('id', id).is('revoked_at', null))
  }

  async revokeUserSessions(userId: string, reason: string) {
    must(await this.db.from('user_sessions').update({ revoked_at: new Date().toISOString(), revoked_reason: reason }).eq('user_id', userId).is('revoked_at', null))
  }

  // ---------- Mot de passe oublié ----------
  async findUserIdByPhone(phone: string) {
    const r = must(await this.db.from('profiles').select('id').eq('phone', phone).limit(1).maybeSingle<Row>())
    return r?.id ?? null
  }
  async createPasswordReset(userId: string, codeHash: string, expiresAt: string) {
    must(await this.db.from('password_resets').update({ used_at: new Date().toISOString() }).eq('user_id', userId).is('used_at', null))
    return toPasswordReset(must(await this.db.from('password_resets').insert({ user_id: userId, code_hash: codeHash, expires_at: expiresAt }).select('*').single()))
  }
  async getActivePasswordReset(userId: string) {
    const r = must(await this.db.from('password_resets').select('*').eq('user_id', userId).is('used_at', null)
      .gt('expires_at', new Date().toISOString()).order('created_at', { ascending: false }).limit(1).maybeSingle<Row>())
    return r ? toPasswordReset(r) : null
  }
  async recordPasswordResetAttempt(id: string) {
    const r = must(await this.db.from('password_resets').select('attempts').eq('id', id).maybeSingle<Row>())
    if (r) must(await this.db.from('password_resets').update({ attempts: r.attempts + 1 }).eq('id', id))
  }
  async consumePasswordReset(id: string) {
    must(await this.db.from('password_resets').update({ used_at: new Date().toISOString() }).eq('id', id).is('used_at', null))
  }

  // ---------- Espace administrateur ----------
  async recordVisit(v: { visitorId: string; userId: string | null; path: string; referrer: string | null }) {
    must(await this.db.from('site_visits').insert({ visitor_id: v.visitorId, user_id: v.userId, path: v.path, referrer: v.referrer }))
  }
  async markAdminDevice(visitorId: string) {
    must(await this.db.from('admin_devices').upsert({ visitor_id: visitorId }, { onConflict: 'visitor_id', ignoreDuplicates: true }))
    must(await this.db.from('site_visits').delete().eq('visitor_id', visitorId))
  }
  async isAdminDevice(visitorId: string) {
    const r = must(await this.db.from('admin_devices').select('visitor_id').eq('visitor_id', visitorId).maybeSingle<Row>())
    return !!r
  }
  async listAdminVisits(limit: number): Promise<AdminVisitRow[]> {
    // 1 000 pages vues au plus (limite de l'API), soit largement plus de 100 visites
    const rows = must(await this.db.from('site_visits').select('visitor_id, user_id, path, referrer, created_at').order('created_at', { ascending: false }).limit(1000)) as Row[]
    const visites = regrouperVisites(rows.map((r) => ({ visitorId: r.visitor_id, userId: r.user_id, path: r.path, referrer: r.referrer, createdAt: r.created_at }))).slice(0, limit)
    const ids = [...new Set(visites.flatMap((v) => (v.userId ? [v.userId] : [])))]
    const profiles = ids.length ? must(await this.db.from('profiles').select('id, full_name, phone').in('id', ids)) as Row[] : []
    const byId = new Map(profiles.map((p) => [p.id as string, p]))
    return visites.map(({ userId, ...v }) => ({ ...v, fullName: byId.get(userId ?? '')?.full_name ?? null, phone: byId.get(userId ?? '')?.phone ?? null }))
  }
  async getAdminOverview(): Promise<AdminOverview> {
    return must<AdminOverview>(await this.db.rpc('admin_overview'))
  }
  async listAdminUsers(opts: { search?: string; paidOnly?: boolean; limit?: number }): Promise<AdminUserRow[]> {
    const rows = must<Row[]>(await this.db.rpc('admin_users', { p_search: opts.search || null, p_paid_only: !!opts.paidOnly, p_limit: opts.limit ?? 500 }))
    return rows.map((r) => ({
      id: r.id, fullName: r.full_name, phone: r.phone, createdAt: r.created_at, paidTotal: Number(r.paid_total),
      paymentsCount: Number(r.payments_count), plans: r.plans, lastPaidAt: r.last_paid_at, passEndsAt: r.pass_ends_at, lastSeenAt: r.last_seen_at,
    }))
  }
  async listAdminPayments(limit: number): Promise<AdminPaymentRow[]> {
    const rows = must<Row[]>(await this.db.rpc('admin_payments', { p_limit: limit }))
    return rows.map((r) => ({
      id: r.id, createdAt: r.created_at, confirmedAt: r.confirmed_at, status: r.status, amountXaf: r.amount_xaf, operator: r.operator,
      payerPhone: r.payer_phone, planName: r.plan_name, fullName: r.full_name, phone: r.phone, failureReason: r.failure_reason,
    }))
  }
}
