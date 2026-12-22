// =====================================================================
// Implémentation EN MÉMOIRE (mode démo). Les données sont perdues au
// redémarrage du serveur. Ne pas utiliser en production.
// =====================================================================
import 'server-only'
import { randomUUID } from 'node:crypto'
import { buildSeed, type Seed } from './seed-data'
import { computePassWindow, type AttemptCompletion, type NewAttempt, type NewPayment, type QuestionFilter, type Repo } from './repo'
import type { Candidate, QuestionHistory } from '../progression'
import type { AdminOverview, AdminPaymentRow, AdminPeriodStats, AdminUserRow, AdminVisitRow, Attempt, AttemptAnswer, ChapterStat, Payment, Profile, SubjectScore, SujetAttempt, SujetReview, SujetReviewInput, SujetReviewStatus, PasswordReset, GiftedPassRow, UserPass, UserDevice, UserSession, SequenceCopy, SignupLead } from '../types'
import { planReviewUpsert } from '../sujets/review-plan'
import { regrouperVisites } from '../visites'
import { canStillBePaid } from '../payments/recheck'

export interface DemoUser {
  id: string
  phone: string
  passwordHash: string
}

interface Store {
  seed: Seed
  users: Map<string, DemoUser> // clé : téléphone
  profiles: Map<string, Profile>
  usage: Map<string, number> // `${userId}:${day}`
  attempts: Map<string, Attempt>
  answers: Map<string, Map<string, AttemptAnswer>> // attemptId → questionId → réponse
  payments: Map<string, Payment>
  paymentEvents: Set<string>
  passes: (UserPass & { grantedBy?: string | null; grantNote?: string | null; createdAt?: string })[]
  devices: UserDevice[]
  sessions: Map<string, UserSession>
  sujetAttempts: Map<string, SujetAttempt>
  sujetReviews: SujetReview[]
  passwordResets: PasswordReset[]
  sequenceCopies: { userId: string; sequenceId: string; files: string[]; totalBytes: number; createdAt: string; selfScore20: number | null }[]
  signupLeads: Map<string, SignupLead>
  visits: { visitorId: string; userId: string | null; path: string; referrer: string | null; createdAt: string }[]
}

// Conservé sur globalThis pour survivre au rechargement à chaud en développement.
const g = globalThis as unknown as { __rtemStore?: Store }
export function memoryStore(): Store {
  g.__rtemStore ??= {
    seed: buildSeed(),
    users: new Map(),
    profiles: new Map(),
    usage: new Map(),
    attempts: new Map(),
    answers: new Map(),
    payments: new Map(),
    paymentEvents: new Set(),
    passes: [],
    devices: [],
    sessions: new Map(),
    visits: [],
    sujetAttempts: new Map(),
    sujetReviews: [],
    passwordResets: [],
    sequenceCopies: [],
    signupLeads: new Map(),
  }
  return g.__rtemStore
}

const clone = <T>(x: T): T => structuredClone(x)

class MemoryRepo implements Repo {
  private get s() { return memoryStore() }

  // ---------- Catalogue ----------
  async listTracks() { return clone(this.s.seed.tracks) }
  async getTrackBySlug(slug: string) { return clone(this.s.seed.tracks.find((t) => t.slug === slug) ?? null) }
  async getTrack(id: string) { return clone(this.s.seed.tracks.find((t) => t.id === id) ?? null) }
  async listTrackSubjects(trackId: string) {
    return this.s.seed.trackSubjects
      .filter((ts) => ts.trackId === trackId)
      .sort((a, b) => a.position - b.position)
      .map((ts) => ({ ...clone(this.s.seed.subjects.find((x) => x.id === ts.subjectId)!), coefficient: ts.coefficient }))
  }
  async getSubject(id: string) { return clone(this.s.seed.subjects.find((x) => x.id === id) ?? null) }
  async listSubjects() { return clone(this.s.seed.subjects) }
  async listChapters(subjectIds: string[]) {
    return clone(this.s.seed.chapters.filter((c) => subjectIds.includes(c.subjectId)).sort((a, b) => a.position - b.position))
  }
  async listPapers(trackId: string) { return clone(this.s.seed.papers.filter((p) => p.trackId === trackId).sort((a, b) => a.position - b.position)) }
  async getPaper(id: string) { return clone(this.s.seed.papers.find((p) => p.id === id) ?? null) }
  async listPlans() { return clone(this.s.seed.plans.filter((p) => p.isActive !== false).sort((a, b) => a.position - b.position)) }
  async getPlan(id: string) { return clone(this.s.seed.plans.find((p) => p.id === id) ?? null) }
  async countPublishedQuestions() { return this.s.seed.questions.length }

