// Libellés communs (export Excel, administration) : réponse attendue et tolérance d'une question.
import type { SujetItem } from './types'

export const letter = (i: number) => String.fromCharCode(65 + i)
export const fmtNum = (x: number) => String(Number(x.toPrecision(6))).replace('.', ',')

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
