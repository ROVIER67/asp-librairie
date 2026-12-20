// =====================================================================
// DONNÉES DE TEST (source unique)
// ---------------------------------------------------------------------
// • Utilisées telles quelles par le mode démo (DATA_BACKEND=memory).
// • Converties en SQL par `npm run seed:sql` → supabase/seed.sql.
//
// ➜ À REMPLACER par ta vraie banque de questions. Les coefficients et les
//   dates de session ci-dessous sont INDICATIFS : vérifie-les auprès de
//   l'Office du Baccalauréat du Cameroun (OBC) et du MINESEC.
// =====================================================================
import { createHash } from 'node:crypto'
import type { Chapter, ExamPaper, FullQuestion, Plan, Subject, Track } from '../types'
import { QUESTIONS } from './questions'
import type { Classe, QDef, Serie } from './questions/types'

/** UUID stable dérivé d'une clé (mêmes identifiants en démo et dans seed.sql). */
export function stableId(key: string): string {
  const h = createHash('sha1').update('rtem:' + key).digest('hex')
  return `${h.slice(0, 8)}-${h.slice(8, 12)}-5${h.slice(13, 16)}-a${h.slice(17, 20)}-${h.slice(20, 32)}`
}

/** Permutation déterministe de 0..n-1, dérivée d'une graine. */
export function shuffledOrder(n: number, seed: string): number[] {
  return Array.from({ length: n }, (_, i) => i).sort((a, b) => stableId(`${seed}:${a}`).localeCompare(stableId(`${seed}:${b}`)))
}

// ---------- Examens et concours ----------
type TrackDef = Omit<Track, 'id' | 'position' | 'nameEn' | 'descriptionEn'> & {
  nameEn: string
  subjects: [slug: string, coefficient: number][]
  /** Programme couvert : classe + série (null = sans série, ex. BEPC). */
  programme: [Classe, Serie | null][]
}