  // ---------- Contenu ----------
  async listCandidateQuestions(f: QuestionFilter): Promise<Candidate[]> {
    const inTrack = new Set(this.s.seed.questionTracks.filter((x) => x.trackId === f.trackId).map((x) => x.questionId))
    return this.s.seed.questions
      .filter((q) => inTrack.has(q.id)
        && (!f.subjectId || q.subjectId === f.subjectId)
        && (!f.chapterId || q.chapterId === f.chapterId)
        && (!f.freeOnly || q.isFree))
      .map((q) => ({ id: q.id, subjectId: q.subjectId, difficulty: q.difficulty }))
  }
  async getQuestionHistory(userId: string, subjectIds?: string[]): Promise<QuestionHistory[]> {
    const byId = new Map(this.s.seed.questions.map((q) => [q.id, q]))
    const last = new Map<string, QuestionHistory>()
    for (const a of this.s.attempts.values()) {
      if (a.userId !== userId) continue
      for (const ans of this.s.answers.get(a.id)?.values() ?? []) {
        const q = byId.get(ans.questionId)
        if (ans.isCorrect === null || !q || (subjectIds && !subjectIds.includes(q.subjectId))) continue
        const prev = last.get(q.id)
        if (prev && prev.lastAnsweredAt > ans.answeredAt) { prev.timesAnswered++; continue }
        last.set(q.id, {
          questionId: q.id, subjectId: q.subjectId, difficulty: q.difficulty, lastCorrect: ans.isCorrect,
          lastAnsweredAt: ans.answeredAt, timesAnswered: (prev?.timesAnswered ?? 0) + 1,
        })
      }
    }
    return [...last.values()]
  }
  async getPaperQuestionIds(paperId: string) {
    return this.s.seed.paperQuestions.filter((x) => x.paperId === paperId).sort((a, b) => a.position - b.position).map((x) => x.questionId)
  }
  async getQuestions(ids: string[]) {
    const byId = new Map(this.s.seed.questions.map((q) => [q.id, q]))
    return ids.map((id) => byId.get(id)).filter((q) => q !== undefined).map(clone)
  }
  async listDemoQuestions(limit: number) {
    const seen = new Set<string>()
    // Une question gratuite par matière, pour montrer la variété
    return clone(this.s.seed.questions.filter((q) => q.isFree && !seen.has(q.subjectId) && seen.add(q.subjectId)).slice(0, limit))
  }

  // ---------- Profils ----------
  async getProfile(userId: string) { return clone(this.s.profiles.get(userId) ?? null) }
  async updateProfile(userId: string, patch: Partial<Profile>) {
    const p = this.s.profiles.get(userId)
    if (p) Object.assign(p, patch)
  }

  // ---------- Quota ----------
  async getFreeUsage(userId: string, day: string) { return this.s.usage.get(`${userId}:${day}`) ?? 0 }
  async consumeFreeQuota(userId: string, day: string, count: number) {
    const key = `${userId}:${day}`
    const total = (this.s.usage.get(key) ?? 0) + count
    this.s.usage.set(key, total)
    return total
  }

