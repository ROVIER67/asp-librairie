import type { MetadataRoute } from 'next'
import { examPaths } from '@/lib/seo'

const BASE = 'https://examens.asp-editions-africa.com'
const PAGES = ['', '/examens', '/abonnement', '/inscription', '/connexion', '/conditions', '/confidentialite', '/remboursement']

export default function sitemap(): MetadataRoute.Sitemap {
  const general = ['fr', 'en'].flatMap((locale) =>
    PAGES.map((page) => ({
      url: `${BASE}/${locale}${page}`,
      changeFrequency: 'weekly' as const,
      priority: page === '' ? 1 : 0.7,
    })),
  )
  // Les épreuves sont en français : seules les pages françaises sont déclarées.
  const exams = examPaths().map((page) => ({ url: `${BASE}/fr${page}`, changeFrequency: 'monthly' as const, priority: 0.8 }))
  return [...general, ...exams]
}