const TRACKS: TrackDef[] = [
  { slug: 'bepc', kind: 'exam', level: 'BEPC', series: null, nameFr: 'BEPC', nameEn: 'BEPC', descriptionFr: 'Brevet d’études du premier cycle (classe de 3e)', nextSessionDate: '2027-05-31',
    programme: [['3e', null]],
    subjects: [['mathematiques', 4], ['francais', 4], ['anglais', 3], ['histoire-geographie', 2], ['svt', 2], ['physique', 1], ['chimie', 1], ['informatique', 2], ['espagnol', 2], ['allemand', 2]] },
  { slug: 'seconde-c', kind: 'exam', level: 'SECONDE', series: 'C', nameFr: 'Seconde C (bonus)', nameEn: 'Form 5 C (bonus)', descriptionFr: 'Bonus : épreuves de séquence de la classe de Seconde C, avec corrigés', nextSessionDate: null,
    programme: [],
    subjects: [] },
  { slug: 'probatoire-c', kind: 'exam', level: 'PROBATOIRE', series: 'C', nameFr: 'Probatoire C', nameEn: 'Probatoire C', descriptionFr: 'Classe de Première C (mathématiques et sciences physiques)', nextSessionDate: '2027-06-01',
    programme: [['1re', 'C']],
    subjects: [['mathematiques', 5], ['physique', 4], ['chimie', 2], ['svt', 2], ['francais', 2], ['anglais', 2], ['histoire-geographie', 2], ['informatique', 2]] },
  { slug: 'probatoire-d', kind: 'exam', level: 'PROBATOIRE', series: 'D', nameFr: 'Probatoire D', nameEn: 'Probatoire D', descriptionFr: 'Classe de Première D (mathématiques et sciences de la vie)', nextSessionDate: '2027-06-01',
    programme: [['1re', 'D']],
    subjects: [['mathematiques', 4], ['physique', 2], ['chimie', 2], ['svt', 4], ['francais', 2], ['anglais', 2], ['histoire-geographie', 2], ['informatique', 2]] },
  { slug: 'probatoire-a4', kind: 'exam', level: 'PROBATOIRE', series: 'A4', nameFr: 'Probatoire A4', nameEn: 'Probatoire A4', descriptionFr: 'Classe de Première A4 : lettres, langues et sciences humaines', nextSessionDate: '2027-06-01',
    programme: [['1re', 'A']],
    // Matières d'entraînement limitées à celles qui ont assez de questions pour la Première A.
    subjects: [['francais', 4], ['anglais', 3], ['histoire-geographie', 2], ['informatique', 2]] },
  { slug: 'bac-c', kind: 'exam', level: 'BAC', series: 'C', nameFr: 'Baccalauréat C', nameEn: 'Baccalauréat C', descriptionFr: 'Terminale C : mathématiques et sciences physiques', nextSessionDate: '2027-06-08',
    programme: [['Tle', 'C']],
    subjects: [['mathematiques', 7], ['physique', 4], ['chimie', 2], ['svt', 2], ['francais', 2], ['philosophie', 2], ['anglais', 2], ['histoire-geographie', 2], ['informatique', 2]] },
  { slug: 'bac-d', kind: 'exam', level: 'BAC', series: 'D', nameFr: 'Baccalauréat D', nameEn: 'Baccalauréat D', descriptionFr: 'Terminale D : mathématiques et sciences de la vie et de la Terre', nextSessionDate: '2027-06-08',
    programme: [['Tle', 'D']],
    subjects: [['mathematiques', 4], ['physique', 2], ['chimie', 2], ['svt', 5], ['francais', 2], ['philosophie', 2], ['anglais', 2], ['histoire-geographie', 2], ['informatique', 2]] },
  { slug: 'bac-a4', kind: 'exam', level: 'BAC', series: 'A4', nameFr: 'Baccalauréat A4', nameEn: 'Baccalauréat A4', descriptionFr: 'Terminale A4 : lettres, philosophie et langues', nextSessionDate: '2027-06-08',
    programme: [['Tle', 'A']],
    subjects: [['philosophie', 4], ['francais', 4], ['anglais', 3], ['histoire-geographie', 2], ['mathematiques', 2], ['informatique', 2], ['espagnol', 2], ['allemand', 2]] },
  { slug: 'concours-enam', kind: 'contest', level: 'CONCOURS', series: null, nameFr: 'Concours ENAM', nameEn: 'ENAM entrance exam', descriptionFr: 'École nationale d’administration et de magistrature', nextSessionDate: null,
    programme: [['Tle', 'A'], ['Tle', 'C'], ['Tle', 'D']],
    subjects: [['culture-generale', 3], ['francais', 2]] },
  { slug: 'concours-polytechnique', kind: 'contest', level: 'CONCOURS', series: null, nameFr: 'Concours Polytechnique', nameEn: 'Polytechnique entrance exam', descriptionFr: 'École nationale supérieure polytechnique (cycle ingénieur)', nextSessionDate: null,
    programme: [['Tle', 'C'], ['1re', 'C']],
    subjects: [['mathematiques', 3], ['physique', 2], ['chimie', 1]] },
  { slug: 'concours-medecine', kind: 'contest', level: 'CONCOURS', series: null, nameFr: 'Concours Médecine', nameEn: 'Medicine entrance exam', descriptionFr: 'Facultés de médecine et des sciences biomédicales', nextSessionDate: null,
    programme: [['Tle', 'D'], ['Tle', 'C'], ['1re', 'D']],
    subjects: [['svt', 3], ['physique', 2], ['chimie', 2]] },
  { slug: 'concours-ens', kind: 'contest', level: 'CONCOURS', series: null, nameFr: 'Concours ENS', nameEn: 'ENS entrance exam', descriptionFr: 'École normale supérieure (filières scientifiques)', nextSessionDate: null,
    programme: [['Tle', 'C'], ['Tle', 'D']],
    subjects: [['mathematiques', 2], ['physique', 2], ['culture-generale', 1], ['francais', 1]] },
]