  // ---------- Tentatives ----------
  async createAttempt(a: NewAttempt) {
    const attempt: Attempt = {
      ...a, id: randomUUID(), status: 'in_progress', startedAt: new Date().toISOString(), submittedAt: null,
      correctCount: null, wrongCount: null, blankCount: null, rawScore: null, maxScore: null, score20: null,
    }
    this.s.attempts.set(attempt.id, attempt)
    this.s.answers.set(attempt.id, new Map())
    return clone(attempt)
  }
  async getAttempt(id: string) { return clone(this.s.attempts.get(id) ?? null) }
  async hasAttemptOnPaper(userId: string, paperId: string) {
    return [...this.s.attempts.values()].some((a) => a.userId === userId && a.paperId === paperId)
  }
  async listAnswers(attemptId: string) { return clone([...(this.s.answers.get(attemptId)?.values() ?? [])]) }
  async upsertAnswers(attemptId: string, answers: AttemptAnswer[]) {
    const m = this.s.answers.get(attemptId) ?? new Map()
    for (const a of answers) m.set(a.questionId, clone(a))
    this.s.answers.set(attemptId, m)
  }
  async completeAttempt(attemptId: string, c: AttemptCompletion) {
    const a = this.s.attempts.get(attemptId)!
    Object.assign(a, {
      status: 'submitted', submittedAt: new Date().toISOString(),
      correctCount: c.correctCount, wrongCount: c.wrongCount, blankCount: c.blankCount,
      rawScore: c.rawScore, maxScore: c.maxScore, score20: c.score20,
    })
    await this.upsertAnswers(attemptId, c.answers)
    return clone(a)
  }
  async listRecentAttempts(userId: string, limit: number) {
    return clone([...this.s.attempts.values()]
      .filter((a) => a.userId === userId && a.status === 'submitted')
      .sort((x, y) => y.startedAt.localeCompare(x.startedAt))
      .slice(0, limit))
  }
  async getChapterStats(userId: string): Promise<ChapterStat[]> {
    const qById = new Map(this.s.seed.questions.map((q) => [q.id, q]))
    const acc = new Map<string, ChapterStat>()
    for (const a of this.s.attempts.values()) {
      if (a.userId !== userId || a.status !== 'submitted') continue
      for (const ans of this.s.answers.get(a.id)?.values() ?? []) {
        const q = qById.get(ans.questionId)
        if (!q) continue
        const key = `${q.subjectId}:${q.chapterId}`
        const st = acc.get(key) ?? { subjectId: q.subjectId, chapterId: q.chapterId, answered: 0, correct: 0, successRate: 0 }
        st.answered++
        if (ans.isCorrect) st.correct++
        st.successRate = Math.round((1000 * st.correct) / st.answered) / 10
        acc.set(key, st)
      }
    }
    return [...acc.values()]
  }
  async getSubjectScores(userId: string): Promise<SubjectScore[]> {
    const acc = new Map<string, { s: SubjectScore; sum: number }>()
    for (const a of this.s.attempts.values()) {
      if (a.userId !== userId || a.status !== 'submitted' || a.score20 === null) continue
      const key = `${a.trackId}:${a.subjectId}:${a.mode}`
      const cur = acc.get(key) ?? { s: { trackId: a.trackId, subjectId: a.subjectId, mode: a.mode, attempts: 0, avgScore20: 0, bestScore20: 0 }, sum: 0 }
      cur.s.attempts++
      cur.sum += a.score20
      cur.s.avgScore20 = Math.round((cur.sum / cur.s.attempts) * 100) / 100
      cur.s.bestScore20 = Math.max(cur.s.bestScore20, a.score20)
      acc.set(key, cur)
    }
    return [...acc.values()].map((x) => x.s)
  }

