// Sujets officiels d'un examen, toutes matières (affichage : components/OfficielsView).
import type { Metadata } from 'next'
import { getRepo } from '@/lib/data/repo'
import { fmt, pick } from '@/lib/i18n'
import { resolveLocale } from '@/lib/page'
import { officielsForTrack } from '@/lib/officiels'
import { sessionRange, shortExam } from '@/lib/seo'
import { OfficielsView } from '@/components/OfficielsView'

type Params = Promise<{ locale: string; track: string }>

export async function generateMetadata({ params }: { params: Params }): Promise<Metadata> {
  const { locale, t } = await resolveLocale(params)
  const track = await (await getRepo()).getTrackBySlug((await params).track)
  const groups = track ? officielsForTrack(track.slug) : []
  if (!track || !groups.length) return {}
  const items = groups.flatMap((g) => g.items)
  const v = { exam: shortExam(pick(locale, track.nameFr, track.nameEn)), years: sessionRange(items.map((i) => i.session), t.seo.to), n: items.length, subjects: groups.map((g) => g.matiere).join(', ') }
  return { title: fmt(t.seo.officielsTitle, v), description: fmt(t.seo.officielsDescription, v) }
}

export default async function OfficielsPage({ params }: { params: Params }) {
  return <OfficielsView {...await params} />
}
