'use client'

import { ChatSection } from '@/components/chat-section'

/**
 * /companion — global AI study companion.
 *
 * Same ChatSection component as material chat, but without a documentId,
 * so it runs in general-tutor mode (not grounded in any single material).
 */
export default function CompanionPage() {
  return (
    <main className="mx-auto max-w-3xl px-5 py-8">
      <header className="mb-6">
        <h1 className="font-display text-[28px] text-ink">AI hamroh</h1>
        <p className="mt-1 text-[14px] text-ink-muted">
          Istalgan mavzu bo'yicha savol bering — tushuntirish, misol, mashq yoki reja.
        </p>
      </header>

      <ChatSection />
    </main>
  )
}