  // ---------- Passes et paiements ----------
  // ---------- Épreuves complètes ----------
  async createSujetAttempt(a: Pick<SujetAttempt, 'userId' | 'sujetSlug' | 'trackId' | 'expiresAt'>) {
    const row: SujetAttempt = {
      ...a, id: randomUUID(), status: 'in_progress', startedAt: new Date().toISOString(), submittedAt: null, completedAt: null,
      answers: {}, selfAssessment: {}, results: null, autoScore: null, selfScore: null, maxScore: null, score20: null,
    }
    this.s.sujetAttempts ??= new Map()
    this.s.sujetAttempts.set(row.id, row)
    return clone(row)
  }
  async getSujetAttempt(id: string) { return clone(this.s.sujetAttempts?.get(id) ?? null) }
  async updateSujetAttempt(id: string, patch: Partial<SujetAttempt>) {
    const cur = this.s.sujetAttempts.get(id)
    if (!cur) throw new Error('sujet_attempt_not_found')
    const next = { ...cur, ...clone(patch), id: cur.id, userId: cur.userId, sujetSlug: cur.sujetSlug, startedAt: cur.startedAt }
    this.s.sujetAttempts.set(id, next)
    return clone(next)
  }
  async recordSignupLead(phone: string, fullName: string | null) {
    const now = new Date().toISOString()
    const prev = this.s.signupLeads.get(phone)
    this.s.signupLeads.set(phone, { phone, fullName: fullName ?? prev?.fullName ?? null, createdAt: prev?.createdAt ?? now, updatedAt: now })
  }
  async listSignupLeads(limit = 200) {
    return [...this.s.signupLeads.values()].filter((l) => !this.s.users.has(l.phone))
      .sort((a, b) => b.updatedAt.localeCompare(a.updatedAt)).slice(0, limit).map(clone)
  }
  async recordSequenceCopy(userId: string, sequenceId: string, files: string[], totalBytes: number) {
    this.s.sequenceCopies.push({ userId, sequenceId, files, totalBytes, createdAt: new Date().toISOString(), selfScore20: null })
  }
  async listSequenceCopies(userId: string) {
    const latest = new Map<string, SequenceCopy>()
    for (const c of this.s.sequenceCopies.filter((x) => x.userId === userId).sort((a, b) => b.createdAt.localeCompare(a.createdAt))) {
      if (!latest.has(c.sequenceId)) latest.set(c.sequenceId, { sequenceId: c.sequenceId, createdAt: c.createdAt, selfScore20: c.selfScore20 })
    }
    return [...latest.values()]
  }
  async setSequenceSelfScore(userId: string, sequenceId: string, score20: number) {
    const last = this.s.sequenceCopies.filter((c) => c.userId === userId && c.sequenceId === sequenceId).sort((a, b) => b.createdAt.localeCompare(a.createdAt))[0]
    if (!last) return false
    last.selfScore20 = score20
    return true
  }
  async listSujetAttempts(userId: string, limit: number) {
    return clone([...(this.s.sujetAttempts?.values() ?? [])].filter((a) => a.userId === userId)
      .sort((a, b) => b.startedAt.localeCompare(a.startedAt)).slice(0, limit))
  }
  async hasSujetAttempt(userId: string, sujetSlug: string) {
    return [...(this.s.sujetAttempts?.values() ?? [])].some((a) => a.userId === userId && a.sujetSlug === sujetSlug)
  }

  // ---------- Relectures des épreuves complètes ----------
  async listSujetReviews() {
    return clone([...(this.s.sujetReviews ?? [])].sort((a, b) => b.importedAt.localeCompare(a.importedAt)))
  }
  async saveSujetReviews(rows: SujetReviewInput[]) {
    this.s.sujetReviews ??= []
    const { toCreate, toUpdate, unchanged } = planReviewUpsert(this.s.sujetReviews, rows)
    const now = new Date().toISOString()
    for (const input of toCreate) this.s.sujetReviews.push({ ...clone(input), id: randomUUID(), status: 'pending', importedAt: now, decidedAt: null })
    for (const { id, input } of toUpdate) {
      const i = this.s.sujetReviews.findIndex((r) => r.id === id)
      this.s.sujetReviews[i] = { ...this.s.sujetReviews[i], ...clone(input), status: 'pending', importedAt: now, decidedAt: null }
    }
    return { created: toCreate.length, updated: toUpdate.length, unchanged }
  }
  async setSujetReviewStatus(id: string, status: SujetReviewStatus) {
    const r = this.s.sujetReviews?.find((x) => x.id === id)
    if (!r) return false
    r.status = status
    r.decidedAt = status === 'pending' ? null : new Date().toISOString()
    return true
  }

