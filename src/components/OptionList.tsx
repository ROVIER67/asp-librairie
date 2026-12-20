'use client'
// Liste des propositions A/B/C/D : sélection, puis affichage de la correction.
import type { RenderedQuestion } from '@/lib/attempts'

const LETTERS = 'ABCDEFGH'

export function OptionList({
  question, selected, onToggle, correctOptionIds, disabled,
}: {
  question: RenderedQuestion
  selected: string[]
  onToggle?: (optionId: string) => void
  /** Si fourni, affiche la correction. */
  correctOptionIds?: string[] | null
  disabled?: boolean
}) {
  const reveal = !!correctOptionIds
  return (
    <ul className="space-y-2.5" role={question.type === 'multiple' ? 'group' : 'radiogroup'}>
      {question.options.map((o, i) => {
        const isSel = selected.includes(o.id)
        const isRight = reveal && correctOptionIds!.includes(o.id)
        const isWrongPick = reveal && isSel && !isRight
        const cls = isRight
          ? 'border-emerald-500 bg-emerald-50'
          : isWrongPick
            ? 'border-red-400 bg-red-50'
            : isSel
              ? 'border-brand-600 bg-brand-50'
              : 'hover:border-slate-300'
        const letterCls = isRight ? 'bg-emerald-500 text-white' : isWrongPick ? 'bg-red-500 text-white' : isSel ? 'bg-brand-600 text-white' : ''
        return (
          <li key={o.id}>
            <button
              type="button"
              role={question.type === 'multiple' ? 'checkbox' : 'radio'}
              aria-checked={isSel}
              disabled={disabled || reveal}
              onClick={() => onToggle?.(o.id)}
              className={`option ${cls}`}
            >
              <span className={`option-letter ${letterCls}`}>{isRight ? '✓' : isWrongPick ? '✗' : LETTERS[i]}</span>
              <span className="rich min-w-0 flex-1 pt-0.5" dangerouslySetInnerHTML={{ __html: o.html }} />
            </button>
          </li>
        )
      })}
    </ul>
  )
}

export function toggleSelection(question: RenderedQuestion, selected: string[], optionId: string): string[] {
  if (question.type === 'single') return [optionId]
  return selected.includes(optionId) ? selected.filter((x) => x !== optionId) : [...selected, optionId]
}
