// =====================================================================
// Proxy Next.js (ex-« middleware ») :
// 1. Redirige vers /fr ou /en selon la langue du navigateur.
// 2. En mode Supabase, rafraîchit le jeton de session dans les cookies.
// =====================================================================
import { NextResponse, type NextRequest } from 'next/server'
import { createServerClient } from '@supabase/ssr'

const LOCALES = ['fr', 'en']

export async function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl
  const hasLocale = LOCALES.some((l) => pathname === `/${l}` || pathname.startsWith(`/${l}/`))

  if (!hasLocale) {
    const accept = request.headers.get('accept-language') ?? ''
    const locale = /^en\b/i.test(accept) ? 'en' : 'fr' // français par défaut
    const url = request.nextUrl.clone()
    url.pathname = `/${locale}${pathname === '/' ? '' : pathname}`
    // L'accueil « / » est servi directement (sans redirection) pour que Google
    // y trouve la balise de validation Search Console.
    if (pathname === '/') {
      // « / » montre la même page que « /fr » : on indique /fr comme adresse officielle (canonical).
      const headers = new Headers(request.headers)
      headers.set('x-canonical-path', url.pathname)
      return NextResponse.rewrite(url, { request: { headers } })
    }
    return NextResponse.redirect(url)
  }

  // Chemin transmis au layout pour la balise canonical (Google).
  const reqHeaders = new Headers(request.headers)
  reqHeaders.set('x-canonical-path', pathname.replace(/\/+$/, '') || '/')
  const response = NextResponse.next({ request: { headers: reqHeaders } })
  const useSupabase = process.env.DATA_BACKEND === 'supabase' || (!process.env.DATA_BACKEND && process.env.NEXT_PUBLIC_SUPABASE_URL)
  if (useSupabase) {
    const supabase = createServerClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!, {
      cookies: {
        getAll: () => request.cookies.getAll(),
        setAll: (list) => list.forEach(({ name, value, options }) => response.cookies.set(name, value, options)),
      },
    })
    await supabase.auth.getUser()
  }
  return response
}

export const config = {
  // Tout sauf l'API, les fichiers statiques et la PWA
  matcher: ['/((?!api|_next/static|_next/image|sw.js|manifest.webmanifest|icon.*|favicon.ico|robots.txt|sitemap.xml).*)'],
}