  async getActivePasses(userId: string) {
    const now = Date.now()
    return clone(this.s.passes.filter((p) => p.userId === userId && p.status === 'active' && new Date(p.endsAt).getTime() > now))
  }
  async createPayment(p: NewPayment) {
    const payment: Payment = { ...p, id: randomUUID(), providerTxId: null, status: 'pending', failureReason: null, createdAt: new Date().toISOString(), confirmedAt: null }
    this.s.payments.set(payment.id, payment)
    return clone(payment)
  }
  async getPayment(id: string) { return clone(this.s.payments.get(id) ?? null) }
  async findPaymentByIdempotencyKey(key: string) { return clone([...this.s.payments.values()].find((p) => p.idempotencyKey === key) ?? null) }
  async findPaymentByProviderTx(provider: string, txId: string) {
    return clone([...this.s.payments.values()].find((p) => p.provider === provider && p.providerTxId === txId) ?? null)
  }
  async updatePayment(id: string, patch: Partial<Payment>) {
    const p = this.s.payments.get(id)!
    Object.assign(p, patch)
    return clone(p)
  }
  async listStalePendingPayments(olderThanMs: number) {
    const limit = Date.now() - olderThanMs
    return clone([...this.s.payments.values()].filter((p) => p.status === 'pending' && new Date(p.createdAt).getTime() < limit))
  }
  async listRecheckablePayments() {
    return clone([...this.s.payments.values()].filter((p) => canStillBePaid(p)))
  }
  async recordPaymentEvent(e: { provider: string; providerEventId: string }) {
    const key = `${e.provider}:${e.providerEventId}`
    if (this.s.paymentEvents.has(key)) return false
    this.s.paymentEvents.add(key)
    return true
  }
  async activatePassFromPayment(paymentId: string) {
    // Synchrone de bout en bout : pas d'entrelacement possible dans Node, donc idempotent.
    const existing = this.s.passes.find((p) => p.paymentId === paymentId)
    if (existing) return clone(existing)
    const payment = this.s.payments.get(paymentId)
    if (!payment) throw new Error('payment not found')
    const plan = this.s.seed.plans.find((p) => p.id === payment.planId)!
    if (payment.amountXaf < plan.priceXaf) throw new Error('amount mismatch')
    const active = this.s.passes.filter((p) => p.userId === payment.userId && p.status === 'active' && new Date(p.endsAt).getTime() > Date.now())
    const { startsAt, endsAt } = computePassWindow(plan, active)
    Object.assign(payment, { status: 'success', confirmedAt: new Date().toISOString() })
    const pass: UserPass = {
      id: randomUUID(), userId: payment.userId, planId: plan.id, paymentId, trackId: plan.trackId,
      startsAt: startsAt.toISOString(), endsAt: endsAt.toISOString(), status: 'active',
    }
    this.s.passes.push(pass)
    return clone(pass)
  }

  async grantPass(input: { userId: string; planId: string; grantedBy: string; note: string | null }) {
    const plan = this.s.seed.plans.find((p) => p.id === input.planId)
    if (!plan) throw new Error('plan not found')
    const active = this.s.passes.filter((p) => p.userId === input.userId && p.status === 'active' && new Date(p.endsAt).getTime() > Date.now())
    const { startsAt, endsAt } = computePassWindow(plan, active)
    const pass = {
      id: randomUUID(), userId: input.userId, planId: plan.id, paymentId: null, trackId: plan.trackId,
      startsAt: startsAt.toISOString(), endsAt: endsAt.toISOString(), status: 'active' as const,
      grantedBy: input.grantedBy, grantNote: input.note, createdAt: new Date().toISOString(),
    }
    this.s.passes.push(pass)
    const { grantedBy: _g, grantNote: _n, createdAt: _c, ...out } = pass
    return clone(out)
  }
  async listGiftedPasses(limit = 200) {
    return this.s.passes.filter((p) => p.paymentId === null)
      .sort((a, b) => (b.createdAt ?? '').localeCompare(a.createdAt ?? ''))
      .slice(0, limit)
      .map((p): GiftedPassRow => {
        const u = this.s.profiles.get(p.userId)
        return {
          id: p.id, userId: p.userId, fullName: u?.fullName ?? null, phone: u?.phone ?? null,
          planName: this.s.seed.plans.find((x) => x.id === p.planId)?.nameFr ?? '—',
          startsAt: p.startsAt, endsAt: p.endsAt, status: p.status, note: p.grantNote ?? null, createdAt: p.createdAt ?? p.startsAt,
        }
      })
  }
  async cancelGiftedPass(passId: string) {
    const p = this.s.passes.find((x) => x.id === passId && x.paymentId === null)
    if (!p) return false
    p.status = 'cancelled'
    return true
  }

