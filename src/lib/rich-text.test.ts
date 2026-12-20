import { it, expect, vi } from 'vitest'
vi.mock('server-only', () => ({}))
import { renderRich } from '@/lib/rich-text'
it("italique et gras, sans toucher aux requêtes SQL", () => {
  expect(renderRich('NANGA, *riant*. — x')).toContain('<em>riant</em>')
  expect(renderRich('SELECT * FROM ELEVE;')).not.toContain('<em>')
  expect(renderRich('(* = toutes) et FROM')).not.toContain('<em>')
  expect(renderRich('**gras** et *ital*')).toBe('<strong>gras</strong> et <em>ital</em>')
})
