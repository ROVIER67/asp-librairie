'use client'
// Mini-quiz de la landing page : preuve de valeur immédiate, sans inscription.
// Les questions de démo sont publiques (is_free) : la correction est déjà dans la page.
import { useState } from 'react'
import Link from 'next/link'
import type { ReviewedQuestion } from '@/lib/attempts'
import { OptionList, toggleSelection } from './OptionList'
import { fmt, useI18n } from './I18nProvider'

export function DemoQuiz({ questions, subjectNames, freeDaily }: { questions: ReviewedQuestion[]; subjectNames: string[]; freeDaily: number }) {
  const { t, locale } = useI18n()
  const [i, setI] = useState(0)
  const [selected, setSelected] = useState<string[]>([])
  const [checked, setChecked] = useState(false)
  const [score, setScore] = useState(0)
  const done = i >= questions.length
  const q = questions[Math.min(i, questions.length - 1)]

  if (!questions.length) return null

  if (done) {
    return (
      <div className="card text-center">
        <p className="text-4xl">{score === questions.length ? '🏆' : '💪'}</p>
        <p className="mt-3 text-lg font-semibold">{fmt(t.landing.demoDone, { n: score, total: questions.length, free: freeDaily })}</p>
        <Link href={`/${locale}/inscription`} className="btn-primary mt-5 w-full sm:w-auto">{t.landing.ctaPrimary}</Link>
      </div>
    )
  }

  const isCorrect = checked && selected.length === q.correctOptionIds.length && selected.every((s) => q.correctOptionIds.includes(s))

  return (
    <div className="card">
      <div className="mb-3 flex items-center justify-between text-sm text-slate-500">
        <span className="chip bg-brand-50 text-brand-700">{subjectNames[i]}</span>
        <span>{fmt(t.test.question, { i: i + 1, n: questions.length })}</span>
      </div>
      <div className="rich mb-4 text-[17px] font-medium leading-relaxed" dangerouslySetInnerHTML={{ __html: q.stemHtml }} />
      {q.type === 'multiple' && <p className="mb-2 text-sm text-slate-500">{t.test.multiple}</p>}
      <OptionList question={q} selected={selected} onToggle={(id) => setSelected(toggleSelection(q, selected, id))} correctOptionIds={checked ? q.correctOptionIds : null} />

      {checked && (
        <div className={`mt-4 rounded-xl p-4 ${isCorrect ? 'bg-emerald-50' : 'bg-red-50'}`}>
          <p className="font-bold">{isCorrect ? t.test.correct : t.test.wrong}</p>
          <div className="rich mt-1 text-[15px] leading-relaxed text-slate-700" dangerouslySetInnerHTML={{ __html: q.explanationHtml }} />
        </div>
      )}

      <div className="mt-4 flex justify-end">
        {!checked ? (
          <button className="btn-primary" disabled={!selected.length} onClick={() => { setChecked(true); if (selected.length === q.correctOptionIds.length && selected.every((s) => q.correctOptionIds.includes(s))) setScore(score + 1) }}>
            {t.test.check}
          </button>
        ) : (
          <button className="btn-primary" onClick={() => { setI(i + 1); setSelected([]); setChecked(false) }}>{t.test.next} →</button>
        )}
      </div>
    </div>
  )
}
