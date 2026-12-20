import { it, expect } from 'vitest'
import katex from 'katex'
import { SUJETS } from './index'
it('toutes les formules KaTeX se compilent', () => {
  const errs: string[] = []
  const check = (slug: string, t?: string) => {
    if (!t) return
    if ((t.match(/\$/g) ?? []).length % 2) errs.push(`${slug}: $ impair : ${t.slice(0, 60)}`)
    for (const m of t.matchAll(/\$([^$]+)\$/g)) {
      try { katex.renderToString(m[1], { throwOnError: true, strict: 'error' }) } catch (e) { errs.push(`${slug}: ${(e as Error).message.slice(0, 120)}`) }
    }
  }
  for (const s of SUJETS) for (const ex of s.exercises) {
    check(s.slug, ex.statement); check(s.slug, ex.title)
    for (const it of ex.items) {
      check(s.slug, it.prompt); check(s.slug, it.solution)
      if (it.kind === 'choice') it.options.forEach((o) => check(s.slug, o))
      if (it.kind === 'open') it.criteria.forEach((c) => check(s.slug, c.label))
    }
  }
  expect(errs).toEqual([])
})