// ---------- Matières et chapitres ----------
const SUBJECTS: { slug: string; nameFr: string; nameEn: string; icon: string; usesMath: boolean; chapters: [string, string, string][] }[] = [
  { slug: 'mathematiques', nameFr: 'Mathématiques', nameEn: 'Mathematics', icon: '📐', usesMath: true, chapters: [
    ['calcul-algebre', 'Calcul et algèbre', 'Algebra'],
    ['analyse', 'Analyse : dérivées, limites, intégrales', 'Calculus'],
    ['complexes', 'Nombres complexes', 'Complex numbers'],
    ['suites-probas', 'Suites et probabilités', 'Sequences & probability'],
    ['geometrie', 'Géométrie', 'Geometry'] ] },
  { slug: 'physique', nameFr: 'Physique', nameEn: 'Physics', icon: '⚡', usesMath: true, chapters: [
    ['mecanique', 'Mécanique', 'Mechanics'],
    ['electricite', 'Électricité', 'Electricity'],
    ['ondes', 'Ondes et oscillations', 'Waves & oscillations'],
    ['optique', 'Optique', 'Optics'],
    ['nucleaire', 'Physique nucléaire', 'Nuclear physics'] ] },
  { slug: 'chimie', nameFr: 'Chimie', nameEn: 'Chemistry', icon: '🧪', usesMath: true, chapters: [
    ['acides-bases', 'Acides et bases', 'Acids & bases'],
    ['chimie-organique', 'Chimie organique', 'Organic chemistry'],
    ['atome-mole', 'Atome et quantité de matière', 'Atom & mole'],
    ['oxydoreduction', 'Oxydoréduction', 'Redox reactions'] ] },
  { slug: 'svt', nameFr: 'SVT', nameEn: 'Biology', icon: '🧬', usesMath: false, chapters: [
    ['cellule', 'La cellule', 'The cell'],
    ['genetique', 'Génétique', 'Genetics'],
    ['physiologie-sante', 'Physiologie et santé', 'Physiology & health'],
    ['ecologie-geologie', 'Écologie et géologie', 'Ecology & geology'] ] },
  { slug: 'francais', nameFr: 'Français', nameEn: 'French', icon: '📖', usesMath: false, chapters: [
    ['figures-de-style', 'Figures de style', 'Figures of speech'],
    ['grammaire', 'Grammaire et conjugaison', 'Grammar'],
    ['litterature', 'Littérature africaine', 'African literature'],
    ['methodologie', 'Genres et méthodologie', 'Genres & method'] ] },
  { slug: 'culture-generale', nameFr: 'Culture générale', nameEn: 'General knowledge', icon: '🌍', usesMath: false, chapters: [
    ['histoire-cameroun', 'Histoire du Cameroun', 'History of Cameroon'],
    ['geographie-cameroun', 'Géographie du Cameroun', 'Geography of Cameroon'],
    ['institutions-economie', 'Institutions et économie', 'Institutions & economy'],
    ['afrique-monde', 'Afrique et monde', 'Africa & the world'] ] },
  { slug: 'philosophie', nameFr: 'Philosophie', nameEn: 'Philosophy', icon: '🤔', usesMath: false, chapters: [
    ['notions', 'Notions et grands auteurs', 'Key concepts & thinkers'],
    ['philosophie-africaine', 'Philosophie africaine', 'African philosophy'],
    ['epistemologie', 'Science et épistémologie', 'Philosophy of science'],
    ['methode-philo', 'Dissertation et commentaire', 'Essay & text analysis'] ] },
  { slug: 'anglais', nameFr: 'Anglais', nameEn: 'English', icon: '🔤', usesMath: false, chapters: [
    ['tenses', 'Temps et conjugaison', 'Tenses'],
    ['grammar', 'Grammaire', 'Grammar'],
    ['vocabulary', 'Vocabulaire', 'Vocabulary'],
    ['functions', 'Situations de communication', 'Language functions'] ] },
  { slug: 'histoire-geographie', nameFr: 'Histoire-Géographie et ECM', nameEn: 'History, Geography & Civics', icon: '🗺️', usesMath: false, chapters: [
    ['histoire', 'Histoire', 'History'],
    ['geographie', 'Géographie', 'Geography'],
    ['ecm', 'Éducation à la citoyenneté (ECM)', 'Civic education'] ] },
  { slug: 'informatique', nameFr: 'Informatique', nameEn: 'Computer science', icon: '💻', usesMath: false, chapters: [
    ['materiel-logiciel', 'Matériel, logiciels et codage', 'Hardware, software & encoding'],
    ['bureautique', 'Bureautique : texte et tableur', 'Office software'],
    ['reseaux-internet', 'Réseaux, Internet et sécurité', 'Networks, Internet & security'],
    ['algorithmique', 'Algorithmique et programmation', 'Algorithms & programming'],
    ['bases-de-donnees', 'Bases de données', 'Databases'] ] },
  // Langues vivantes 2 : l'élève choisit l'une des deux.
  { slug: 'espagnol', nameFr: 'Espagnol (LV2)', nameEn: 'Spanish (2nd language)', icon: '🗣️', usesMath: false, chapters: [
    ['conjugaison', 'Conjugaison', 'Verbs'],
    ['grammaire', 'Grammaire', 'Grammar'],
    ['vocabulaire', 'Vocabulaire', 'Vocabulary'],
    ['civilisation', 'Civilisation hispanique', 'Hispanic culture'] ] },
  { slug: 'allemand', nameFr: 'Allemand (LV2)', nameEn: 'German (2nd language)', icon: '💬', usesMath: false, chapters: [
    ['conjugaison', 'Conjugaison', 'Verbs'],
    ['grammaire', 'Grammaire', 'Grammar'],
    ['vocabulaire', 'Vocabulaire', 'Vocabulary'],
    ['civilisation', 'Civilisation germanophone', 'German-speaking culture'] ] },
]

