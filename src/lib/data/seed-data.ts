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

/** UUID stable dérivé d'une clé (mêmes identifiants en démo et dans seed.sql). */
export function stableId(key: string): string {
  const h = createHash('sha1').update('rtem:' + key).digest('hex')
  return `${h.slice(0, 8)}-${h.slice(8, 12)}-5${h.slice(13, 16)}-a${h.slice(17, 20)}-${h.slice(20, 32)}`
}

// ---------- Examens et concours ----------
type TrackDef = Omit<Track, 'id' | 'position' | 'nameEn' | 'descriptionEn'> & {
  nameEn: string
  subjects: [slug: string, coefficient: number][]
}

const TRACKS: TrackDef[] = [
  { slug: 'bepc', kind: 'exam', level: 'BEPC', series: null, nameFr: 'BEPC', nameEn: 'BEPC', descriptionFr: 'Brevet d’études du premier cycle (classe de 3e)', nextSessionDate: '2027-05-31',
    subjects: [['mathematiques', 4], ['francais', 4], ['svt', 2]] },
  { slug: 'probatoire-c', kind: 'exam', level: 'PROBATOIRE', series: 'C', nameFr: 'Probatoire C', nameEn: 'Probatoire C', descriptionFr: 'Classe de Première C (mathématiques et sciences physiques)', nextSessionDate: '2027-06-01',
    subjects: [['mathematiques', 5], ['physique', 4], ['chimie', 2], ['svt', 2], ['francais', 2]] },
  { slug: 'probatoire-d', kind: 'exam', level: 'PROBATOIRE', series: 'D', nameFr: 'Probatoire D', nameEn: 'Probatoire D', descriptionFr: 'Classe de Première D (mathématiques et sciences de la vie)', nextSessionDate: '2027-06-01',
    subjects: [['mathematiques', 4], ['physique', 2], ['chimie', 2], ['svt', 4], ['francais', 2]] },
  { slug: 'bac-c', kind: 'exam', level: 'BAC', series: 'C', nameFr: 'Baccalauréat C', nameEn: 'Baccalauréat C', descriptionFr: 'Terminale C : mathématiques et sciences physiques', nextSessionDate: '2027-06-08',
    subjects: [['mathematiques', 7], ['physique', 4], ['chimie', 2], ['svt', 2], ['francais', 2]] },
  { slug: 'bac-d', kind: 'exam', level: 'BAC', series: 'D', nameFr: 'Baccalauréat D', nameEn: 'Baccalauréat D', descriptionFr: 'Terminale D : mathématiques et sciences de la vie et de la Terre', nextSessionDate: '2027-06-08',
    subjects: [['mathematiques', 4], ['physique', 2], ['chimie', 2], ['svt', 5], ['francais', 2]] },
  { slug: 'bac-a4', kind: 'exam', level: 'BAC', series: 'A4', nameFr: 'Baccalauréat A4', nameEn: 'Baccalauréat A4', descriptionFr: 'Terminale littéraire', nextSessionDate: '2027-06-08',
    subjects: [['francais', 4], ['culture-generale', 3], ['mathematiques', 1]] },
  { slug: 'concours-enam', kind: 'contest', level: 'CONCOURS', series: null, nameFr: 'Concours ENAM', nameEn: 'ENAM entrance exam', descriptionFr: 'École nationale d’administration et de magistrature', nextSessionDate: null,
    subjects: [['culture-generale', 3], ['francais', 2]] },
  { slug: 'concours-polytechnique', kind: 'contest', level: 'CONCOURS', series: null, nameFr: 'Concours Polytechnique', nameEn: 'Polytechnique entrance exam', descriptionFr: 'École nationale supérieure polytechnique (cycle ingénieur)', nextSessionDate: null,
    subjects: [['mathematiques', 3], ['physique', 2], ['chimie', 1]] },
  { slug: 'concours-medecine', kind: 'contest', level: 'CONCOURS', series: null, nameFr: 'Concours Médecine', nameEn: 'Medicine entrance exam', descriptionFr: 'Facultés de médecine et des sciences biomédicales', nextSessionDate: null,
    subjects: [['svt', 3], ['physique', 2], ['chimie', 2]] },
  { slug: 'concours-ens', kind: 'contest', level: 'CONCOURS', series: null, nameFr: 'Concours ENS', nameEn: 'ENS entrance exam', descriptionFr: 'École normale supérieure (filières scientifiques)', nextSessionDate: null,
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
    ['ondes', 'Ondes et oscillations', 'Waves & oscillations'] ] },
  { slug: 'chimie', nameFr: 'Chimie', nameEn: 'Chemistry', icon: '🧪', usesMath: true, chapters: [
    ['acides-bases', 'Acides et bases', 'Acids & bases'],
    ['chimie-organique', 'Chimie organique', 'Organic chemistry'],
    ['atome-mole', 'Atome et quantité de matière', 'Atom & mole'] ] },
  { slug: 'svt', nameFr: 'SVT', nameEn: 'Biology', icon: '🧬', usesMath: false, chapters: [
    ['cellule', 'La cellule', 'The cell'],
    ['genetique', 'Génétique', 'Genetics'],
    ['physiologie-sante', 'Physiologie et santé', 'Physiology & health'] ] },
  { slug: 'francais', nameFr: 'Français', nameEn: 'French', icon: '📖', usesMath: false, chapters: [
    ['figures-de-style', 'Figures de style', 'Figures of speech'],
    ['grammaire', 'Grammaire et conjugaison', 'Grammar'],
    ['litterature', 'Littérature africaine', 'African literature'] ] },
  { slug: 'culture-generale', nameFr: 'Culture générale', nameEn: 'General knowledge', icon: '🌍', usesMath: false, chapters: [
    ['histoire-cameroun', 'Histoire du Cameroun', 'History of Cameroon'],
    ['geographie-cameroun', 'Géographie du Cameroun', 'Geography of Cameroon'],
    ['institutions-economie', 'Institutions et économie', 'Institutions & economy'] ] },
]

