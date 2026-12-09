// Pastille de difficulté d'une question / niveau d'un élève (1 à 4).
import { LEVEL_LABELS, type Level } from '@/lib/progression'

const STYLES: Record<Level, string> = {
  1: 'bg-emerald-100 text-emerald-800',
  2: 'bg-sky-100 text-sky-800',
  3: 'bg-amber-100 text-amber-800',
  4: 'bg-red-100 text-red-700',
}

export function DifficultyBadge({ level, locale, prefix }: { level: number; locale: 'fr' | 'en'; prefix?: string }) {
  const l = Math.min(4, Math.max(1, Math.round(level))) as Level
  return (
    <span className={`chip ${STYLES[l]}`} title={`${l}/4`}>
      {prefix}{'●'.repeat(l)}{'○'.repeat(4 - l)} {LEVEL_LABELS[l][locale]}
    </span>
  )
}
