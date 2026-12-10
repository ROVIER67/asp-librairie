import type { MetadataRoute } from 'next'

const BASE = 'https://examens.asp-editions-africa.com'
const PAGES = ['', '/examens', '/abonnement', '/inscription', '/connexion', '/conditions', '/confidentialite', '/remboursement']

export default function sitemap(): MetadataRoute.Sitemap {
  return ['fr', 'en'].flatMap((locale) =>
    PAGES.map((page) => ({
      url: `${BASE}/${locale}${page}`,
      changeFrequency: 'weekly' as const,
      priority: page === '' ? 1 : 0.7,
    })),
  )
}