  // ---------- Appareils et sessions ----------
  async listDevices(userId: string) { return clone(this.s.devices.filter((d) => d.userId === userId)) }
  async addDevice(userId: string, deviceId: string, label: string) {
    const now = new Date().toISOString()
    this.s.devices.push({ userId, deviceId, label, createdAt: now, lastSeenAt: now, revokedAt: null })
  }
  async touchDevice(userId: string, deviceId: string) {
    const d = this.s.devices.find((x) => x.userId === userId && x.deviceId === deviceId && !x.revokedAt)
    if (d) d.lastSeenAt = new Date().toISOString()
  }
  async revokeDevices(userId: string, deviceIds: string[]) {
    const now = new Date().toISOString()
    for (const d of this.s.devices) if (d.userId === userId && deviceIds.includes(d.deviceId) && !d.revokedAt) d.revokedAt = now
    for (const x of this.s.sessions.values()) if (x.userId === userId && deviceIds.includes(x.deviceId) && !x.revokedAt) { x.revokedAt = now; x.revokedReason = 'device_removed' }
  }
  async createSession(userId: string, deviceId: string) {
    const now = new Date().toISOString()
    for (const x of this.s.sessions.values()) if (x.userId === userId && !x.revokedAt) { x.revokedAt = now; x.revokedReason = 'replaced' }
    const session: UserSession = { id: randomUUID(), userId, deviceId, createdAt: now, revokedAt: null, revokedReason: null }
    this.s.sessions.set(session.id, session)
    return clone(session)
  }
  async getSession(id: string) { const x = this.s.sessions.get(id); return x ? clone(x) : null }
  async revokeSession(id: string, reason: string) {
    const x = this.s.sessions.get(id)
    if (x && !x.revokedAt) { x.revokedAt = new Date().toISOString(); x.revokedReason = reason }
  }
  async revokeUserSessions(userId: string, reason: string) {
    const now = new Date().toISOString()
    for (const x of this.s.sessions.values()) if (x.userId === userId && !x.revokedAt) { x.revokedAt = now; x.revokedReason = reason }
  }

  // ---------- Mot de passe oublié ----------
  async findUserIdByPhone(phone: string) { return this.s.users.get(phone)?.id ?? null }
  async createPasswordReset(userId: string, codeHash: string, expiresAt: string) {
    this.s.passwordResets ??= []
    const now = new Date().toISOString()
    for (const r of this.s.passwordResets) if (r.userId === userId && !r.usedAt) r.usedAt = now // annule les anciens codes
    const row: PasswordReset = { id: randomUUID(), userId, codeHash, attempts: 0, createdAt: now, expiresAt, usedAt: null }
    this.s.passwordResets.push(row)
    return clone(row)
  }
  async getActivePasswordReset(userId: string) {
    const now = new Date().toISOString()
    const r = (this.s.passwordResets ?? []).filter((x) => x.userId === userId && !x.usedAt && x.expiresAt > now).at(-1)
    return clone(r ?? null)
  }
  async recordPasswordResetAttempt(id: string) {
    const r = this.s.passwordResets?.find((x) => x.id === id)
    if (r) r.attempts++
  }
  async consumePasswordReset(id: string) {
    const r = this.s.passwordResets?.find((x) => x.id === id)
    if (r && !r.usedAt) r.usedAt = new Date().toISOString()
  }

