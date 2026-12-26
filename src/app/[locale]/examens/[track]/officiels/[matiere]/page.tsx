// Sujets officiels d'une seule matière, par ex. /examens/bac-c/officiels/mathematiques.
import type { Metadata } from 'next'
import { getRepo } from '@/lib/data/repo'
import { fmt, pick } from '@/lib/i18n'
import { resolveLocale } from '@/lib/page'
import { officielsForMatiere, sessionRange, shortExam } from '@/lib/seo'
import { OfficielsView } from '@/components/OfficielsView'

type Params = Promise<{ locale: string; track: string; matiere: string }>

export async function generateMetadata({ params }: { params: Params }): Promise<Metadata> {
  const { locale, t } = await resolveLocale(params)
  const { track: slug, matiere } = await params
  const track = await (await getRepo()).getTrackBySlug(slug)
  const group = track && officielsForMatiere(track.slug, matiere)
  if (!group) return {}
  const v = { exam: shortExam(pick(locale, track.nameFr, track.nameEn)), subject: group.matiere, years: sessionRange(group.items.map((i) => i.session), t.seo.to), n: group.items.length }
  return { title: fmt(t.seo.subjectTitle, v), description: fmt(t.seo.subjectDescription, v) }
}

export default async function OfficielsMatierePage({ params }: { params: Params }) {
  return <OfficielsView {...await params} />
}
