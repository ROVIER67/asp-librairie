// Export Excel des épreuves complètes, pour la relecture par les enseignants.
// Généré à la demande depuis le catalogue SUJETS : il est donc toujours à jour.
// Trois onglets : Mode d'emploi, Sommaire (un sujet par ligne, totaux en formules),
// Questions (une question par ligne + colonnes jaunes à remplir par l'enseignant).
import 'server-only'
import ExcelJS from 'exceljs'
import { SUJETS } from './index'
import { SUBJECT_NAMES, TRACK_NAMES } from '../data/seed-data'
import type { SujetItem } from './types'

const FONT = 'Arial'
const font: Partial<ExcelJS.Font> = { name: FONT, size: 10 }
const bold: Partial<ExcelJS.Font> = { name: FONT, size: 10, bold: true }
const fill = (argb: string): ExcelJS.Fill => ({ type: 'pattern', pattern: 'solid', fgColor: { argb } })
const thin: Partial<ExcelJS.Border> = { style: 'thin', color: { argb: 'FFBFBFBF' } }
const border: Partial<ExcelJS.Borders> = { top: thin, left: thin, bottom: thin, right: thin }
const wrapTop: Partial<ExcelJS.Alignment> = { wrapText: true, vertical: 'top' }

const TYPES: Record<SujetItem['kind'], string> = {
  number: 'Numérique (correction auto)', choice: 'QCM (correction auto)',
  text: 'Réponse courte (correction auto)', open: 'Rédigée (auto-évaluation au barème)',
}
const letter = (i: number) => String.fromCharCode(65 + i)
const fmtNum = (x: number) => String(Number(x.toPrecision(6))).replace('.', ',')

export function expectedAnswer(it: SujetItem): string {
  switch (it.kind) {
    case 'number': return (it.display ?? fmtNum(it.answer)) + (it.unit ? ' ' + it.unit : '')
    case 'choice': return it.correct.map((i) => `${letter(i)}) ${it.options[i]}`).join(' ; ')
    case 'text': return it.accepted.join(' | ')
    case 'open': return '(voir barème)'
  }
}

export function toleranceLabel(it: SujetItem): string {
  if (it.kind !== 'number') return ''
  const t = it.tolerance
  if (!t) return 'défaut : ± 1 %'
  if ('abs' in t) return t.abs === 0 ? 'exacte' : '± ' + fmtNum(t.abs)
  return '± ' + fmtNum(t.rel * 100) + ' %'
}

function header(ws: ExcelJS.Worksheet, cols: [string, number][]) {
  ws.columns = cols.map(([, width]) => ({ width }))
  const row = ws.getRow(1)
  cols.forEach(([name], i) => {
    const c = row.getCell(i + 1)
    c.value = name
    c.font = { name: FONT, size: 10, bold: true, color: { argb: 'FFFFFFFF' } }
    c.fill = fill('FF1F4E78'); c.border = border
    c.alignment = { wrapText: true, vertical: 'middle' }
  })
  row.height = 32
}

