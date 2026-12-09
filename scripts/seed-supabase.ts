// Charge (ou met à jour) le catalogue et la banque de questions dans Supabase.
// Idempotent : peut être lancé à chaque déploiement (commande « pre-deploy » sur Railway).
// Usage : NEXT_PUBLIC_SUPABASE_URL=… SUPABASE_SERVICE_ROLE_KEY=… npm run seed:supabase
import { createClient } from '@supabase/supabase-js'
import { seedRows, type Row } from './seed-rows'

const url = process.env.NEXT_PUBLIC_SUPABASE_URL
const key = process.env.SUPABASE_SERVICE_ROLE_KEY
if (!url || !key || process.env.DATA_BACKEND === 'memory') {
  console.log('[seed] Supabase non configuré (ou DATA_BACKEND=memory) : rien à charger.')
  process.exit(0)
}
const db = createClient(url, key, { auth: { persistSession: false, autoRefreshToken: false } })
const chunks = <T,>(a: T[], n: number) => Array.from({ length: Math.ceil(a.length / n) }, (_, i) => a.slice(i * n, i * n + n))

async function upsert(table: string, rows: Row[], onConflict?: string) {
  for (const part of chunks(rows, 500)) {
    const { error } = await db.from(table).upsert(part, onConflict ? { onConflict } : undefined)
    if (error) throw new Error(`${table} : ${error.message}`)
  }
  console.log(`[seed] ${table} : ${rows.length}`)
}

/** Remplace les lignes d'une table de liaison pour les parents donnés (positions qui changent). */
async function replace(table: string, parentCol: string, parentIds: string[], rows: Row[]) {
  for (const ids of chunks(parentIds, 100)) {
    const { error } = await db.from(table).delete().in(parentCol, ids)
    if (error) throw new Error(`${table} (suppression) : ${error.message}`)
  }
  await upsert(table, rows)
}

async function main() {
  const r = seedRows()
  await upsert('tracks', r.tracks)
  await upsert('subjects', r.subjects)
  await upsert('track_subjects', r.track_subjects)
  await upsert('chapters', r.chapters)
  await upsert('questions', r.questions)
  await replace('question_options', 'question_id', r.questions.map((q) => q.id as string), r.question_options)
  await replace('question_tracks', 'question_id', r.questions.map((q) => q.id as string), r.question_tracks)
  await upsert('exam_papers', r.exam_papers)
  await replace('exam_paper_questions', 'paper_id', r.exam_papers.map((p) => p.id as string), r.exam_paper_questions)
  await upsert('plans', r.plans, 'code')
  console.log('[seed] Terminé.')
}

main().catch((e) => { console.error('[seed] ÉCHEC :', e.message); process.exit(1) })
