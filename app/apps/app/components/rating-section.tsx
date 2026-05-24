'use client'

import { useState, useEffect } from 'react'
import { Avatar, Button, toast } from '@ilmmate/ui'
import { trpc } from '@/lib/trpc'
import { RatingStars } from './rating-stars'

/**
 * Rating + reviews section on /explore/[id].
 *
 * Layout:
 *   - Top summary: avg + count + distribution bars
 *   - My review (if logged in, not owner): stars picker + comment input
 *   - Public reviews list (with comments only)
 */

type Props = {
  documentId: string
  isOwner: boolean
}

export function RatingSection({ documentId, isOwner }: Props) {
  const summaryQuery = trpc.rating.getSummary.useQuery({ documentId })
  const myRatingQuery = trpc.rating.getMyRating.useQuery(
    { documentId },
    { enabled: !isOwner },
  )
  const reviewsQuery = trpc.rating.listForDocument.useQuery({
    documentId,
    limit: 20,
  })
  const utils = trpc.useUtils()

  const rateMutation = trpc.rating.rate.useMutation({
    onSuccess: () => {
      toast.success('Baho saqlandi')
      utils.rating.getSummary.invalidate({ documentId })
      utils.rating.getMyRating.invalidate({ documentId })
      utils.rating.listForDocument.invalidate({ documentId })
    },
    onError: (err) => toast.error(err.message),
  })

  const deleteMutation = trpc.rating.delete.useMutation({
    onSuccess: () => {
      toast.success('Baho o\'chirildi')
      utils.rating.getSummary.invalidate({ documentId })
      utils.rating.getMyRating.invalidate({ documentId })
      utils.rating.listForDocument.invalidate({ documentId })
      setStars(0)
      setComment('')
    },
  })

  const [stars, setStars] = useState(0)
  const [comment, setComment] = useState('')

  // Initialize from server when ratings load
  useEffect(() => {
    if (myRatingQuery.data) {
      setStars(myRatingQuery.data.stars)
      setComment(myRatingQuery.data.comment ?? '')
    }
  }, [myRatingQuery.data])

  const summary = summaryQuery.data
  const reviews = reviewsQuery.data ?? []

  return (
    <section className="mb-8">
      <h2 className="font-display text-[20px] text-ink mb-4">
        Baholar va sharhlar
      </h2>

      {/* Summary card */}
      {summary ? (
        <div className="mb-6 rounded-[var(--radius-sm)] border border-border bg-surface-card p-5">
          {summary.count === 0 ? (
            <p className="text-[13px] text-ink-soft text-center">
              Hali baholanmagan
            </p>
          ) : (
            <div className="flex items-center gap-6 flex-wrap">
              <div className="flex-shrink-0">
                <p className="font-display text-[40px] leading-none tabular-nums text-ink">
                  {summary.avg.toFixed(1)}
                </p>
                <RatingStars value={Math.round(summary.avg)} size="sm" />
                <p className="mt-1 font-mono text-[10px] uppercase tracking-[0.08em] text-ink-soft">
                  {summary.count} ta baho
                </p>
              </div>

              {/* Distribution */}
              <div className="flex-1 min-w-[200px] space-y-1">
                {[5, 4, 3, 2, 1].map((s) => {
                  const c = summary.distribution[s as 1 | 2 | 3 | 4 | 5]
                  const pct =
                    summary.count > 0 ? (c / summary.count) * 100 : 0
                  return (
                    <div
                      key={s}
                      className="flex items-center gap-2 text-[11px] text-ink-soft"
                    >
                      <span className="font-mono w-3 tabular-nums">{s}</span>
                      <span className="text-orange">★</span>
                      <div className="flex-1 h-2 bg-surface rounded-pill overflow-hidden">
                        <div
                          className="h-full bg-orange transition-all"
                          style={{ width: `${pct}%` }}
                        />
                      </div>
                      <span className="font-mono w-6 tabular-nums text-right">
                        {c}
                      </span>
                    </div>
                  )
                })}
              </div>
            </div>
          )}
        </div>
      ) : null}

      {/* My rating form */}
      {!isOwner ? (
        <div className="mb-8 rounded-[var(--radius-sm)] border border-border bg-surface-card p-5">
          <p className="font-mono text-[10px] uppercase tracking-[0.1em] text-ink-soft mb-3">
            {myRatingQuery.data ? 'Sizning bahongiz' : 'Baholang'}
          </p>

          <div className="mb-4">
            <RatingStars
              value={stars}
              onChange={(v) => setStars(v)}
              size="lg"
            />
          </div>

          <label className="block mb-1.5 font-mono text-[10px] uppercase tracking-[0.1em] text-ink-soft">
            Sharh <span className="text-ink-soft">(ixtiyoriy)</span>
          </label>
          <textarea
            value={comment}
            onChange={(e) => setComment(e.target.value.slice(0, 500))}
            placeholder="Materialning kuchli va zaif tomonlari..."
            rows={2}
            className="w-full rounded-[var(--radius-sm)] border border-border bg-cream px-3 py-2 text-[13px] text-ink focus:outline-none focus:border-ink-soft resize-y mb-1"
          />
          <p className="font-mono text-[10px] text-ink-soft mb-3">
            {comment.length} / 500
          </p>

          <div className="flex gap-2">
            <Button
              size="sm"
              onClick={() =>
                rateMutation.mutate({
                  documentId,
                  stars,
                  comment: comment.trim() || undefined,
                })
              }
              disabled={stars === 0 || rateMutation.isPending}
              loading={rateMutation.isPending}
            >
              {myRatingQuery.data ? "Yangilash" : "Yuborish"}
            </Button>
            {myRatingQuery.data ? (
              <Button
                variant="ghost"
                size="sm"
                onClick={() => deleteMutation.mutate({ documentId })}
                disabled={deleteMutation.isPending}
              >
                O'chirish
              </Button>
            ) : null}
          </div>
        </div>
      ) : null}

      {/* Public reviews list */}
      {reviews.length > 0 ? (
        <div className="space-y-3">
          <p className="font-mono text-[10px] uppercase tracking-[0.1em] text-ink-soft">
            Sharhlar
          </p>
          {reviews.map((r) => (
            <article
              key={r.id}
              className="rounded-[var(--radius-sm)] border border-border bg-surface-card p-4"
            >
              <div className="flex items-start gap-3 mb-2">
                <Avatar
                  size="xs"
                  name={r.name ?? r.username ?? '?'}
                  src={r.image ?? undefined}
                />
                <div className="min-w-0 flex-1">
                  <p className="font-display text-[13px] text-ink leading-tight">
                    {r.name ?? r.username}
                  </p>
                  <RatingStars value={r.stars} size="sm" />
                </div>
                <p className="shrink-0 font-mono text-[10px] uppercase tracking-[0.08em] text-ink-soft">
                  {formatDate(r.createdAt)}
                </p>
              </div>
              {r.comment ? (
                <p className="text-[13px] text-ink-muted leading-relaxed ml-9">
                  {r.comment}
                </p>
              ) : null}
            </article>
          ))}
        </div>
      ) : null}
    </section>
  )
}

function formatDate(date: Date | string): string {
  const d = typeof date === 'string' ? new Date(date) : date
  return d.toLocaleDateString('uz-UZ', { day: 'numeric', month: 'short' })
}
