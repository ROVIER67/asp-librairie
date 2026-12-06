// Écran de test : les questions sont préparées côté serveur (HTML + formules),
// SANS les bonnes réponses, puis confiées au composant client ExamRunner.
import { notFound, redirect } from 'next/navigation'
import { getRepo } from '@/lib/data/repo'
import { getCurrentUser } from '@/lib/auth/session'
import { renderPublicQuestion, renderReviewedQuestion } from '@/lib/attempts'
import { gradeQuestion } from '@/lib/scoring'
import { pick } from '@/lib/i18n'
import { resolveLocale } from '@/lib/page'
import { ExamRunner, type InitialAnswer } from '@/components/ExamRunner'

export const metadata = { title: 'Test', robots: { index: false } }

export default async function TestPage({ params }: { params: Promise<{ locale: string; id: string }> }) {
  const { locale, t } = await resolveLocale(params)
  const { id } = await params
  const user = await getCurrentUser()
  if (!user) redirect(`/${locale}/connexion?next=/${locale}/test/${id}`)

  const repo = await getRepo()
  const attempt = await repo.getAttempt(id)
  if (!attempt || attempt.userId !== user.id) notFound()
  if (attempt.status !== 'in_progress') redirect(`/${locale}/resultats/${id}`)

  const [questions, answers, paper, subject] = await Promise.all([
    repo.getQuestions(attempt.questionIds),
    repo.listAnswers(id),
    attempt.paperId ? repo.getPaper(attempt.paperId) : Promise.resolve(null),
    attempt.subjectId ? repo.getSubject(attempt.subjectId) : Promise.resolve(null),
  ])

  // Réponses déjà enregistrées (reprise) ; en entraînement, les questions déjà
  // vérifiées sont renvoyées AVEC leur correction.
  const initial: Record<string, InitialAnswer> = {}
  for (const a of answers) {
    const q = questions.find((x) => x.id === a.questionId)
    if (!q) continue
    initial[a.questionId] = { selected: a.selectedOptionIds }
    if (attempt.mode === 'practice' && a.isCorrect !== null) {
      const r = renderReviewedQuestion(q, locale)
      initial[a.questionId].correction = { verdict: gradeQuestion(q, a.selectedOptionIds), correctOptionIds: r.correctOptionIds, explanationHtml: r.explanationHtml }
    }
  }

  const title = paper
    ? pick(locale, paper.titleFr, paper.titleEn)
    : `${subject?.icon ?? ''} ${subject ? pick(locale, subject.nameFr, subject.nameEn) : ''} · ${attempt.mode === 'practice' ? t.dashboard.modePractice : t.dashboard.modeTimed}`

  return (
    <ExamRunner
      attemptId={attempt.id}
      mode={attempt.mode}
      title={title}
      expiresAt={attempt.expiresAt}
      serverNow={Date.now()}
      questions={questions.map((q) => renderPublicQuestion(q, locale))}
      initial={initial}
    />
  )
}