export async function buildSujetsWorkbook(): Promise<Buffer> {
  const wb = new ExcelJS.Workbook()
  wb.creator = 'ReussirTonExamenMax'
  wb.created = new Date()
  wb.calcProperties.fullCalcOnLoad = true

  // ---------------- Mode d'emploi ----------------
  const guide = wb.addWorksheet('Mode d’emploi')
  guide.getColumn(1).width = 110
  const today = new Date().toLocaleDateString('fr-FR', { timeZone: 'Africa/Douala' })
  const lines: [string, Partial<ExcelJS.Font>][] = [
    ['ReussirTonExamenMax – Épreuves complètes : fichier de relecture pour les enseignants', { name: FONT, size: 14, bold: true }],
    [`African Scientific Publisher – ${SUJETS.length} sujets types inédits (BEPC, Probatoire C/D, Baccalauréat A4/C/D) – export du ${today}`, bold],
    ['', font],
    ['Contenu du fichier', bold],
    ['• Onglet « Sommaire » : un sujet par ligne (examen, matière, durée, nombre de questions, total des points, avancement de la relecture).', font],
    ['• Onglet « Questions » : chaque question de chaque sujet, avec la réponse attendue, la tolérance, le barème et le corrigé affichés à l’élève.', font],
    ['• Utilisez les filtres (flèches de la ligne d’en-tête) pour n’afficher qu’un examen, une matière ou un sujet.', font],
    ['', font],
    ['Ce que l’enseignant remplit (colonnes sur fond jaune de l’onglet « Questions »)', bold],
    ['• « Avis » : choisir dans la liste OK, À corriger ou À discuter.', font],
    ['• « Commentaire » : expliquer le problème (erreur de calcul, énoncé ambigu, hors programme, niveau trop facile ou trop difficile…).', font],
    ['• « Correction proposée » : le texte corrigé (énoncé, réponse ou corrigé), prêt à être recopié.', font],
    ['• « Relu par » : nom et établissement de l’enseignant.', font],
    ['Exemple : Avis = À corriger ; Commentaire = « La réponse 2,41 doit être arrondie au dixième comme demandé » ; Correction proposée = « ≈ 2,4 » ; Relu par = « M. Abena, Lycée de Mbalmayo ».', { ...font, italic: true }],
    ['', font],
    ['Comment lire les textes', bold],
    ['• Les formules sont écrites en LaTeX entre $…$ (ex. $\\dfrac{2}{3}$ = deux tiers, $\\sqrt{5}$ = racine de 5, $x^2$ = x au carré). Dans l’application, elles s’affichent comme dans un manuel.', font],
    ['• **texte** = gras ; *texte* = italique. Merci de garder cette écriture dans vos corrections proposées.', font],
    ['• Correction automatique : numérique (avec la tolérance indiquée), QCM (tout-ou-rien), réponse courte (toutes les réponses séparées par « | » sont acceptées, sans tenir compte des majuscules, accents, espaces et tirets).', font],
    ['• Questions rédigées : l’élève lit le corrigé puis coche lui-même les critères du barème qu’il a respectés (aucune intelligence artificielle).', font],
    ['• Chaque sujet totalise 20 points : la colonne « Total points » du Sommaire le vérifie (en rouge sinon).', font],
    ['', font],
    ['Merci de renvoyer le fichier complété à l’éditeur. Ne modifiez pas les colonnes « Sujet (identifiant) » et « N° » : elles servent à retrouver la question.', bold],
  ]
  lines.forEach(([text, f], i) => {
    const c = guide.getCell(i + 1, 1)
    c.value = text; c.font = f; c.alignment = wrapTop
  })

  // ---------------- Sommaire (créé avant Questions pour l'ordre des onglets) ----------------
  const sum = wb.addWorksheet('Sommaire', { views: [{ state: 'frozen', xSplit: 2, ySplit: 1 }] })
  const qs = wb.addWorksheet('Questions', { views: [{ state: 'frozen', xSplit: 8, ySplit: 1 }] })

  // ---------------- Questions ----------------
  const qcols: [string, number][] = [
    ['Sujet (identifiant)', 20], ['Titre du sujet', 34], ['Examen', 12], ['Séries', 18], ['Matière', 14],
    ['Exercice', 32], ['Énoncé commun / document', 50], ['N°', 6], ['Type', 18], ['Points', 8],
    ['Question', 60], ['Propositions (QCM)', 40], ['Réponse attendue', 30], ['Tolérance', 12],
    ['Barème détaillé', 45], ['Corrigé affiché à l’élève', 70],
    ['Avis', 13], ['Commentaire', 40], ['Correction proposée', 45], ['Relu par', 20],
  ]
  header(qs, qcols)
  let r = 2
  for (const s of SUJETS) {
    const series = s.tracks.map((t) => TRACK_NAMES[t] ?? t).join(', ')
    for (const ex of s.exercises) {
      for (const it of ex.items) {
        const opts = it.kind === 'choice' ? it.options.map((o, i) => `${letter(i)}) ${o}`).join('\n') : ''
        const crit = it.kind === 'open' ? it.criteria.map((c) => `• ${c.label} (${fmtNum(c.points)} pt)`).join('\n') : ''
        const values: (string | number | null)[] = [
          s.slug, s.title, s.exam, series, SUBJECT_NAMES[s.subject] ?? s.subject, ex.title, ex.statement ?? '',
          it.id, TYPES[it.kind], it.points, it.prompt, opts, expectedAnswer(it), toleranceLabel(it), crit, it.solution,
          null, null, null, null,
        ]
        const row = qs.getRow(r)
        values.forEach((v, i) => {
          const c = row.getCell(i + 1)
          c.value = v; c.font = font; c.alignment = wrapTop; c.border = border
          if (i >= 16) c.fill = fill('FFFFF2CC')
        })
        row.getCell(10).numFmt = '0.0#'
        row.getCell(17).dataValidation = {
          type: 'list', allowBlank: true, formulae: ['"OK,À corriger,À discuter"'],
          showErrorMessage: true, errorTitle: 'Avis', error: 'Choisir OK, À corriger ou À discuter',
        }
        r++
      }
    }
  }
  const lastQ = r - 1
  qs.autoFilter = { from: { row: 1, column: 1 }, to: { row: lastQ, column: qcols.length } }
  qs.addConditionalFormatting({
    ref: `Q2:Q${lastQ}`,
    rules: [
      { type: 'expression', priority: 1, formulae: ['$Q2="À corriger"'], style: { fill: fill('FFF8CBAD') } },
      { type: 'expression', priority: 2, formulae: ['$Q2="OK"'], style: { fill: fill('FFC6EFCE') } },
      { type: 'expression', priority: 3, formulae: ['$Q2="À discuter"'], style: { fill: fill('FFFFE699') } },
    ],
  })

  // ---------------- Sommaire ----------------
  header(sum, [
    ['Sujet (identifiant)', 22], ['Titre', 50], ['Examen', 13], ['Séries', 30], ['Matière', 16], ['Durée (min)', 10],
    ['Exercices', 10], ['Questions', 10], ['Total points', 10], ['Questions relues', 10], ['À corriger', 10], ['Avancement', 12],
  ])
  const QA = `Questions!$A$2:$A$${lastQ}`, QJ = `Questions!$J$2:$J$${lastQ}`, QQ = `Questions!$Q$2:$Q$${lastQ}`
  SUJETS.forEach((s, k) => {
    const i = k + 2
    const row = sum.getRow(i)
    const values: ExcelJS.CellValue[] = [
      s.slug, s.title, s.exam, s.tracks.map((t) => TRACK_NAMES[t] ?? t).join(', '), SUBJECT_NAMES[s.subject] ?? s.subject,
      s.durationMinutes, s.exercises.length,
      { formula: `COUNTIF(${QA},A${i})` },
      { formula: `SUMIFS(${QJ},${QA},A${i})` },
      { formula: `COUNTIFS(${QA},A${i},${QQ},"<>")` },
      { formula: `COUNTIFS(${QA},A${i},${QQ},"À corriger")` },
      { formula: `IF(H${i}=0,0,J${i}/H${i})` },
    ]
    values.forEach((v, j) => {
      const c = row.getCell(j + 1)
      c.value = v; c.font = font; c.border = border
      c.alignment = { vertical: 'top', wrapText: j === 1 || j === 3 }
    })
    row.getCell(9).numFmt = '0.0#'
    row.getCell(12).numFmt = '0%'
  })
  const n = SUJETS.length + 1, t = n + 1
  const total = sum.getRow(t)
  total.getCell(1).value = 'TOTAL'
  for (const col of ['G', 'H', 'J', 'K']) sum.getCell(`${col}${t}`).value = { formula: `SUM(${col}2:${col}${n})` }
  sum.getCell(`L${t}`).value = { formula: `IF(H${t}=0,0,J${t}/H${t})` }
  sum.getCell(`L${t}`).numFmt = '0%'
  total.eachCell((c) => { c.font = bold })
  sum.autoFilter = { from: { row: 1, column: 1 }, to: { row: n, column: 12 } }
  sum.addConditionalFormatting({
    ref: `I2:I${n}`,
    rules: [{ type: 'expression', priority: 1, formulae: ['ABS(I2-20)>0.001'], style: { fill: fill('FFF8CBAD') } }],
  })

  return Buffer.from(await wb.xlsx.writeBuffer())
}
