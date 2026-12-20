'use client'
// Auto-évaluation guidée des questions rédigées : l'élève relit sa réponse,
// lit le corrigé et coche les points du barème qu'il a respectés.
import { useState } from 'react'
import { useRouter } from 'next/navigation'
import type { CorrectedItem } from '@/lib/sujets/service'
import { fmt, useI18n } from './I18nProvider'

export function SujetReview({ attemptId, items, answers, autoScore, autoMax }: {
  attemptId: string
  items: CorrectedItem[]
  answers: Record<string, string>
  autoScore: number
  autoMax: number
}) {
  const { t, locale } = useI18n()
  const router = useRouter()
  const [checked, setChecked] = useState<Record<string, number[]>>({})
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState(false)
  const nf = (n: number) => n.toLocaleString(locale === 'fr' ? 'fr-FR' : 'en-GB', { maximumFractionDigits: 2 })

  function toggle(itemId: string, i: number) {
    setChecked((cur) => {
      const list = cur[itemId] ?? []
      return { ...cur, [itemId]: list.includes(i) ? list.filter((x) => x !== i) : [...list, i] }
    })
  }

  async function validate() {
    setBusy(true)
    setError(false)
    try {
      const res = await fetch(`/api/sujets/${attemptId}/review`, {
        method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ self: checked }),
      })
      if (!res.ok) throw new Error()
      router.refresh()
    } catch {
      setError(true)
      setBusy(false)
    }
  }

  return (
    <div>
      <h1 className="text-2xl font-bold">{t.sujet.reviewTitle}</h1>
      <p className="mt-2 rounded-xl bg-emerald-50 p-3 text-sm text-emerald-900">{fmt(t.sujet.reviewIntro, { auto: nf(autoScore), autoMax: nf(autoMax) })}</p>
      <ol className="mt-4 space-y-5">
        {items.map((item) => {
          const got = (checked[item.id] ?? []).reduce((a, i) => a + (item.criteriaHtml?.[i]?.points ?? 0), 0)
          return (
            <li key={item.id} className="card">
              <div className="flex items-start justify-between gap-3">
                <p><b className="mr-1">{item.id}.</b><span className="rich" dangerouslySetInnerHTML={{ __html: item.promptHtml }} /></p>
                <span className="chip shrink-0 bg-brand-50 text-brand-800">{nf(got)} / {nf(item.points)}</span>
              </div>
              <div className="mt-3 rounded-xl bg-slate-50 p-3 text-sm">
                <p className="font-semibold text-slate-600">{t.sujet.yourAnswer}</p>
                <p className="mt-1 whitespace-pre-wrap">{answers[item.id]?.trim() || <span className="italic text-slate-400">{t.sujet.noAnswer}</span>}</p>
              </div>
              <div className="mt-3 rounded-xl bg-sky-50 p-3 text-sm">
                <p className="font-semibold text-sky-900">{t.sujet.correction}</p>
                <div className="rich mt-1" dangerouslySetInnerHTML={{ __html: item.solutionHtml }} />
              </div>
              <fieldset className="mt-3">
                <legend className="text-sm font-semibold">{t.sujet.reviewCriteria}</legend>
                <ul className="mt-2 space-y-2">
                  {item.criteriaHtml!.map((c, i) => (
                    <li key={i}>
                      <label className="flex cursor-pointer items-start gap-3 rounded-xl border border-slate-200 p-3 has-[:checked]:border-brand-600 has-[:checked]:bg-brand-50">
                        <input type="checkbox" className="mt-1 h-5 w-5 accent-brand-600" checked={(checked[item.id] ?? []).includes(i)} onChange={() => toggle(item.id, i)} />
                        <span className="rich flex-1 text-sm" dangerouslySetInnerHTML={{ __html: c.html }} />
                        <span className="shrink-0 text-xs font-semibold text-slate-500">{fmt(c.points > 1 ? t.sujet.points : t.sujet.pointOne, { n: nf(c.points) })}</span>
                      </label>
                    </li>
                  ))}
                </ul>
              </fieldset>
            </li>
          )
        })}
      </ol>
      {error && <p role="alert" className="mt-4 text-center text-sm text-red-600">{t.common.error}</p>}
      <div className="mt-6 text-center">
        <button type="button" className="btn-primary px-8" disabled={busy} onClick={validate}>{t.sujet.reviewSubmit}</button>
      </div>
    </div>
  )
}
