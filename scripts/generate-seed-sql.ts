// Génère supabase/seed.sql à partir de src/lib/data/seed-data.ts
// Usage : npm run seed:sql   puis   supabase db reset   (ou coller dans l'éditeur SQL)
import { writeFileSync } from 'node:fs'
import { buildSeed } from '../src/lib/data/seed-data'

const s = buildSeed()
const lit = (v: unknown): string => {
  if (v === null || v === undefined) return 'null'
  if (typeof v === 'number') return String(v)
  if (typeof v === 'boolean') return v ? 'true' : 'false'
  return `'${String(v).replace(/'/g, "''")}'`
}
const insert = (table: string, rows: Record<string, unknown>[]) =>
  rows.length
    ? `insert into ${table} (${Object.keys(rows[0]).join(', ')}) values\n${rows.map((r) => `  (${Object.values(r).map(lit).join(', ')})`).join(',\n')}\non conflict do nothing;\n`
    : ''

const out = [
  '-- Généré par scripts/generate-seed-sql.ts : NE PAS MODIFIER À LA MAIN.',
  '-- Données de TEST, à remplacer par la vraie banque de questions.',
  'begin;',
  insert('tracks', s.tracks.map((t) => ({ id: t.id, slug: t.slug, kind: t.kind, level: t.level, series: t.series, name_fr: t.nameFr, name_en: t.nameEn, description_fr: t.descriptionFr, next_session_date: t.nextSessionDate, position: t.position }))),
  insert('subjects', s.subjects.map((x) => ({ id: x.id, slug: x.slug, name_fr: x.nameFr, name_en: x.nameEn, icon: x.icon, uses_math: x.usesMath }))),
  insert('track_subjects', s.trackSubjects.map((x) => ({ track_id: x.trackId, subject_id: x.subjectId, coefficient: x.coefficient, position: x.position }))),
  insert('chapters', s.chapters.map((c) => ({ id: c.id, subject_id: c.subjectId, slug: c.slug, name_fr: c.nameFr, name_en: c.nameEn, position: c.position }))),
  insert('questions', s.questions.map((q) => ({ id: q.id, subject_id: q.subjectId, chapter_id: q.chapterId, type: q.type, stem_fr: q.stemFr, explanation_fr: q.explanationFr, difficulty: q.difficulty, source_label: q.sourceLabel, is_free: q.isFree, status: q.status }))),
  insert('question_options', s.questions.flatMap((q) => q.options.map((o) => ({ id: o.id, question_id: q.id, position: o.position, text_fr: o.textFr, is_correct: o.isCorrect })))),
  insert('question_tracks', s.questionTracks.map((x) => ({ question_id: x.questionId, track_id: x.trackId }))),
  insert('exam_papers', s.papers.map((p) => ({ id: p.id, track_id: p.trackId, subject_id: p.subjectId, title_fr: p.titleFr, title_en: p.titleEn, duration_minutes: p.durationMinutes, points_correct: p.pointsCorrect, points_wrong: p.pointsWrong, points_blank: p.pointsBlank, is_free: p.isFree, status: 'published', position: p.position }))),
  insert('exam_paper_questions', s.paperQuestions.map((x) => ({ paper_id: x.paperId, question_id: x.questionId, position: x.position }))),
  insert('plans', s.plans.map((p) => ({ id: p.id, code: p.code, name_fr: p.nameFr, name_en: p.nameEn, description_fr: p.descriptionFr, price_xaf: p.priceXaf, duration_days: p.durationDays, fixed_end_date: p.fixedEndDate, track_id: p.trackId, is_highlighted: p.isHighlighted, position: p.position }))),
  'commit;',
].join('\n')

writeFileSync(new URL('../supabase/seed.sql', import.meta.url), out)
console.log(`seed.sql : ${s.tracks.length} examens, ${s.questions.length} questions, ${s.papers.length} épreuves, ${s.plans.length} offres`)
