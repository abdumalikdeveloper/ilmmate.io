'use client'

import { useState } from 'react'
import { Button, toast } from '@ilmmate/ui'
import { trpc } from '@/lib/trpc'

const SUBJECT_OPTIONS: Array<{ value: string; label: string }> = [
  { value: 'matematika', label: 'Matematika' },
  { value: 'fizika', label: 'Fizika' },
  { value: 'kimyo', label: 'Kimyo' },
  { value: 'biologiya', label: 'Biologiya' },
  { value: 'tarix', label: 'Tarix' },
  { value: 'geografiya', label: 'Geografiya' },
  { value: 'adabiyot', label: 'Adabiyot' },
  { value: 'ona-tili', label: "Ona tili" },
  { value: 'ingliz-tili', label: 'Ingliz tili' },
  { value: 'rus-tili', label: 'Rus tili' },
  { value: 'arab-tili', label: 'Arab tili' },
  { value: 'informatika', label: 'Informatika' },
  { value: 'iqtisod', label: 'Iqtisod' },
  { value: 'huquq', label: 'Huquq' },
  { value: 'falsafa', label: 'Falsafa' },
  { value: 'psixologiya', label: 'Psixologiya' },
  { value: 'tibbiyot', label: 'Tibbiyot' },
  { value: 'muhandislik', label: 'Muhandislik' },
  { value: 'dtm', label: 'DTM' },
  { value: 'ielts', label: 'IELTS' },
  { value: 'sat', label: 'SAT' },
  { value: 'boshqa', label: 'Boshqa' },
]

const GRADE_OPTIONS: Array<{ value: string; label: string }> = [
  { value: '', label: 'Tanlanmagan' },
  { value: '5', label: '5-sinf' },
  { value: '6', label: '6-sinf' },
  { value: '7', label: '7-sinf' },
  { value: '8', label: '8-sinf' },
  { value: '9', label: '9-sinf' },
  { value: '10', label: '10-sinf' },
  { value: '11', label: '11-sinf' },
  { value: 'oliy', label: 'Oliy ta\'lim' },
  { value: 'umumiy', label: 'Umumiy' },
]

type Props = {
  documentId: string
  isPublic: boolean
  onClose: () => void
  onPublished: () => void
}

export function PublishDialog({
  documentId,
  isPublic,
  onClose,
  onPublished,
}: Props) {
  const [subject, setSubject] = useState<string>('matematika')
  const [gradeLevel, setGradeLevel] = useState<string>('')
  const [description, setDescription] = useState<string>('')

  const publishMutation = trpc.library.publish.useMutation({
    onSuccess: () => {
      toast.success('Material kutubxonaga qo\'shildi!')
      onPublished()
    },
    onError: (err) => toast.error(err.message),
  })

  const unpublishMutation = trpc.library.unpublish.useMutation({
    onSuccess: () => {
      toast.success('Material kutubxonadan olib tashlandi')
      onPublished()
    },
    onError: (err) => toast.error(err.message),
  })

  const handlePublish = () => {
    if (description.trim().length < 20) {
      toast.error('Tavsif kamida 20 ta belgi bo\'lsin')
      return
    }
    publishMutation.mutate({
      documentId,
      subject: subject as any,
      gradeLevel: (gradeLevel || undefined) as any,
      description: description.trim(),
    })
  }

  const handleUnpublish = () => {
    if (!confirm('Materialni kutubxonadan olib tashlamoqchimisiz?')) return
    unpublishMutation.mutate({ documentId })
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
          {isPublic ? 'Material kutubxonada' : 'Kutubxonaga qo\'shish'}
        </h2>

        {isPublic ? (
          <>
            <p className="text-[14px] text-ink-muted mb-6">
              Bu material kutubxonada ommaviy. Hech kim ko'rishi va o'z javoniga
              saqlashi mumkin.
            </p>
            <div className="flex gap-2">
              <Button
                variant="ghost"
                size="md"
                onClick={handleUnpublish}
                disabled={unpublishMutation.isPending}
              >
                {unpublishMutation.isPending ? 'Olinmoqda…' : 'Kutubxonadan olish'}
              </Button>
              <Button variant="ghost" size="md" onClick={onClose}>
                Yopish
              </Button>
            </div>
          </>
        ) : (
          <>
            <p className="text-[13px] text-ink-muted mb-5">
              Materialingiz boshqa o'quvchilarga foydali bo'ladi. Ulashganingizdan
              keyin ham o'zingiz tomonida o'zgartirishingiz mumkin.
            </p>

            <label className="block mb-1.5 font-mono text-[10px] uppercase tracking-[0.1em] text-ink-soft">
              Fan
            </label>
            <select
              value={subject}
              onChange={(e) => setSubject(e.target.value)}
              className="w-full rounded-[var(--radius-sm)] border border-border bg-cream px-3 py-2 text-[14px] text-ink focus:outline-none focus:border-ink-soft mb-4"
            >
              {SUBJECT_OPTIONS.map((opt) => (
                <option key={opt.value} value={opt.value}>
                  {opt.label}
                </option>
              ))}
            </select>

            <label className="block mb-1.5 font-mono text-[10px] uppercase tracking-[0.1em] text-ink-soft">
              Daraja <span className="text-ink-soft">(ixtiyoriy)</span>
            </label>
            <select
              value={gradeLevel}
              onChange={(e) => setGradeLevel(e.target.value)}
              className="w-full rounded-[var(--radius-sm)] border border-border bg-cream px-3 py-2 text-[14px] text-ink focus:outline-none focus:border-ink-soft mb-4"
            >
              {GRADE_OPTIONS.map((opt) => (
                <option key={opt.value} value={opt.value}>
                  {opt.label}
                </option>
              ))}
            </select>

            <label className="block mb-1.5 font-mono text-[10px] uppercase tracking-[0.1em] text-ink-soft">
              Tavsif (20-500 belgi)
            </label>
            <textarea
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Material qaysi mavzularni qamrab oladi? Kim uchun foydali?"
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
                disabled={publishMutation.isPending || description.trim().length < 20}
                loading={publishMutation.isPending}
              >
                {publishMutation.isPending
                  ? 'Ulashilmoqda…'
                  : 'Kutubxonaga qo\'shish →'}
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
