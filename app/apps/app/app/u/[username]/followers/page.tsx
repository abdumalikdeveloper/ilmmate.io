'use client'

import { useParams } from 'next/navigation'
import Link from 'next/link'
import { Avatar } from '@ilmmate/ui'
import { trpc } from '@/lib/trpc'

export default function FollowersPage() {
  const params = useParams<{ username: string }>()
  const username = params.username

  const query = trpc.follow.listFollowers.useQuery({ username })

  return (
    <main className="mx-auto max-w-2xl px-6 py-10">
      <Link
        href={`/u/${username}`}
        className="font-mono text-[11px] uppercase tracking-[0.12em] text-ink-soft hover:text-ink no-underline"
      >
        ← @{username}
      </Link>

      <header className="mt-6 mb-8">
        <p className="font-mono text-[11px] uppercase tracking-[0.14em] text-ink-soft">
          Kuzatuvchilar
        </p>
        <h1 className="mt-1 font-display text-[32px] leading-tight tracking-tight text-ink">
          @{username} ni <em className="italic text-green-mid">kuzatadiganlar</em>
        </h1>
      </header>

      {query.isLoading ? (
        <p className="text-[14px] text-ink-soft">Yuklanmoqda…</p>
      ) : !query.data || query.data.length === 0 ? (
        <p className="text-[14px] text-ink-muted text-center py-8">
          Hozircha hech kim kuzatmayapti.
        </p>
      ) : (
        <ul className="space-y-2">
          {query.data.map((f) => (
            <li key={f.username}>
              <Link
                href={`/u/${f.username}`}
                className="flex items-center gap-3 rounded-[var(--radius-sm)] border border-border bg-surface-card p-3 no-underline transition-all hover:border-ink-soft"
              >
                <Avatar size="sm" name={f.name ?? f.username ?? '?'} src={f.image ?? undefined} />
                <div className="min-w-0 flex-1">
                  <p className="font-display text-[14px] text-ink leading-tight">
                    {f.name ?? f.username}
                  </p>
                  <p className="font-mono text-[10px] uppercase tracking-[0.08em] text-ink-soft">
                    @{f.username}
                  </p>
                </div>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </main>
  )
}
