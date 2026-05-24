'use client'

import { useState } from 'react'
import { Button, toast } from '@ilmmate/ui'
import { trpc } from '@/lib/trpc'

type Props = {
  roadmapId: string
  isPublic: boolean
  currentDescription: string | null
  onClose: () => void
  onChanged: () => void
}

export function RoadmapPublishDialog({
  roadmapId,
  isPublic,
  currentDescription,
  onClose,
  onChanged,
}: Props) {
  const [description, setDescription] = useState(currentDescription ?? '')

  const publishMutation = trpc.roadmap.publish.useMutation({
    onSuccess: () => {
      toast.success('Reja ommaviy qilindi')
      onChanged()
    },
    onError: (err) => toast.error(err.message),
  })

  const unpublishMutation = trpc.roadmap.unpublish.useMutation({
    onSuccess: () => {
      toast.success('Reja yopildi (endi ommaviy emas)')
      onChanged()
    },
    onError: (err) => toast.error(err.message),
  })

  const handlePublish = () => {
    if (description.trim().length < 20) {
      toast.error("Tavsif kamida 20 ta belgi bo'lsin")
      return
    }
    publishMutation.mutate({
      roadmapId,
      description: description.trim(),
    })
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-ink/40 backdrop-blur-sm"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose()
      }}
    >
      <div className="w-full max-w-md rounded-[var(--radius)] bg-cream border border-border shadow-elevated p-6 max-h-[90vh] overflow-y-auto">
        <div className="flex items-center justify-between mb-5">
          <p className="font-mono text-[11px] uppercase tracking-[0.14em] text-ink-soft">
            {isPublic ? 'Boshqarish' : 'Ulashish'}
          </p>
          <button
            type="button"
            onClick={onClose}
            aria-label="Yopish"
            className="text-ink-soft hover:text-ink text-[18px] leading-none"
          >
            ×
          </button>
        </div>

        <h2 className="font-display text-[24px] leading-tight tracking-tight text-ink mb-2">
          {isPublic ? 'Reja ommaviy' : "Rejani ommaviy qilish"}
        </h2>

        {isPublic ? (
          <>
            <p className="text-[14px] text-ink-muted mb-6">
              Bu reja ommaviy. Boshqa foydalanuvchilar uni qabul qilib o'z
              rejasiga aylantirishi mumkin.
            </p>
            <div className="flex gap-2">
              <Button
                variant="ghost"
                size="md"
                onClick={() =>
                  unpublishMutation.mutate({ roadmapId })
                }
                disabled={unpublishMutation.isPending}
              >
                {unpublishMutation.isPending ? 'Yopilmoqda…' : "Ommaviylikni yopish"}
              </Button>
              <Button variant="ghost" size="md" onClick={onClose}>
                Yopish
              </Button>
            </div>
          </>
        ) : (
          <>
            <p className="text-[13px] text-ink-muted mb-5">
              Sizning rejangiz boshqa o'quvchilarga foydali bo'lishi mumkin.
              Hozircha sizning progress'ingiz ko'rinmaydi — faqat reja tarkibi.
            </p>

            <label className="block mb-1.5 font-mono text-[10px] uppercase tracking-[0.1em] text-ink-soft">
              Tavsif (20-500 belgi)
            </label>
            <textarea
              value={description}
              onChange={(e) => setDescription(e.target.value.slice(0, 500))}
              placeholder="Bu reja kim uchun mos? Qanday natijaga olib keladi?"
              rows={3}
              className="w-full rounded-[var(--radius-sm)] border border-border bg-cream px-3 py-2 text-[14px] text-ink focus:outline-none focus:border-ink-soft resize-y mb-1"
            />
            <p className="mb-5 font-mono text-[10px] text-ink-soft">
              {description.length} / 500
            </p>

            <div className="flex gap-2">
              <Button
                size="md"
                onClick={handlePublish}
                disabled={
                  publishMutation.isPending || description.trim().length < 20
                }
                loading={publishMutation.isPending}
              >
                {publishMutation.isPending ? 'Ulashilmoqda…' : 'Ulashish →'}
              </Button>
              <Button variant="ghost" size="md" onClick={onClose}>
                Bekor qilish
              </Button>
            </div>
          </>
        )}
      </div>
    </div>
  )
}
