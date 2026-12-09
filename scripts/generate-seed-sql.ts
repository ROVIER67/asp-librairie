// Génère supabase/seed.sql à partir de src/lib/data/seed-data.ts
// Usage : npm run seed:sql   puis   supabase db reset   (ou coller dans l'éditeur SQL)
import { writeFileSync } from 'node:fs'
import { seedRows } from './seed-rows'

const r = seedRows()
const s = r.seed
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
  insert('tracks', r.tracks),
  insert('subjects', r.subjects),
  insert('track_subjects', r.track_subjects),
  insert('chapters', r.chapters),
  insert('questions', r.questions),
  insert('question_options', r.question_options),
  insert('question_tracks', r.question_tracks),
  insert('exam_papers', r.exam_papers),
  insert('exam_paper_questions', r.exam_paper_questions),
  insert('plans', r.plans),
  'commit;',
].join('\n')

writeFileSync(new URL('../supabase/seed.sql', import.meta.url), out)
console.log(`seed.sql : ${s.tracks.length} examens, ${s.questions.length} questions, ${s.papers.length} épreuves, ${s.plans.length} offres`)