// ---------- Questions : voir ./questions/ (un fichier par matière) ----------
const Q = QUESTIONS


const SCIENCES = ['mathematiques', 'physique', 'chimie', 'svt']

/** Séries d'une question (valeur par défaut selon la matière). */
export function questionSeries(q: QDef): Serie[] {
  return q.series ?? (SCIENCES.includes(q.subject) ? ['C', 'D'] : ['A', 'C', 'D'])
}

/** Le programme d'un examen couvre-t-il cette question ? */
export function coversQuestion(programme: [Classe, Serie | null][], q: QDef): boolean {
  return programme.some(([classe, serie]) => q.classes.includes(classe) && (serie === null || questionSeries(q).includes(serie)))
}

export const TRACK_PROGRAMMES: Record<string, [Classe, Serie | null][]> = Object.fromEntries(TRACKS.map((t) => [t.slug, t.programme]))

// ---------- Offres ----------
const PLANS: Omit<Plan, 'id'>[] = [
  // Depuis le 11 déc. 2026 (décision de Rovier) : un pass PAR SÉRIE, 2500 FCFA payés une fois (2000 jusqu’au 20 déc. 2026), jusqu'au 31 août 2027.
  // L'élève choisit sa série et ne voit que les contenus de cette série.
  // Pas de pass Seconde C : c'est un bonus ouvert à tout abonné.
  ...TRACKS.filter((t) => t.level !== 'SECONDE').map((t, i): Omit<Plan, 'id'> => ({
    code: `PASS_2027_${t.slug.toUpperCase().replace(/-/g, '_')}`, nameFr: `Pass 2027 — ${t.nameFr}`, nameEn: `2027 pass — ${t.nameEn}`,
    descriptionFr: 'Accès aux sujets et corrections jusqu’au 31 août 2027',
    priceXaf: 2500, durationDays: null, fixedEndDate: '2027-08-31', trackId: stableId('track:' + t.slug), isHighlighted: false, position: 1 + i,
  })),
  // Pass « tout compris » du 10 déc. 2026, retiré de la vente le 11 déc. (gardé pour un éventuel pass déjà acheté).
  { code: 'ILLIMITE_2027', nameFr: 'Pass Illimité 2027', nameEn: 'Unlimited 2027 pass', descriptionFr: 'Un seul paiement : accès à tout (QCM, épreuves blanches, épreuves de séquence et leurs corrigés, tous les examens) jusqu’à la fin des examens 2027', priceXaf: 2000, durationDays: null, fixedEndDate: '2027-08-31', trackId: null, isHighlighted: false, position: 10, isActive: false },
  // Anciennes offres, retirées de la vente : gardées pour les pass déjà achetés.
  { code: 'WEEK', nameFr: 'Pass Semaine', nameEn: 'Weekly pass', descriptionFr: 'Idéal pour tester ou réviser un chapitre', priceXaf: 500, durationDays: 7, fixedEndDate: null, trackId: null, isHighlighted: false, position: 11, isActive: false },
  { code: 'MONTH', nameFr: 'Pass Mois', nameEn: 'Monthly pass', descriptionFr: 'Le plus choisi pour progresser régulièrement', priceXaf: 2000, durationDays: 30, fixedEndDate: null, trackId: null, isHighlighted: false, position: 12, isActive: false },
  { code: 'SESSION_2027', nameFr: 'Pass Session 2027', nameEn: '2027 session pass', descriptionFr: 'Accès illimité jusqu’à la fin des examens 2027', priceXaf: 8000, durationDays: null, fixedEndDate: '2027-07-31', trackId: null, isHighlighted: false, position: 13, isActive: false },
]

