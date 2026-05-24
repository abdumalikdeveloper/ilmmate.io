'use client'

import Link from 'next/link'
import { trpc } from '@/lib/trpc'
import { EmptyState } from '@/components/empty-state'

/**
 * Quiz history — list of all attempts by the current user.
 * Shows score, document, date. Clickable → attempt detail.
 */
export default function QuizHistoryPage() {
  const query = trpc.quiz.listMyAttempts.useQuery()

  return (
    <main className="mx-auto max-w-3xl px-6 py-10">
      <header className="mb-8">
        <p className="font-mono text-[11px] uppercase tracking-[0.14em] text-ink-soft">
          Test tarixi
        </p>
        <h1 className="mt-1 font-display text-[36px] leading-tight tracking-tight text-ink">
          Mening testlarim
        </h1>
        <p className="mt-2 text-[14px] text-ink-muted">
          So'nggi 100 ta test natijasi. Eng yangidan boshlab tartiblangan.
        </p>
      </header>

      {query.isLoading ? (
        <div className="space-y-2">
          {[1, 2, 3, 4, 5].map((i) => (
            <div
              key={i}
              className="h-16 rounded-[var(--radius-sm)] ilmmate-skeleton"
            />
          ))}
        </div>
      ) : !query.data || query.data.length === 0 ? (
        <EmptyState
          icon="?"
          title="Hali test topshirilmagan"
          description="Material yuklab, undan test yarating va o'zingizni sinab ko'ring."
          action={{ label: 'Materialga o\'tish', href: '/materials' }}
        />
      ) : (
        <div className="space-y-2">
          {query.data.map((attempt) => {
            const pct = Math.round(attempt.scorePct)
            const tone =
              pct >= 80 ? 'green' : pct >= 50 ? 'orange' : 'red'
            return (
              <Link
                key={attempt.id}
                href={`/quiz/${attempt.quizId}`}
                className="flex items-center gap-4 rounded-[var(--radius-sm)] border border-border bg-surface-card px-5 py-4 no-underline transition-all hover:border-ink-soft hover:-translate-y-0.5"
              >
                {/* Score circle */}
                <div
                  className="shrink-0 flex items-center justify-center w-14 h-14 rounded-full font-display tabular-nums text-[18px]"
                  style={{
                    background:
                      tone === 'green'
                        ? 'rgba(154, 216, 114, 0.20)'
                        : tone === 'orange'
                          ? 'rgba(255, 160, 46, 0.18)'
                          : 'rgba(196, 71, 71, 0.18)',
                    color:
                      tone === 'green'
                        ? '#468432'
                        : tone === 'orange'
                          ? '#C77407'
                          : '#A03A3A',
                    border: `2px solid ${
                      tone === 'green'
                        ? '#9AD872'
                        : tone === 'orange'
                          ? '#FFA02E'
                          : '#C44747'
                    }`,
                  }}
                >
                  {pct}%
                </div>

                <div className="flex-1 min-w-0">
                  <p className="font-display text-[15px] text-ink truncate">
                    {attempt.quizTitle}
                  </p>
                  <p className="mt-1 font-mono text-[10px] uppercase tracking-[0.08em] text-ink-soft">
                    {attempt.correctCount} / {attempt.totalCount} to'g'ri ·{' '}
                    {formatDate(attempt.createdAt)}
                  </p>
                </div>

                <span className="text-ink-soft text-[18px] shrink-0">›</span>
              </Link>
            )
          })}
        </div>
      )}

      <div className="mt-10 text-center">
        <Link
          href="/dashboard"
          className="font-mono text-[11px] uppercase tracking-[0.12em] text-ink-soft hover:text-ink no-underline"
        >
          ← Bosh sahifaga
        </Link>
      </div>
    </main>
  )
}

function formatDate(date: Date | string): string {
  const d = typeof date === 'string' ? new Date(date) : date
  return d.toLocaleString('uz-UZ', {
    day: 'numeric',
    month: 'short',
    hour: '2-digit',
    minute: '2-digit',
  })
}
