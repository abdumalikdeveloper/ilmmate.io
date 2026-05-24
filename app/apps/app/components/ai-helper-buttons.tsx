'use client'

import { useState } from 'react'
import { trpc } from '@/lib/trpc'
import { MarkdownText } from './markdown-text'

/**
 * Inline AI helper for any text snippet (typically a summary key point).
 *
 * Renders a row below the text with 2 small buttons:
 *   - "Sodda tushuntir" → ELI5 explanation
 *   - "Misol bering" → real-life examples
 *
 * When clicked, fetches via tRPC, shows expandable section. Caching is
 * handled server-side in ai_explanation table.
 */

type Props = {
  text: string
  documentId?: string
  context?: string
}

export function AiHelperButtons({ text, documentId, context }: Props) {
  const [mode, setMode] = useState<'idle' | 'eli5' | 'examples'>('idle')
  const [eli5Data, setEli5Data] = useState<{ explanation: string; analogy: string } | null>(null)
  const [examplesData, setExamplesData] = useState<{
    examples: Array<{ scene: string; story: string }>
  } | null>(null)
  const [error, setError] = useState<string | null>(null)

  const eli5Mutation = trpc.ai.eli5.useMutation({
    onSuccess: (data) => {
      setEli5Data(data)
      setMode('eli5')
      setError(null)
    },
    onError: (err) => setError(err.message),
  })

  const exampleMutation = trpc.ai.examples.useMutation({
    onSuccess: (data) => {
      setExamplesData(data)
      setMode('examples')
      setError(null)
    },
    onError: (err) => setError(err.message),
  })

  const isLoading = eli5Mutation.isPending || exampleMutation.isPending

  const handleEli5 = () => {
    if (eli5Data) {
      setMode('eli5')
      return
    }
    eli5Mutation.mutate({ text, documentId, context })
  }

  const handleExamples = () => {
    if (examplesData) {
      setMode('examples')
      return
    }
    exampleMutation.mutate({ text, documentId, context, count: 2 })
  }

  return (
    <div className="mt-2">
      {/* Toggle buttons */}
      <div className="flex flex-wrap gap-1.5">
        <button
          type="button"
          onClick={handleEli5}
          disabled={isLoading}
          className={[
            'inline-flex items-center gap-1.5 rounded-pill px-2.5 py-1 text-[11px] font-mono uppercase tracking-[0.06em] transition-colors disabled:opacity-50',
            mode === 'eli5'
              ? 'bg-yellow-soft text-ink border border-orange'
              : 'bg-cream text-ink-soft border border-border hover:border-ink-soft hover:text-ink',
          ].join(' ')}
        >
          {eli5Mutation.isPending ? '...' : '✦'} Sodda tushuntir
        </button>
        <button
          type="button"
          onClick={handleExamples}
          disabled={isLoading}
          className={[
            'inline-flex items-center gap-1.5 rounded-pill px-2.5 py-1 text-[11px] font-mono uppercase tracking-[0.06em] transition-colors disabled:opacity-50',
            mode === 'examples'
              ? 'bg-green-light text-ink border border-green-mid'
              : 'bg-cream text-ink-soft border border-border hover:border-ink-soft hover:text-ink',
          ].join(' ')}
        >
          {exampleMutation.isPending ? '...' : '◇'} Misol bering
        </button>
        {mode !== 'idle' ? (
          <button
            type="button"
            onClick={() => setMode('idle')}
            className="inline-flex items-center rounded-pill px-2.5 py-1 text-[11px] font-mono uppercase tracking-[0.06em] text-ink-soft hover:text-ink"
          >
            yopish
          </button>
        ) : null}
      </div>

      {/* Error */}
      {error ? (
        <p className="mt-2 text-[12px] text-danger">{error}</p>
      ) : null}

      {/* ELI5 result */}
      {mode === 'eli5' && eli5Data ? (
        <div className="mt-3 rounded-[var(--radius-sm)] bg-yellow-soft/40 border-l-2 border-orange px-4 py-3">
          <p className="font-mono text-[10px] uppercase tracking-[0.12em] text-orange mb-2">
            Sodda tilda
          </p>
          <MarkdownText text={eli5Data.explanation} />
          <p className="mt-2 italic text-[13px] text-ink-muted">
            {eli5Data.analogy}
          </p>
        </div>
      ) : null}

      {/* Examples result */}
      {mode === 'examples' && examplesData ? (
        <div className="mt-3 rounded-[var(--radius-sm)] bg-green-light/30 border-l-2 border-green-mid px-4 py-3 space-y-3">
          <p className="font-mono text-[10px] uppercase tracking-[0.12em] text-green-dark mb-1">
            Hayotdan misollar
          </p>
          {examplesData.examples.map((ex, idx) => (
            <div key={idx}>
              <p className="font-display text-[14px] text-ink mb-1">
                {ex.scene}
              </p>
              <p className="text-[13px] leading-relaxed text-ink-muted">
                {ex.story}
              </p>
            </div>
          ))}
        </div>
      ) : null}
    </div>
  )
}