// ---------- Questions ----------
// level : 'college' = BEPC uniquement, 'lycee' = Probatoire/Bac/Concours, 'all' = partout.
// correct : indices (0 = A) des bonnes réponses.
interface QDef {
  subject: string
  chapter: string
  level: 'college' | 'lycee' | 'all'
  stem: string
  options: string[]
  correct: number[]
  explanation: string
  free?: boolean
  difficulty?: 1 | 2 | 3
  source?: string
}

const Q: QDef[] = [
  // ----- Mathématiques : collège -----
  { subject: 'mathematiques', chapter: 'calcul-algebre', level: 'college', free: true, difficulty: 1,
    stem: 'Résoudre l’équation $2x + 3 = 11$.', options: ['$x = 4$', '$x = 7$', '$x = 5{,}5$', '$x = -4$'], correct: [0],
    explanation: '$2x + 3 = 11 \\Rightarrow 2x = 11 - 3 = 8 \\Rightarrow x = \\dfrac{8}{2} = 4$. Vérification : $2 \\times 4 + 3 = 11$.' },
  { subject: 'mathematiques', chapter: 'calcul-algebre', level: 'college', free: true, difficulty: 1,
    stem: 'Développer $(x + 2)^2$.', options: ['$x^2 + 4$', '$x^2 + 4x + 4$', '$x^2 + 2x + 4$', '$2x + 4$'], correct: [1],
    explanation: 'Identité remarquable $(a + b)^2 = a^2 + 2ab + b^2$ avec $a = x$, $b = 2$ : $x^2 + 2 \\times x \\times 2 + 2^2 = x^2 + 4x + 4$. L’erreur fréquente est d’oublier le double produit $4x$.' },
  { subject: 'mathematiques', chapter: 'calcul-algebre', level: 'college', difficulty: 1,
    stem: 'Quel est le PGCD de 12 et 18 ?', options: ['2', '3', '6', '36'], correct: [2],
    explanation: 'Diviseurs de 12 : 1, 2, 3, 4, 6, 12. Diviseurs de 18 : 1, 2, 3, 6, 9, 18. Le plus grand diviseur commun est 6. (36 est le PPCM.)' },
  { subject: 'mathematiques', chapter: 'geometrie', level: 'college', free: true, difficulty: 1,
    stem: 'Un triangle ABC est rectangle en A avec $AB = 6$ cm et $AC = 8$ cm. Combien mesure $BC$ ?', options: ['10 cm', '14 cm', '12 cm', '$\\sqrt{28}$ cm'], correct: [0],
    explanation: 'Théorème de Pythagore : $BC^2 = AB^2 + AC^2 = 36 + 64 = 100$, donc $BC = \\sqrt{100} = 10$ cm.' },
  { subject: 'mathematiques', chapter: 'geometrie', level: 'college', difficulty: 2,
    stem: 'Quelle est l’aire d’un disque de rayon 3 cm ?', options: ['$6\\pi$ cm²', '$9\\pi$ cm²', '$3\\pi$ cm²', '$18\\pi$ cm²'], correct: [1],
    explanation: 'Aire d’un disque : $\\mathcal{A} = \\pi r^2 = \\pi \\times 3^2 = 9\\pi$ cm². $6\\pi$ cm est le périmètre $2\\pi r$, à ne pas confondre.' },
  // ----- Mathématiques : lycée -----
  { subject: 'mathematiques', chapter: 'analyse', level: 'lycee', free: true, difficulty: 2, source: 'Type Bac D',
    stem: 'Soit $f(x) = x^2 \\ln x$ sur $]0 ; +\\infty[$. Que vaut $f\'(x)$ ?', options: ['$2x \\ln x$', '$2x \\ln x + x$', '$\\dfrac{2x}{x}$', '$x + \\ln x$'], correct: [1],
    explanation: 'Dérivée d’un produit $(uv)\' = u\'v + uv\'$ avec $u = x^2$, $v = \\ln x$ : $f\'(x) = 2x \\ln x + x^2 \\times \\dfrac{1}{x} = 2x \\ln x + x$.' },
  { subject: 'mathematiques', chapter: 'analyse', level: 'lycee', free: true, difficulty: 2,
    stem: 'Que vaut $\\displaystyle\\lim_{x \\to +\\infty} \\frac{\\ln x}{x}$ ?', options: ['$+\\infty$', '$1$', '$0$', 'La limite n’existe pas'], correct: [2],
    explanation: 'Limite de référence (croissance comparée) : $x$ l’emporte sur $\\ln x$ en $+\\infty$, donc $\\dfrac{\\ln x}{x} \\to 0$.' },
  { subject: 'mathematiques', chapter: 'analyse', level: 'lycee', difficulty: 2,
    stem: 'Calculer $\\displaystyle\\int_0^1 e^x \\, dx$.', options: ['$e$', '$e - 1$', '$1$', '$e + 1$'], correct: [1],
    explanation: 'Une primitive de $e^x$ est $e^x$ : $\\int_0^1 e^x dx = e^1 - e^0 = e - 1 \\approx 1{,}718$.' },
  { subject: 'mathematiques', chapter: 'analyse', level: 'lycee', difficulty: 2,
    stem: 'Résoudre dans $\\mathbb{R}$ l’équation $e^{2x} = e$.', options: ['$x = 1$', '$x = 2$', '$x = \\dfrac{1}{2}$', '$x = 0$'], correct: [2],
    explanation: 'La fonction exponentielle est bijective : $e^{2x} = e^1 \\iff 2x = 1 \\iff x = \\dfrac{1}{2}$.' },
  { subject: 'mathematiques', chapter: 'analyse', level: 'lycee', difficulty: 3,
    stem: 'Parmi ces fonctions, lesquelles sont strictement croissantes sur $]0 ; +\\infty[$ ? (plusieurs réponses)', options: ['$x \\mapsto \\ln x$', '$x \\mapsto e^x$', '$x \\mapsto \\dfrac{1}{x}$', '$x \\mapsto -x^2$'], correct: [0, 1],
    explanation: '$(\\ln x)\' = \\dfrac{1}{x} > 0$ et $(e^x)\' = e^x > 0$ : croissantes. $\\left(\\dfrac{1}{x}\\right)\' = -\\dfrac{1}{x^2} < 0$ et $(-x^2)\' = -2x < 0$ sur $]0;+\\infty[$ : décroissantes.' },
  { subject: 'mathematiques', chapter: 'complexes', level: 'lycee', free: true, difficulty: 1,
    stem: 'Quelles sont les solutions dans $\\mathbb{C}$ de $z^2 + 1 = 0$ ?', options: ['$1$ et $-1$', '$i$ et $-i$', 'Aucune solution', '$i$ uniquement'], correct: [1],
    explanation: '$z^2 = -1 = i^2$, donc $z = i$ ou $z = -i$. Dans $\\mathbb{R}$ il n’y a pas de solution, mais dans $\\mathbb{C}$ il y en a toujours deux (éventuellement confondues).' },
  { subject: 'mathematiques', chapter: 'complexes', level: 'lycee', difficulty: 1,
    stem: 'Quel est le module du nombre complexe $z = 3 + 4i$ ?', options: ['$7$', '$5$', '$25$', '$\\sqrt{7}$'], correct: [1],
    explanation: '$|z| = \\sqrt{a^2 + b^2} = \\sqrt{3^2 + 4^2} = \\sqrt{25} = 5$.' },
  { subject: 'mathematiques', chapter: 'suites-probas', level: 'lycee', difficulty: 1,
    stem: 'Soit $(u_n)$ la suite arithmétique de premier terme $u_0 = 3$ et de raison $r = 2$. Que vaut $u_{10}$ ?', options: ['$20$', '$23$', '$21$', '$3 \\times 2^{10}$'], correct: [1],
    explanation: 'Terme général d’une suite arithmétique : $u_n = u_0 + nr$, donc $u_{10} = 3 + 10 \\times 2 = 23$. ($3 \\times 2^{10}$ serait une suite géométrique.)' },
  { subject: 'mathematiques', chapter: 'suites-probas', level: 'lycee', difficulty: 2,
    stem: 'On lance deux dés équilibrés à six faces. Quelle est la probabilité d’obtenir une somme égale à 7 ?', options: ['$\\dfrac{1}{6}$', '$\\dfrac{7}{36}$', '$\\dfrac{1}{12}$', '$\\dfrac{1}{36}$'], correct: [0],
    explanation: 'Il y a $6 \\times 6 = 36$ issues équiprobables. Somme 7 : (1,6), (2,5), (3,4), (4,3), (5,2), (6,1), soit 6 issues. $P = \\dfrac{6}{36} = \\dfrac{1}{6}$.' },

  // ----- Physique -----
  { subject: 'physique', chapter: 'mecanique', level: 'all', free: true, difficulty: 1,
    stem: 'Quelle est l’unité de la force dans le Système international ?', options: ['Le joule (J)', 'Le newton (N)', 'Le watt (W)', 'Le pascal (Pa)'], correct: [1],
    explanation: 'La force s’exprime en newtons : $1 \\text{ N} = 1 \\text{ kg·m·s}^{-2}$. Le joule mesure l’énergie, le watt la puissance, le pascal la pression.' },
  { subject: 'physique', chapter: 'mecanique', level: 'lycee', free: true, difficulty: 1,
    stem: 'Un objet de masse $m = 2$ kg se déplace à $v = 3$ m/s. Quelle est son énergie cinétique ?', options: ['$6$ J', '$9$ J', '$18$ J', '$3$ J'], correct: [1],
    explanation: '$E_c = \\dfrac{1}{2} m v^2 = \\dfrac{1}{2} \\times 2 \\times 3^2 = 9$ J. Attention à bien mettre la vitesse au carré.' },
  { subject: 'physique', chapter: 'electricite', level: 'all', free: true, difficulty: 1,
    stem: 'Un appareil fonctionne sous $U = 220$ V et est traversé par $I = 2$ A. Quelle est sa puissance ?', options: ['$110$ W', '$222$ W', '$440$ W', '$880$ W'], correct: [2],
    explanation: 'En courant continu (ou pour un appareil résistif) : $P = U \\times I = 220 \\times 2 = 440$ W.' },
  { subject: 'physique', chapter: 'electricite', level: 'all', difficulty: 1,
    stem: 'Un conducteur ohmique de résistance $R = 10\\ \\Omega$ est parcouru par un courant $I = 0{,}5$ A. Quelle est la tension à ses bornes ?', options: ['$20$ V', '$5$ V', '$0{,}05$ V', '$10{,}5$ V'], correct: [1],
    explanation: 'Loi d’Ohm : $U = R \\times I = 10 \\times 0{,}5 = 5$ V.' },
  { subject: 'physique', chapter: 'ondes', level: 'lycee', difficulty: 2,
    stem: 'Quelle est l’expression de la période propre d’un pendule simple de longueur $\\ell$ (petites oscillations) ?', options: ['$T_0 = 2\\pi\\sqrt{\\dfrac{g}{\\ell}}$', '$T_0 = 2\\pi\\sqrt{\\dfrac{\\ell}{g}}$', '$T_0 = \\dfrac{1}{2\\pi}\\sqrt{\\dfrac{\\ell}{g}}$', '$T_0 = 2\\pi \\ell g$'], correct: [1],
    explanation: '$T_0 = 2\\pi\\sqrt{\\ell / g}$. Vérification par l’analyse dimensionnelle : $\\ell / g$ s’exprime en $\\text{m} / (\\text{m·s}^{-2}) = \\text{s}^2$, donc la racine donne bien des secondes. La période ne dépend pas de la masse.' },
  { subject: 'physique', chapter: 'ondes', level: 'lycee', difficulty: 1,
    stem: 'Quelle est la valeur approchée de la célérité de la lumière dans le vide ?', options: ['$3 \\times 10^5$ m/s', '$3 \\times 10^8$ m/s', '$340$ m/s', '$3 \\times 10^8$ km/s'], correct: [1],
    explanation: '$c \\approx 3{,}00 \\times 10^8$ m/s, soit environ 300 000 km/s. 340 m/s est la vitesse du son dans l’air.' },

  // ----- Chimie -----
  { subject: 'chimie', chapter: 'acides-bases', level: 'all', free: true, difficulty: 1,
    stem: 'À 25 °C, quel est le pH d’une solution aqueuse neutre ?', options: ['0', '7', '14', '1'], correct: [1],
    explanation: 'À 25 °C, $[\\text{H}_3\\text{O}^+] = [\\text{OH}^-] = 10^{-7}$ mol/L dans une solution neutre, donc $\\text{pH} = -\\log(10^{-7}) = 7$.' },
  { subject: 'chimie', chapter: 'acides-bases', level: 'all', free: true, difficulty: 1,
    stem: 'À 25 °C, une solution de pH = 3 est :', options: ['acide', 'basique', 'neutre', 'on ne peut pas savoir'], correct: [0],
    explanation: 'À 25 °C : pH < 7 → acide ; pH = 7 → neutre ; pH > 7 → basique. pH = 3 est donc acide.' },
  { subject: 'chimie', chapter: 'chimie-organique', level: 'lycee', difficulty: 2,
    stem: 'Quelle est la formule brute de l’éthanol ?', options: ['$\\text{CH}_4\\text{O}$', '$\\text{C}_2\\text{H}_6\\text{O}$', '$\\text{C}_2\\text{H}_4\\text{O}_2$', '$\\text{C}_2\\text{H}_6$'], correct: [1],
    explanation: 'L’éthanol a pour formule semi-développée $\\text{CH}_3\\text{–CH}_2\\text{–OH}$, soit la formule brute $\\text{C}_2\\text{H}_6\\text{O}$. $\\text{CH}_4\\text{O}$ est le méthanol, $\\text{C}_2\\text{H}_4\\text{O}_2$ l’acide éthanoïque.' },
  { subject: 'chimie', chapter: 'atome-mole', level: 'all', free: true, difficulty: 1,
    stem: 'Quelle est la masse molaire de l’eau $\\text{H}_2\\text{O}$ ? (H = 1 g/mol ; O = 16 g/mol)', options: ['$17$ g/mol', '$18$ g/mol', '$32$ g/mol', '$10$ g/mol'], correct: [1],
    explanation: '$M(\\text{H}_2\\text{O}) = 2 \\times M(\\text{H}) + M(\\text{O}) = 2 \\times 1 + 16 = 18$ g/mol.' },
  { subject: 'chimie', chapter: 'atome-mole', level: 'all', difficulty: 1,
    stem: 'Quel est le numéro atomique $Z$ du carbone ?', options: ['$12$', '$6$', '$14$', '$8$'], correct: [1],
    explanation: 'Le carbone possède 6 protons : $Z = 6$. 12 est son nombre de masse $A$ (isotope carbone 12), 8 est le $Z$ de l’oxygène.' },

  // ----- SVT -----
  { subject: 'svt', chapter: 'cellule', level: 'all', free: true, difficulty: 1,
    stem: 'Quel organite est le siège de la respiration cellulaire ?', options: ['Le noyau', 'La mitochondrie', 'Le chloroplaste', 'Le ribosome'], correct: [1],
    explanation: 'La mitochondrie produit l’énergie (ATP) de la cellule par la respiration. Le chloroplaste réalise la photosynthèse, le ribosome la synthèse des protéines.' },
  { subject: 'svt', chapter: 'cellule', level: 'all', free: true, difficulty: 1,
    stem: 'Dans quel organite se déroule la photosynthèse ?', options: ['La mitochondrie', 'Le chloroplaste', 'La vacuole', 'Le noyau'], correct: [1],
    explanation: 'La photosynthèse a lieu dans les chloroplastes, qui contiennent la chlorophylle et captent l’énergie lumineuse.' },
  { subject: 'svt', chapter: 'genetique', level: 'all', difficulty: 1,
    stem: 'Combien de chromosomes contient une cellule somatique humaine normale ?', options: ['23', '46', '44', '48'], correct: [1],
    explanation: 'Une cellule somatique (diploïde) contient 46 chromosomes, soit 23 paires dont une paire de chromosomes sexuels. Les gamètes (haploïdes) en contiennent 23.' },
  { subject: 'svt', chapter: 'genetique', level: 'lycee', difficulty: 2,
    stem: 'À partir d’une cellule mère diploïde, la méiose produit :', options: ['2 cellules diploïdes', '4 cellules haploïdes', '2 cellules haploïdes', '4 cellules diploïdes'], correct: [1],
    explanation: 'La méiose comprend deux divisions successives et aboutit à 4 cellules haploïdes ($n$ chromosomes). La mitose, elle, donne 2 cellules diploïdes identiques.' },
  { subject: 'svt', chapter: 'physiologie-sante', level: 'lycee', free: true, difficulty: 1,
    stem: 'Quelle hormone fait baisser le taux de sucre dans le sang (hypoglycémiante) ?', options: ['Le glucagon', 'L’insuline', 'L’adrénaline', 'La thyroxine'], correct: [1],
    explanation: 'L’insuline, sécrétée par les cellules β des îlots de Langerhans du pancréas, est la seule hormone hypoglycémiante. Le glucagon a l’effet inverse.' },
  { subject: 'svt', chapter: 'physiologie-sante', level: 'all', difficulty: 1,
    stem: 'Le paludisme est causé par :', options: ['un virus transmis par la mouche tsé-tsé', 'un parasite du genre Plasmodium transmis par l’anophèle femelle', 'une bactérie présente dans l’eau', 'un champignon'], correct: [1],
    explanation: 'Le paludisme est dû à un protozoaire du genre Plasmodium (notamment P. falciparum), transmis par la piqûre du moustique anophèle femelle. La mouche tsé-tsé transmet la maladie du sommeil.' },

  // ----- Français -----
  { subject: 'francais', chapter: 'figures-de-style', level: 'all', free: true, difficulty: 2,
    stem: '« Cette obscure clarté qui tombe des étoiles » (Corneille, Le Cid). Quelle figure de style est employée ?', options: ['Une comparaison', 'Un oxymore', 'Une hyperbole', 'Une personnification'], correct: [1],
    explanation: 'L’oxymore rapproche deux termes de sens contraire au sein d’un même groupe de mots : « obscure » et « clarté ».' },
  { subject: 'francais', chapter: 'figures-de-style', level: 'all', free: true, difficulty: 1,
    stem: '« Mon cœur est un violon. » Quelle figure de style est employée ?', options: ['Une comparaison', 'Une métaphore', 'Une litote', 'Une anaphore'], correct: [1],
    explanation: 'La métaphore rapproche deux éléments SANS outil de comparaison. Avec « comme » (« mon cœur est comme un violon ») ce serait une comparaison.' },
  { subject: 'francais', chapter: 'grammaire', level: 'all', free: true, difficulty: 1,
    stem: 'Compléter : « Il faut que tu ______ (venir) demain. »', options: ['viens', 'viennes', 'venais', 'viendras'], correct: [1],
    explanation: '« Il faut que » est suivi du subjonctif présent : que je vienne, que tu viennes, qu’il vienne.' },
  { subject: 'francais', chapter: 'grammaire', level: 'all', difficulty: 2,
    stem: 'Compléter : « Les fleurs que j’ai ______ (cueillir) sont fanées. »', options: ['cueilli', 'cueillies', 'cueillis', 'cueillie'], correct: [1],
    explanation: 'Avec l’auxiliaire avoir, le participe passé s’accorde avec le COD placé AVANT le verbe. Ici le COD « que » reprend « les fleurs » (féminin pluriel) : cueillies.' },
  { subject: 'francais', chapter: 'litterature', level: 'all', difficulty: 2,
    stem: 'Qui est l’auteur du roman « Une vie de boy » (1956) ?', options: ['Mongo Beti', 'Ferdinand Oyono', 'Camara Laye', 'Calixthe Beyala'], correct: [1],
    explanation: '« Une vie de boy » est l’œuvre du Camerounais Ferdinand Oyono : le journal de Toundi, boy au service d’un commandant colonial.' },
  { subject: 'francais', chapter: 'litterature', level: 'lycee', difficulty: 3,
    stem: 'Sous quel pseudonyme Mongo Beti a-t-il publié « Ville cruelle » (1954) ?', options: ['Eza Boto', 'Sembène Ousmane', 'Francis Bebey', 'Guillaume Oyônô Mbia'], correct: [0],
    explanation: 'Alexandre Biyidi Awala, dit Mongo Beti, a publié son premier roman « Ville cruelle » sous le pseudonyme d’Eza Boto.' },

  // ----- Culture générale -----
  { subject: 'culture-generale', chapter: 'histoire-cameroun', level: 'lycee', free: true, difficulty: 1,
    stem: 'Quelle est la date de la fête nationale du Cameroun ?', options: ['1er janvier', '20 mai', '1er octobre', '11 février'], correct: [1],
    explanation: 'La fête nationale du 20 mai commémore le référendum du 20 mai 1972 qui a instauré l’État unitaire. Le 11 février est la fête de la Jeunesse.' },
  { subject: 'culture-generale', chapter: 'histoire-cameroun', level: 'lycee', free: true, difficulty: 1,
    stem: 'À quelle date le Cameroun sous administration française a-t-il accédé à l’indépendance ?', options: ['1er janvier 1960', '20 mai 1972', '1er octobre 1961', '4 août 1960'], correct: [0],
    explanation: 'Le Cameroun oriental (sous tutelle française) est devenu indépendant le 1er janvier 1960. La réunification avec le Southern Cameroons a eu lieu le 1er octobre 1961.' },
  { subject: 'culture-generale', chapter: 'histoire-cameroun', level: 'lycee', difficulty: 2,
    stem: 'Que commémore la date du 1er octobre 1961 ?', options: ['L’indépendance', 'La réunification', 'L’État unitaire', 'L’adoption de la Constitution actuelle'], correct: [1],
    explanation: 'Le 1er octobre 1961, le Southern Cameroons (sous tutelle britannique) rejoint la République du Cameroun pour former la République fédérale du Cameroun.' },
  { subject: 'culture-generale', chapter: 'geographie-cameroun', level: 'lycee', free: true, difficulty: 1,
    stem: 'Combien de régions compte le Cameroun ?', options: ['8', '10', '12', '58'], correct: [1],
    explanation: 'Le Cameroun compte 10 régions (Adamaoua, Centre, Est, Extrême-Nord, Littoral, Nord, Nord-Ouest, Ouest, Sud, Sud-Ouest), subdivisées en 58 départements.' },
  { subject: 'culture-generale', chapter: 'geographie-cameroun', level: 'lycee', difficulty: 1,
    stem: 'Quel est le point culminant du Cameroun ?', options: ['Le mont Manengouba', 'Le mont Cameroun', 'Le mont Oku', 'Les monts Mandara'], correct: [1],
    explanation: 'Le mont Cameroun (environ 4 095 m), volcan actif situé dans la région du Sud-Ouest près de Buea, est le point culminant du pays et de l’Afrique de l’Ouest et centrale.' },
  { subject: 'culture-generale', chapter: 'geographie-cameroun', level: 'lycee', difficulty: 2,
    stem: 'Dans quelle région du Cameroun se trouve la partie camerounaise du lac Tchad ?', options: ['Nord', 'Adamaoua', 'Extrême-Nord', 'Est'], correct: [2],
    explanation: 'Le lac Tchad borde la région de l’Extrême-Nord (département du Logone-et-Chari).' },
  { subject: 'culture-generale', chapter: 'institutions-economie', level: 'lycee', difficulty: 1,
    stem: 'Quelles sont les langues officielles du Cameroun ? (plusieurs réponses)', options: ['Le français', 'L’anglais', 'Le pidgin', 'L’ewondo'], correct: [0, 1],
    explanation: 'Le français et l’anglais sont les deux langues officielles, d’égale valeur selon la Constitution. Le pidgin et l’ewondo sont des langues parlées mais non officielles.' },
  { subject: 'culture-generale', chapter: 'institutions-economie', level: 'lycee', difficulty: 2,
    stem: 'Dans quelle ville se trouve le siège de la BEAC (Banque des États de l’Afrique centrale) ?', options: ['Douala', 'Libreville', 'Yaoundé', 'N’Djamena'], correct: [2],
    explanation: 'Le siège de la BEAC, qui émet le franc CFA d’Afrique centrale (XAF), est à Yaoundé.' },
]

