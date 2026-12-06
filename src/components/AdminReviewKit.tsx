'use client'
// Kit enseignants : choisir la matière et l'examen, télécharger le fichier Excel
// correspondant, puis envoyer le message d'invitation sur WhatsApp.
import { useMemo, useState } from 'react'

export interface KitCombo { exam: string; subject: string; subjectName: string; sujets: number; questions: number }

const nf = new Intl.NumberFormat('fr-FR')

function deadline(days: number): string {
  const d = new Date(Date.now() + days * 86400000)
  return d.toLocaleDateString('fr-FR', { weekday: 'long', day: 'numeric', month: 'long', timeZone: 'Africa/Douala' })
}

export function ReviewKit({ combos, exams }: { combos: KitCombo[]; exams: string[] }) {
  const subjects = useMemo(() => {
    const m = new Map<string, string>()
    for (const c of combos) m.set(c.subject, c.subjectName)
    return [...m].sort((a, b) => a[1].localeCompare(b[1], 'fr'))
  }, [combos])
  const [subject, setSubject] = useState(subjects[0]?.[0] ?? '')
  const [exam, setExam] = useState('')
  const [teacher, setTeacher] = useState('')
  const [days, setDays] = useState(10)
  const [copied, setCopied] = useState(false)

  const sel = combos.filter((c) => (!subject || c.subject === subject) && (!exam || c.exam === exam))
  const sujets = sel.reduce((a, c) => a + c.sujets, 0)
  const questions = sel.reduce((a, c) => a + c.questions, 0)
  const subjectName = subjects.find(([s]) => s === subject)?.[1]
  const what = [subjectName ?? 'toutes les matières', exam || (subject ? 'tous examens' : '')].filter(Boolean).join(', ')
  const params = new URLSearchParams()
  if (exam) params.set('exam', exam)
  if (subject) params.set('subject', subject)
  const href = `/api/admin/export-sujets${params.size ? `?${params}` : ''}`

  const message = [
    `Bonjour ${teacher.trim() || 'cher collègue'},`,
    '',
    `African Scientific Publisher prépare ReussirTonExamenMax, une application de révision pour les élèves camerounais. Nous aimerions votre regard d’enseignant sur nos sujets types (${what} : ${sujets} sujets, ${questions} questions).`,
    '',
    'Le fichier Excel joint contient, pour chaque question, la réponse attendue, le barème et le corrigé montrés à l’élève. Il suffit de remplir les colonnes jaunes de l’onglet « Questions » :',
    '• Avis : OK, À corriger ou À discuter',
    '• Commentaire : ce qui ne va pas',
    '• Correction proposée : le texte corrigé',
    '• Relu par : votre nom et votre établissement',
    'L’onglet « Mode d’emploi » explique tout. Ne modifiez pas les colonnes « Sujet (identifiant) » et « N° ».',
    '',
    `Merci de nous renvoyer le fichier rempli ici, sur WhatsApp, avant le ${deadline(days)}.`,
    '',
    'Merci beaucoup pour votre aide !',
  ].join('\n')

  async function copy() {
    try { await navigator.clipboard.writeText(message); setCopied(true); setTimeout(() => setCopied(false), 2000) } catch { /* presse-papiers indisponible */ }
  }

  return (
    <div className="space-y-4">
      <div className="grid gap-3 sm:grid-cols-2">
        <label className="block text-sm">
          <span className="font-medium">Matière</span>
          <select className="input mt-1" value={subject} onChange={(e) => setSubject(e.target.value)}>
            <option value="">Toutes les matières</option>
            {subjects.map(([s, name]) => <option key={s} value={s}>{name}</option>)}
          </select>
        </label>
        <label className="block text-sm">
          <span className="font-medium">Examen</span>
          <select className="input mt-1" value={exam} onChange={(e) => setExam(e.target.value)}>
            <option value="">Tous les examens</option>
            {exams.map((x) => <option key={x} value={x}>{x}</option>)}
          </select>
        </label>
      </div>

      {sujets === 0 ? (
        <p className="rounded-lg bg-amber-50 p-3 text-sm text-amber-900">Aucun sujet pour ce choix : change la matière ou l’examen.</p>
      ) : (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl bg-slate-50 p-3">
          <p className="text-sm"><strong>{nf.format(sujets)}</strong> sujets · <strong>{nf.format(questions)}</strong> questions</p>
          <a href={href} download className="btn-primary text-sm">⬇ Télécharger le fichier Excel</a>
        </div>
      )}

      {sujets > 0 && (
        <div className="space-y-3 border-t border-slate-100 pt-4">
          <p className="text-sm font-semibold">Message d’invitation pour l’enseignant</p>
          <div className="grid gap-3 sm:grid-cols-2">
            <label className="block text-sm">
              <span className="font-medium">Nom de l’enseignant (facultatif)</span>
              <input className="input mt-1" value={teacher} onChange={(e) => setTeacher(e.target.value)} placeholder="ex. M. Abena" maxLength={60} />
            </label>
            <label className="block text-sm">
              <span className="font-medium">Délai de relecture</span>
              <select className="input mt-1" value={days} onChange={(e) => setDays(Number(e.target.value))}>
                {[7, 10, 14, 21].map((d) => <option key={d} value={d}>{d} jours</option>)}
              </select>
            </label>
          </div>
          <pre className="max-h-72 overflow-auto whitespace-pre-wrap rounded-xl border border-slate-200 bg-white p-3 font-sans text-sm">{message}</pre>
          <div className="flex flex-wrap gap-2">
            <a className="btn-primary text-sm" target="_blank" rel="noopener noreferrer" href={`https://wa.me/?text=${encodeURIComponent(message)}`}>💬 Envoyer sur WhatsApp</a>
            <button type="button" className="btn border border-slate-300 bg-white text-sm" onClick={copy}>{copied ? '✓ Copié' : 'Copier le message'}</button>
          </div>
          <ol className="list-decimal space-y-1 pl-5 text-xs text-slate-500">
            <li>Télécharge le fichier Excel ci-dessus.</li>
            <li>Envoie le message sur WhatsApp, puis joins le fichier dans la même conversation (WhatsApp ne permet pas de joindre un fichier depuis un lien).</li>
            <li>Quand l’enseignant renvoie le fichier rempli, importe-le ci-dessous : ses avis apparaissent dans « À examiner ».</li>
          </ol>
        </div>
      )}
    </div>
  )
}
