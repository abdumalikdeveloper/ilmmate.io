'use client'

import { useEffect, useRef, useState } from 'react'
import { Button, toast } from '@ilmmate/ui'
import { trpc } from '@/lib/trpc'
import { MarkdownText } from '@/components/markdown-text'

/**
 * ChatSection — conversational AI study companion.
 *
 * Two modes via the `documentId` prop:
 *   - documentId set → material chat (AI grounded in that material)
 *   - documentId undefined → global study companion
 *
 * History is loaded from and persisted to the server. Sending a message
 * appends it, calls the AI, and shows the reply. Minimal, symbolic UI in
 * the ilmmate palette.
 */

type Msg = { id: string; role: 'user' | 'assistant'; content: string }

export function ChatSection({ documentId }: { documentId?: string }) {
  const [conversationId, setConversationId] = useState<string | null>(null)
  const [messages, setMessages] = useState<Msg[]>([])
  const [input, setInput] = useState('')
  const [isReplying, setIsReplying] = useState(false)
  const [isLoading, setIsLoading] = useState(true)

  const scrollRef = useRef<HTMLDivElement>(null)
  const getOrCreate = trpc.chat.getOrCreateConversation.useMutation()
  const sendMessage = trpc.chat.sendMessage.useMutation()
  const clearConv = trpc.chat.clearConversation.useMutation()

  // Load (or create) the conversation on mount
  useEffect(() => {
    let cancelled = false
    ;(async () => {
      try {
        const res = await getOrCreate.mutateAsync({ documentId })
        if (cancelled) return
        setConversationId(res.conversation.id)
        setMessages(
          res.messages.map((m) => ({ id: m.id, role: m.role, content: m.content })),
        )
      } catch {
        if (!cancelled) toast.error("Suhbatni yuklab bo'lmadi")
      } finally {
        if (!cancelled) setIsLoading(false)
      }
    })()
    return () => {
      cancelled = true
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [documentId])

  // Auto-scroll to bottom when messages change
  useEffect(() => {
    scrollRef.current?.scrollTo({ top: scrollRef.current.scrollHeight, behavior: 'smooth' })
  }, [messages, isReplying])

  async function handleSend() {
    const text = input.trim()
    if (!text || !conversationId || isReplying) return

    setInput('')
    const userMsg: Msg = { id: `tmp-${Date.now()}`, role: 'user', content: text }
    setMessages((m) => [...m, userMsg])
    setIsReplying(true)

    try {
      const res = await sendMessage.mutateAsync({ conversationId, content: text })
      setMessages((m) => [
        ...m,
        { id: res.reply.id, role: 'assistant', content: res.reply.content },
      ])
    } catch (err) {
      toast.error(
        err instanceof Error ? err.message : "Javob olishda xatolik",
      )
      // Roll back the optimistic user message on hard failure
      setMessages((m) => m.filter((x) => x.id !== userMsg.id))
      setInput(text)
    } finally {
      setIsReplying(false)
    }
  }

  async function handleClear() {
    if (!conversationId) return
    if (!confirm("Suhbat tarixini tozalashni xohlaysizmi?")) return
    try {
      await clearConv.mutateAsync({ conversationId })
      setMessages([])
    } catch {
      toast.error("Tozalab bo'lmadi")
    }
  }

  function onKeyDown(e: React.KeyboardEvent<HTMLTextAreaElement>) {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault()
      void handleSend()
    }
  }

  const placeholder = documentId
    ? "Material bo'yicha savol bering…"
    : "Istalgan mavzuda savol bering…"

  const emptyHint = documentId
    ? "Bu material bo'yicha AI bilan suhbatlashing. Masalan: \u201cAsosiy g'oyani tushuntir\u201d yoki \u201cMenga 5 ta savol ber\u201d."
    : "AI o'quv hamrohingiz bilan suhbatlashing. Istalgan mavzu bo'yicha savol bering, tushuntirish yoki mashq so'rang."

  return (
    <section className="rounded-2xl border border-border bg-cream">
      {/* Header */}
      <div className="flex items-center justify-between border-b border-border px-5 py-3.5">
        <div className="flex items-center gap-2.5">
          <span aria-hidden className="h-2 w-2 rounded-full bg-green-mid" />
          <h2 className="font-display text-[17px] text-ink">AI hamroh</h2>
        </div>
        {messages.length > 0 ? (
          <button
            onClick={handleClear}
            className="font-mono text-[11px] uppercase tracking-wide text-ink-soft hover:text-ink"
          >
            Tozalash
          </button>
        ) : null}
      </div>

      {/* Messages */}
      <div
        ref={scrollRef}
        className="flex max-h-[480px] min-h-[200px] flex-col gap-4 overflow-y-auto px-5 py-5"
      >
        {isLoading ? (
          <div className="ilmmate-skeleton h-16 rounded-xl" />
        ) : messages.length === 0 ? (
          <p className="my-auto text-center text-[13px] leading-relaxed text-ink-muted">
            {emptyHint}
          </p>
        ) : (
          messages.map((m) =>
            m.role === 'user' ? (
              <div key={m.id} className="flex justify-end">
                <div className="max-w-[80%] rounded-2xl rounded-br-md bg-green-mid/12 px-4 py-2.5 text-[14px] leading-relaxed text-ink">
                  {m.content}
                </div>
              </div>
            ) : (
              <div key={m.id} className="flex justify-start">
                <div className="max-w-[88%] rounded-2xl rounded-bl-md bg-surface px-4 py-2.5 text-[14px] leading-relaxed text-ink">
                  <MarkdownText text={m.content} />
                </div>
              </div>
            ),
          )
        )}
        {isReplying ? (
          <div className="flex justify-start">
            <div className="rounded-2xl rounded-bl-md bg-surface px-4 py-3">
              <span className="inline-flex gap-1">
                <span className="h-1.5 w-1.5 animate-bounce rounded-full bg-ink-soft [animation-delay:-0.3s]" />
                <span className="h-1.5 w-1.5 animate-bounce rounded-full bg-ink-soft [animation-delay:-0.15s]" />
                <span className="h-1.5 w-1.5 animate-bounce rounded-full bg-ink-soft" />
              </span>
            </div>
          </div>
        ) : null}
      </div>

      {/* Composer */}
      <div className="border-t border-border p-3">
        <div className="flex items-end gap-2">
          <textarea
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={onKeyDown}
            placeholder={placeholder}
            rows={1}
            disabled={isLoading || !conversationId}
            className="max-h-32 flex-1 resize-none rounded-xl border border-border bg-cream px-3.5 py-2.5 text-[14px] text-ink outline-none transition-colors placeholder:text-ink-soft focus:border-green-mid disabled:opacity-50"
          />
          <Button
            onClick={handleSend}
            disabled={!input.trim() || isReplying || isLoading}
            className="shrink-0"
          >
            Yuborish
          </Button>
        </div>
        <p className="mt-1.5 px-1 font-mono text-[10px] text-ink-soft">
          Enter — yuborish, Shift+Enter — yangi qator
        </p>
      </div>
    </section>
  )
}
