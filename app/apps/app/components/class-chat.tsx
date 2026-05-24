'use client'

import { useEffect, useRef, useState } from 'react'
import { Button, toast } from '@ilmmate/ui'
import { trpc } from '@/lib/trpc'

/**
 * ClassChat — simple group chat for a class. Polls for new messages while
 * open. Members post; everyone sees author + message.
 */
export function ClassChat({ classId }: { classId: string }) {
  const [input, setInput] = useState('')
  const scrollRef = useRef<HTMLDivElement>(null)
  const utils = trpc.useUtils()

  const meQuery = trpc.user.me.useQuery()
  const listQuery = trpc.class.listMessages.useQuery(
    { classId, limit: 50 },
    { refetchInterval: 10_000 },
  )
  const post = trpc.class.postMessage.useMutation({
    onSuccess: () => {
      setInput('')
      utils.class.listMessages.invalidate({ classId })
    },
    onError: (e) => toast.error(e.message),
  })

  const messages = listQuery.data ?? []
  const myId = meQuery.data?.id

  useEffect(() => {
    scrollRef.current?.scrollTo({
      top: scrollRef.current.scrollHeight,
      behavior: 'smooth',
    })
  }, [messages.length])

  function send() {
    const body = input.trim()
    if (!body || post.isPending) return
    post.mutate({ classId, body })
  }

  return (
    <section className="rounded-2xl border border-border bg-cream">
      <div className="border-b border-border px-5 py-3.5">
        <h2 className="font-display text-[17px] text-ink">Sinf chati</h2>
      </div>

      <div
        ref={scrollRef}
        className="flex max-h-[420px] min-h-[180px] flex-col gap-3 overflow-y-auto px-5 py-4"
      >
        {listQuery.isLoading ? (
          <div className="ilmmate-skeleton h-12 rounded-lg" />
        ) : messages.length === 0 ? (
          <p className="my-auto text-center text-[13px] text-ink-muted">
            Hali xabar yo'q. Birinchi bo'lib yozing!
          </p>
        ) : (
          messages.map((m) => {
            const mine = m.userId === myId
            return (
              <div
                key={m.id}
                className={mine ? 'flex justify-end' : 'flex justify-start'}
              >
                <div className="max-w-[80%]">
                  {!mine ? (
                    <p className="mb-0.5 px-1 font-mono text-[10px] text-ink-soft">
                      {m.username}
                    </p>
                  ) : null}
                  <div
                    className={[
                      'rounded-2xl px-3.5 py-2 text-[14px] leading-relaxed',
                      mine
                        ? 'rounded-br-md bg-green-mid/12 text-ink'
                        : 'rounded-bl-md bg-surface text-ink',
                    ].join(' ')}
                  >
                    {m.body}
                  </div>
                </div>
              </div>
            )
          })
        )}
      </div>

      <div className="border-t border-border p-3">
        <div className="flex items-end gap-2">
          <textarea
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter' && !e.shiftKey) {
                e.preventDefault()
                send()
              }
            }}
            placeholder="Xabar yozing…"
            rows={1}
            className="max-h-32 flex-1 resize-none rounded-xl border border-border bg-cream px-3.5 py-2.5 text-[14px] text-ink outline-none transition-colors placeholder:text-ink-soft focus:border-green-mid"
          />
          <Button
            onClick={send}
            disabled={!input.trim() || post.isPending}
            className="shrink-0"
          >
            Yuborish
          </Button>
        </div>
      </div>
    </section>
  )
}