// ---------- Offres ----------
const PLANS: Omit<Plan, 'id'>[] = [
  { code: 'WEEK', nameFr: 'Pass Semaine', nameEn: 'Weekly pass', descriptionFr: 'Idéal pour tester ou réviser un chapitre', priceXaf: 500, durationDays: 7, fixedEndDate: null, trackId: null, isHighlighted: false, position: 1 },
  { code: 'MONTH', nameFr: 'Pass Mois', nameEn: 'Monthly pass', descriptionFr: 'Le plus choisi pour progresser régulièrement', priceXaf: 1500, durationDays: 30, fixedEndDate: null, trackId: null, isHighlighted: true, position: 2 },
  { code: 'SESSION_2027', nameFr: 'Pass Session 2027', nameEn: '2027 session pass', descriptionFr: 'Accès illimité jusqu’à la fin des examens 2027', priceXaf: 5000, durationDays: null, fixedEndDate: '2027-07-31', trackId: null, isHighlighted: false, position: 3 },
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

  const tracks: Track[] = TRACKS.map(({ subjects: _s, ...t }, i) => ({ ...t, id: stableId('track:' + t.slug), position: i, descriptionEn: null }))
  const trackSubjects = TRACKS.flatMap((t) =>
    t.subjects.map(([slug, coefficient], i) => ({ trackId: stableId('track:' + t.slug), subjectId: subjectId(slug), coefficient, position: i })),
  )

  const questions: SeedQuestion[] = Q.map((q, qi) => {
    const id = stableId(`question:${qi}:${q.stem}`)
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
      options: q.options.map((text, i) => ({
        id: stableId(`option:${id}:${i}`), position: i, textFr: text, textEn: null, isCorrect: q.correct.includes(i),
      })),
    }
  })

  // Rattachement question → examens, selon le niveau et les matières de l'examen.
  const questionTracks: Seed['questionTracks'] = []
  Q.forEach((q, qi) => {
    for (const t of TRACKS) {
      if (!t.subjects.some(([s]) => s === q.subject)) continue
      const isCollege = t.slug === 'bepc'
      if (q.level === 'all' || (q.level === 'college') === isCollege) {
        questionTracks.push({ questionId: questions[qi].id, trackId: stableId('track:' + t.slug) })
      }
    }
  })

  // Épreuves : 1 mini-test gratuit + 1 épreuve blanche par (examen, matière).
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
      const defs = [
        { key: 'mini', titleFr: `Mini-test gratuit : ${subjectName}`, titleEn: `Free mini-test: ${SUBJECTS.find((s) => s.slug === slug)!.nameEn}`, isFree: true, qs: eligible.slice(0, 5), minutesPerQ: 1.5 },
        { key: 'blanc', titleFr: `Épreuve blanche : ${subjectName}`, titleEn: `Mock exam: ${SUBJECTS.find((s) => s.slug === slug)!.nameEn}`, isFree: false, qs: eligible, minutesPerQ: 2 },
      ]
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
