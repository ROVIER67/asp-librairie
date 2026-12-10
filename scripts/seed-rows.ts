// Lignes de la base (format SQL, snake_case) dérivées de src/lib/data/seed-data.ts.
// Utilisé par generate-seed-sql.ts (fichier seed.sql) et seed-supabase.ts (chargement direct).
import { buildSeed } from '../src/lib/data/seed-data'

export type Row = Record<string, unknown>

export function seedRows() {
  const s = buildSeed()
  return {
    seed: s,
    tracks: s.tracks.map((t) => ({ id: t.id, slug: t.slug, kind: t.kind, level: t.level, series: t.series, name_fr: t.nameFr, name_en: t.nameEn, description_fr: t.descriptionFr, next_session_date: t.nextSessionDate, position: t.position })),
    subjects: s.subjects.map((x) => ({ id: x.id, slug: x.slug, name_fr: x.nameFr, name_en: x.nameEn, icon: x.icon, uses_math: x.usesMath })),
    track_subjects: s.trackSubjects.map((x) => ({ track_id: x.trackId, subject_id: x.subjectId, coefficient: x.coefficient, position: x.position })),
    chapters: s.chapters.map((c) => ({ id: c.id, subject_id: c.subjectId, slug: c.slug, name_fr: c.nameFr, name_en: c.nameEn, position: c.position })),
    questions: s.questions.map((q) => ({ id: q.id, subject_id: q.subjectId, chapter_id: q.chapterId, type: q.type, stem_fr: q.stemFr, explanation_fr: q.explanationFr, difficulty: q.difficulty, source_label: q.sourceLabel, is_free: q.isFree, status: q.status })),
    question_options: s.questions.flatMap((q) => q.options.map((o) => ({ id: o.id, question_id: q.id, position: o.position, text_fr: o.textFr, is_correct: o.isCorrect }))),
    question_tracks: s.questionTracks.map((x) => ({ question_id: x.questionId, track_id: x.trackId })),
    exam_papers: s.papers.map((p) => ({ id: p.id, track_id: p.trackId, subject_id: p.subjectId, title_fr: p.titleFr, title_en: p.titleEn, duration_minutes: p.durationMinutes, points_correct: p.pointsCorrect, points_wrong: p.pointsWrong, points_blank: p.pointsBlank, is_free: p.isFree, status: 'published', position: p.position })),
    exam_paper_questions: s.paperQuestions.map((x) => ({ paper_id: x.paperId, question_id: x.questionId, position: x.position })),
    plans: s.plans.map((p) => ({ id: p.id, code: p.code, name_fr: p.nameFr, name_en: p.nameEn, description_fr: p.descriptionFr, price_xaf: p.priceXaf, duration_days: p.durationDays, fixed_end_date: p.fixedEndDate, track_id: p.trackId, is_highlighted: p.isHighlighted, position: p.position, is_active: p.isActive !== false })),
  }
}