  // ---------- Espace administrateur ----------
  async recordVisit(v: { visitorId: string; userId: string | null; path: string; referrer: string | null }) {
    this.s.visits.push({ ...v, createdAt: new Date().toISOString() })
  }
  private adminDevices = new Set<string>()
  async markAdminDevice(visitorId: string) {
    this.adminDevices.add(visitorId)
    this.s.visits = this.s.visits.filter((v) => v.visitorId !== visitorId)
  }
  async isAdminDevice(visitorId: string) {
    return this.adminDevices.has(visitorId)
  }
  async listAdminVisits(limit: number): Promise<AdminVisitRow[]> {
    return regrouperVisites(this.s.visits).slice(0, limit).map(({ userId, ...v }) => {
      const p = this.s.profiles.get(userId ?? '')
      return { ...v, fullName: p?.fullName ?? null, phone: p?.phone ?? null }
    })
  }
  async getAdminOverview(): Promise<AdminOverview> {
    const DAY = 86_400_000, OFFSET = 3_600_000 // Cameroun : UTC+1
    const today = Math.floor((Date.now() + OFFSET) / DAY) * DAY - OFFSET
    const since = { today, d7: today - 6 * DAY, d30: today - 29 * DAY, total: -Infinity }
    const paid = [...this.s.payments.values()].filter((p) => p.status === 'success')
    const t = (iso: string | null | undefined) => (iso ? new Date(iso).getTime() : 0)
    const stats = (from: number): AdminPeriodStats => {
      const visits = this.s.visits.filter((v) => t(v.createdAt) >= from)
      const pp = paid.filter((p) => t(p.confirmedAt) >= from)
      return {
        visitors: new Set(visits.map((v) => v.visitorId)).size,
        views: visits.length,
        signups: [...this.s.profiles.values()].filter((p) => p.role !== 'admin' && t(p.createdAt) >= from).length,
        paidCount: pp.length,
        revenue: pp.reduce((a, p) => a + p.amountXaf, 0),
      }
    }
    const now = Date.now()
    return {
      periods: { today: stats(since.today), d7: stats(since.d7), d30: stats(since.d30), total: stats(since.total) },
      plans: this.s.seed.plans.slice().sort((a, b) => a.position - b.position).map((pl) => {
        const pp = paid.filter((p) => p.planId === pl.id)
        return { code: pl.code, name: pl.nameFr, price: pl.priceXaf, count: pp.length, revenue: pp.reduce((a, p) => a + p.amountXaf, 0) }
      }),
      pending: [...this.s.payments.values()].filter((p) => p.status === 'pending').length,
      failed: [...this.s.payments.values()].filter((p) => p.status === 'failed' || p.status === 'expired').length,
      activePasses: new Set(this.s.passes.filter((p) => p.status === 'active' && t(p.startsAt) <= now && t(p.endsAt) > now && this.s.profiles.get(p.userId)?.role !== 'admin').map((p) => p.userId)).size,
    }
  }
  async listAdminUsers(opts: { search?: string; paidOnly?: boolean; limit?: number }): Promise<AdminUserRow[]> {
    const q = (opts.search ?? '').toLowerCase()
    const planName = new Map(this.s.seed.plans.map((p) => [p.id, p.nameFr]))
    const now = Date.now()
    return [...this.s.profiles.values()].filter((p) => p.role !== 'admin')
      .map((p): AdminUserRow => {
        const pays = [...this.s.payments.values()].filter((x) => x.userId === p.id && x.status === 'success')
          .sort((a, b) => (a.confirmedAt ?? '').localeCompare(b.confirmedAt ?? ''))
        const ends = this.s.passes.filter((x) => x.userId === p.id && x.status === 'active' && new Date(x.endsAt).getTime() > now).map((x) => x.endsAt).sort()
        const seen = this.s.devices.filter((d) => d.userId === p.id).map((d) => d.lastSeenAt).sort()
        return {
          id: p.id, fullName: p.fullName, phone: p.phone, createdAt: p.createdAt ?? new Date(0).toISOString(),
          paidTotal: pays.reduce((a, x) => a + x.amountXaf, 0), paymentsCount: pays.length,
          plans: pays.length ? pays.map((x) => planName.get(x.planId) ?? '?').join(', ') : null,
          lastPaidAt: pays.at(-1)?.confirmedAt ?? null, passEndsAt: ends.at(-1) ?? null, lastSeenAt: seen.at(-1) ?? null,
        }
      })
      .filter((u) => (!q || (u.phone ?? '').toLowerCase().includes(q) || (u.fullName ?? '').toLowerCase().includes(q)) && (!opts.paidOnly || u.paymentsCount > 0))
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
      .slice(0, opts.limit ?? 500)
  }
  async listAdminPayments(limit: number): Promise<AdminPaymentRow[]> {
    const planName = new Map(this.s.seed.plans.map((p) => [p.id, p.nameFr]))
    return [...this.s.payments.values()]
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
      .slice(0, limit)
      .map((x) => {
        const p = this.s.profiles.get(x.userId)
        return {
          id: x.id, createdAt: x.createdAt, confirmedAt: x.confirmedAt, status: x.status, amountXaf: x.amountXaf, operator: x.operator,
          payerPhone: x.payerPhone, planName: planName.get(x.planId) ?? '?', fullName: p?.fullName ?? null, phone: p?.phone ?? null, failureReason: x.failureReason,
        }
      })
  }
}


let instance: MemoryRepo | null = null
export function getMemoryRepo(): Repo {
  instance ??= new MemoryRepo()
  return instance
}
