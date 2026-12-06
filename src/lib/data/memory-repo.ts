// =====================================================================
// Implémentation EN MÉMOIRE (mode démo). Les données sont perdues au
// redémarrage du serveur. Ne pas utiliser en production.
// =====================================================================
import 'server-only'
import { randomUUID } from 'node:crypto'
import { buildSeed, type Seed } from './seed-data'
import { computePassWindow, type AttemptCompletion, type NewAttempt, type NewPayment, type QuestionFilter, type Repo } from './repo'
import type { Attempt, AttemptAnswer, ChapterStat, Payment, Profile, SubjectScore, UserPass, UserDevice, UserSession } from '../types'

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
  passes: UserPass[]
  devices: UserDevice[]
  sessions: Map<string, UserSession>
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
  async listPlans() { return clone(this.s.seed.plans.sort((a, b) => a.position - b.position)) }
  async getPlan(id: string) { return clone(this.s.seed.plans.find((p) => p.id === id) ?? null) }
  async countPublishedQuestions() { return this.s.seed.questions.length }

  // ---------- Contenu ----------
  async listCandidateQuestionIds(f: QuestionFilter) {
    const inTrack = new Set(this.s.seed.questionTracks.filter((x) => x.trackId === f.trackId).map((x) => x.questionId))
    return this.s.seed.questions
      .filter((q) => inTrack.has(q.id)
        && (!f.subjectId || q.subjectId === f.subjectId)
        && (!f.chapterId || q.chapterId === f.chapterId)
        && (!f.freeOnly || q.isFree))
      .map((q) => q.id)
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
}

let instance: MemoryRepo | null = null
export function getMemoryRepo(): Repo {
  instance ??= new MemoryRepo()
  return instance
}
