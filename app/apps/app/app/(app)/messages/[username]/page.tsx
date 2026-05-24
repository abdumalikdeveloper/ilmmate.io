'use client'

import { useEffect, useRef, useState } from 'react'
import { useParams } from 'next/navigation'
import Link from 'next/link'
import { Avatar, Button, toast } from '@ilmmate/ui'
import { trpc } from '@/lib/trpc'

/**
 * /messages/[username] — single conversation.
 *
 * Polls every 5 seconds for new messages. Marks as read on mount.
 */
export default function ConversationPage() {
  const params = useParams<{ username: string }>()
  const username = params.username

  const utils = trpc.useUtils()
  const [draft, setDraft] = useState('')

  const canDMQuery = trpc.buddy.canDM.useQuery({ username })
  const convQuery = trpc.buddy.getConversation.useQuery(
    { withUsername: username, limit: 100 },
    { refetchInterval: 5000 },
  )

  const sendMutation = trpc.buddy.send.useMutation({
    onSuccess: () => {
      setDraft('')
      utils.buddy.getConversation.invalidate({ withUsername: username })
      utils.buddy.listConversations.invalidate()
      utils.buddy.unreadCount.invalidate()
    },
    onError: (err) => toast.error(err.message),
  })

  const markReadMutation = trpc.buddy.markRead.useMutation({
    onSuccess: () => {
      utils.buddy.listConversations.invalidate()
      utils.buddy.unreadCount.invalidate()
    },
  })

  // Mark as read on mount and when new messages arrive
  useEffect(() => {
    markReadMutation.mutate({ withUsername: username })
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [username, convQuery.data?.messages.length])

  // Auto-scroll to bottom on new messages
  const scrollRef = useRef<HTMLDivElement>(null)
  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight
    }
  }, [convQuery.data?.messages.length])

  // Get my user id for "isMine" check
  const meQuery = trpc.user.me.useQuery(undefined, { staleTime: Infinity })

  const partner = convQuery.data?.partner
  const messages = convQuery.data?.messages ?? []
  const canSend = canDMQuery.data?.allowed ?? false

  return (
    <main className="mx-auto max-w-2xl px-6 py-6 flex flex-col h-[calc(100vh-80px)]">
      <Link
        href="/messages"
        className="font-mono text-[11px] uppercase tracking-[0.12em] text-ink-soft hover:text-ink no-underline mb-3"
      >
        ← Xabarlar
      </Link>

      {/* Header */}
      {partner ? (
        <div className="flex items-center gap-3 mb-4 pb-4 border-b border-border">
          <Avatar
            size="sm"
            name={partner.name ?? partner.username ?? '?'}
            src={partner.image ?? undefined}
          />
          <div className="min-w-0 flex-1">
            <Link
              href={`/u/${partner.username}`}
              className="font-display text-[16px] text-ink no-underline hover:underline"
            >
              {partner.name ?? partner.username}
            </Link>
            <p className="font-mono text-[10px] uppercase tracking-[0.08em] text-ink-soft">
              @{partner.username}
            </p>
          </div>
        </div>
      ) : (
        <div className="mb-4 pb-4 border-b border-border h-12 ilmmate-skeleton rounded" />
      )}

      {/* Messages */}
      <div
        ref={scrollRef}
        className="flex-1 overflow-y-auto space-y-2 pb-4"
      >
        {convQuery.isLoading ? (
          <p className="text-[13px] text-ink-soft text-center py-8">
            Yuklanmoqda...
          </p>
        ) : messages.length === 0 ? (
          <p className="text-[13px] text-ink-soft text-center py-8">
            Suhbat hali boshlanmagan. Birinchi xabarni yuboring.
          </p>
        ) : (
          messages.map((m) => (
            <MessageBubble
              key={m.id}
              body={m.body}
              isMine={m.fromUserId === meQuery.data?.id}
              createdAt={m.createdAt}
              read={!!m.readAt}
            />
          ))
        )}
      </div>

      {/* Input */}
      {canDMQuery.data && !canSend ? (
        <div className="rounded-[var(--radius-sm)] border border-yellow bg-yellow-soft/30 px-4 py-3 text-center">
          <p className="text-[13px] text-ink">
            {canDMQuery.data.reason === 'blocked'
              ? 'Bu foydalanuvchi sizni bloklagan'
              : canDMQuery.data.reason === 'no_relationship'
                ? "Xabar yozish uchun ikkalangiz ham buddy izlashda bo'lishingiz yoki bir-biringizni kuzatishingiz kerak"
                : "Xabar yuborib bo'lmadi"}
          </p>
        </div>
      ) : (
        <div className="border-t border-border pt-3 flex gap-2">
          <textarea
            value={draft}
            onChange={(e) => setDraft(e.target.value.slice(0, 2000))}
            placeholder="Xabar yozing..."
            rows={2}
            className="flex-1 rounded-[var(--radius-sm)] border border-border bg-cream px-3 py-2 text-[14px] text-ink focus:outline-none focus:border-ink-soft resize-none"
            onKeyDown={(e) => {
              if (e.key === 'Enter' && !e.shiftKey) {
                e.preventDefault()
                if (draft.trim().length > 0) {
                  sendMutation.mutate({
                    toUsername: username,
                    body: draft.trim(),
                  })
                }
              }
            }}
          />
          <Button
            size="md"
            onClick={() =>
              sendMutation.mutate({
                toUsername: username,
                body: draft.trim(),
              })
            }
            disabled={
              sendMutation.isPending ||
              draft.trim().length === 0 ||
              !canSend
            }
            loading={sendMutation.isPending}
          >
            Yuborish
          </Button>
        </div>
      )}
    </main>
  )
}

function MessageBubble({
  body,
  isMine,
  createdAt,
  read,
}: {
  body: string
  isMine: boolean
  createdAt: Date | string
  read: boolean
}) {
  return (
    <div
      className={[
        'flex',
        isMine ? 'justify-end' : 'justify-start',
      ].join(' ')}
    >
      <div
        className={[
          'max-w-[85%] rounded-[var(--radius-sm)] px-3 py-2 text-[14px] leading-relaxed',
          isMine
            ? 'bg-yellow-soft border border-orange text-ink'
            : 'bg-surface-card border border-border text-ink',
        ].join(' ')}
      >
        <p className="whitespace-pre-wrap break-words">{body}</p>
        <p
          className={[
            'mt-1 font-mono text-[9px] uppercase tracking-[0.08em]',
            isMine ? 'text-orange' : 'text-ink-soft',
          ].join(' ')}
        >
          {formatTime(createdAt)}
          {isMine ? (read ? ' · ✓✓' : ' · ✓') : ''}
        </p>
      </div>
    </div>
  )
}

function formatTime(date: Date | string): string {
  const d = typeof date === 'string' ? new Date(date) : date
  return d.toLocaleTimeString('uz-UZ', {
    hour: '2-digit',
    minute: '2-digit',
  })
}