// =====================================================================
// Construction des entités normalisées (avec identifiants)
// =====================================================================
export interface SeedQuestion extends FullQuestion {
  status: 'published'
}

export interface Seed {
  tracks: Track[]
  subjects: Subject[]
  trackSubjects: { trackId: string; subjectId: string; coefficient: number; position: number }[]
  chapters: Chapter[]
  questions: SeedQuestion[]
  questionTracks: { questionId: string; trackId: string }[]
  papers: ExamPaper[]
  paperQuestions: { paperId: string; questionId: string; position: number }[]
  plans: Plan[]
}

export function buildSeed(): Seed {
  const subjects: Subject[] = SUBJECTS.map((s) => ({
    id: stableId('subject:' + s.slug), slug: s.slug, nameFr: s.nameFr, nameEn: s.nameEn, icon: s.icon, usesMath: s.usesMath,
  }))
  const subjectId = (slug: string) => stableId('subject:' + slug)

  const chapters: Chapter[] = SUBJECTS.flatMap((s) =>
    s.chapters.map(([slug, nameFr, nameEn], i) => ({
      id: stableId(`chapter:${s.slug}:${slug}`), subjectId: subjectId(s.slug), slug, nameFr, nameEn, position: i,
    })),
  )

  const tracks: Track[] = TRACKS.map(({ subjects: _s, programme: _p, ...t }, i) => ({ ...t, id: stableId('track:' + t.slug), position: i, descriptionEn: null }))
  const trackSubjects = TRACKS.flatMap((t) =>
    t.subjects.map(([slug, coefficient], i) => ({ trackId: stableId('track:' + t.slug), subjectId: subjectId(slug), coefficient, position: i })),
  )

  const questions: SeedQuestion[] = Q.map((q, qi) => {
    const id = stableId(`question:${q.subject}:${q.stem}`)
    return {
      id,
      subjectId: subjectId(q.subject),
      chapterId: stableId(`chapter:${q.subject}:${q.chapter}`),
      type: q.correct.length > 1 ? 'multiple' : 'single',
      stemFr: q.stem,
      stemEn: null,
      mediaUrl: null,
      difficulty: q.difficulty ?? 2,
      sourceLabel: q.source ?? 'Inédit ReussirTonExamenMax',
      explanationFr: q.explanation,
      explanationEn: null,
      isFree: q.free ?? false,
      status: 'published',
      // Les propositions sont MÉLANGÉES (de façon reproductible) : l'auteur peut écrire
      // la bonne réponse en premier, elle ne sera pas toujours en position A.
      options: shuffledOrder(q.options.length, id).map((orig, pos) => ({
        id: stableId(`option:${id}:${orig}`), position: pos, textFr: q.options[orig], textEn: null, isCorrect: q.correct.includes(orig),
      })),
    }
  })

  // Rattachement question → examens : la matière doit être au programme de l'examen,
  // et la classe/série de la question doit correspondre au programme couvert.
  const questionTracks: Seed['questionTracks'] = []
  Q.forEach((q, qi) => {
    for (const t of TRACKS) {
      if (t.subjects.some(([s]) => s === q.subject) && coversQuestion(t.programme, q)) {
        questionTracks.push({ questionId: questions[qi].id, trackId: stableId('track:' + t.slug) })
      }
    }
  })

  // Épreuves : 1 mini-test gratuit + des épreuves blanches de 20 questions par (examen, matière).
  const papers: ExamPaper[] = []
  const paperQuestions: Seed['paperQuestions'] = []
  for (const t of TRACKS) {
    const trackId = stableId('track:' + t.slug)
    const isContest = t.kind === 'contest'
    t.subjects.forEach(([slug], si) => {
      const sId = subjectId(slug)
      const eligible = questions.filter((q) => q.subjectId === sId && questionTracks.some((x) => x.questionId === q.id && x.trackId === trackId))
      if (eligible.length < 4) return
      const subjectName = SUBJECTS.find((s) => s.slug === slug)!.nameFr
      const nameFr = subjectName
      const nameEn = SUBJECTS.find((s) => s.slug === slug)!.nameEn
      // Ordre « mélangé » mais stable (mêmes épreuves à chaque génération)
      const mixed = [...eligible].sort((a, b) => stableId(a.id).localeCompare(stableId(b.id)))
      const defs = [
        { key: 'mini', titleFr: `Mini-test gratuit : ${nameFr}`, titleEn: `Free mini-test: ${nameEn}`, isFree: true, qs: (eligible.filter((q) => q.isFree).length >= 5 ? eligible.filter((q) => q.isFree) : eligible).slice(0, 5), minutesPerQ: 1.5 },
      ]
      const PAPER_SIZE = 20
      for (let k = 0; k * PAPER_SIZE < mixed.length; k++) {
        const qs = mixed.slice(k * PAPER_SIZE, (k + 1) * PAPER_SIZE)
        if (k > 0 && qs.length < 8) break // pas d'épreuve trop courte
        defs.push({ key: k ? `blanc${k + 1}` : 'blanc', titleFr: `Épreuve blanche n°${k + 1} : ${nameFr}`, titleEn: `Mock exam #${k + 1}: ${nameEn}`, isFree: false, qs, minutesPerQ: isContest ? 1.5 : 2 })
      }
      defs.forEach((d, di) => {
        const id = stableId(`paper:${t.slug}:${slug}:${d.key}`)
        papers.push({
          id, trackId, subjectId: sId, titleFr: d.titleFr, titleEn: d.titleEn,
          durationMinutes: Math.max(5, Math.ceil(d.qs.length * d.minutesPerQ)),
          pointsCorrect: 1, pointsWrong: isContest ? -0.25 : 0, pointsBlank: 0,
          isFree: d.isFree, questionCount: d.qs.length, position: si * 10 + di,
        })
        d.qs.forEach((q, position) => paperQuestions.push({ paperId: id, questionId: q.id, position }))
      })
    })
  }

  const plans: Plan[] = PLANS.map((p) => ({ ...p, id: stableId('plan:' + p.code) }))

  return { tracks, subjects, trackSubjects, chapters, questions, questionTracks, papers, paperQuestions, plans }
}

/** Noms affichés des matières et des examens (export Excel des sujets). */
export const SUBJECT_NAMES: Record<string, string> = Object.fromEntries(SUBJECTS.map((s) => [s.slug, s.nameFr]))
export const TRACK_NAMES: Record<string, string> = Object.fromEntries(TRACKS.map((t) => [t.slug, t.nameFr]))
