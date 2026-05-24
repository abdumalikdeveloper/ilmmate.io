'use client'

import { useCallback, useRef, useState } from 'react'
import { useRouter } from 'next/navigation'
import { Button, toast } from '@ilmmate/ui'
import { trpc } from '@/lib/trpc'

/**
 * Upload dropzone — drag-and-drop PDF/DOCX/PPTX/image, or paste-text fallback.
 *
 * Flow for file upload:
 *   1. User drops/selects a file
 *   2. Client-side validation (MIME, size)
 *   3. POST /trpc/document.createUploadIntent → presigned URL + documentId
 *   4. PUT file to presigned URL (direct to R2)
 *   5. POST /trpc/document.confirmUpload
 *   6. Redirect to /materials/[id]
 *
 * Flow for paste-text:
 *   1. User toggles to text mode and pastes content
 *   2. POST /trpc/document.createFromText
 *   3. Redirect to /materials/[id]
 */

const ALLOWED_MIME = {
  'application/pdf': { ext: 'pdf', maxMb: 50 },
  'application/vnd.openxmlformats-officedocument.wordprocessingml.document': {
    ext: 'docx',
    maxMb: 25,
  },
  'application/vnd.openxmlformats-officedocument.presentationml.presentation': {
    ext: 'pptx',
    maxMb: 40,
  },
  'image/png': { ext: 'png', maxMb: 15 },
  'image/jpeg': { ext: 'jpg', maxMb: 15 },
  'image/webp': { ext: 'webp', maxMb: 15 },
  'audio/mpeg': { ext: 'mp3', maxMb: 50 },
  'audio/wav': { ext: 'wav', maxMb: 50 },
  'audio/mp4': { ext: 'm4a', maxMb: 50 },
  'audio/ogg': { ext: 'ogg', maxMb: 50 },
  'audio/webm': { ext: 'weba', maxMb: 50 },
} as const

type Mode = 'file' | 'text' | 'youtube'

export function UploadDropzone() {
  const router = useRouter()
  const fileInputRef = useRef<HTMLInputElement>(null)
  const [mode, setMode] = useState<Mode>('file')
  const [isDragging, setIsDragging] = useState(false)
  const [isUploading, setIsUploading] = useState(false)
  const [uploadProgress, setUploadProgress] = useState(0)

  // Text mode state
  const [textTitle, setTextTitle] = useState('')
  const [textContent, setTextContent] = useState('')

  // YouTube mode state
  const [youtubeUrl, setYoutubeUrl] = useState('')
  const [youtubeTitle, setYoutubeTitle] = useState('')

  const intentMutation = trpc.document.createUploadIntent.useMutation()
  const confirmMutation = trpc.document.confirmUpload.useMutation()
  const textMutation = trpc.document.createFromText.useMutation()
  const youtubeMutation = trpc.document.createFromYoutube.useMutation()

  const handleFile = useCallback(
    async (file: File) => {
      // Normalize a few MIME variants browsers report inconsistently.
      let mime = file.type
      if (mime === 'audio/x-m4a' || mime === 'audio/aac') mime = 'audio/mp4'
      if (mime === 'audio/mp3') mime = 'audio/mpeg'
      if (mime === 'audio/x-wav') mime = 'audio/wav'

      // Validate MIME
      const typeInfo = ALLOWED_MIME[mime as keyof typeof ALLOWED_MIME]
      if (!typeInfo) {
        toast.error(
          "Faqat PDF, Word, PowerPoint, rasm yoki audio fayllar qabul qilinadi.",
        )
        return
      }

      // Validate size
      const maxBytes = typeInfo.maxMb * 1024 * 1024
      if (file.size > maxBytes) {
        toast.error(`Fayl hajmi ${typeInfo.maxMb} MB dan oshmasin.`)
        return
      }

      setIsUploading(true)
      setUploadProgress(0)

      try {
        // 1. Create upload intent (DB row + presigned URL)
        const intent = await intentMutation.mutateAsync({
          filename: file.name,
          mimeType: mime as keyof typeof ALLOWED_MIME,
          sizeBytes: file.size,
          title: file.name.replace(/\.[^/.]+$/, ''), // strip extension
        })

        // 2. PUT to R2 — use XHR for progress tracking
        await new Promise<void>((resolve, reject) => {
          const xhr = new XMLHttpRequest()
          xhr.open('PUT', intent.uploadUrl)
          xhr.setRequestHeader('Content-Type', mime)

          xhr.upload.onprogress = (e) => {
            if (e.lengthComputable) {
              setUploadProgress(Math.round((e.loaded / e.total) * 100))
            }
          }
          xhr.onload = () => {
            if (xhr.status >= 200 && xhr.status < 300) resolve()
            else reject(new Error(`Upload failed: ${xhr.status}`))
          }
          xhr.onerror = () => reject(new Error('Tarmoq xatosi'))
          xhr.send(file)
        })

        // 3. Confirm upload
        await confirmMutation.mutateAsync({ documentId: intent.documentId })

        toast.success("Material yuklandi!")
        router.push(`/materials/${intent.documentId}`)
      } catch (err) {
        toast.error(
          err instanceof Error ? err.message : "Yuklashda xatolik yuz berdi.",
        )
        setIsUploading(false)
      }
    },
    [intentMutation, confirmMutation, router],
  )

  // ─── Drag handlers ───

  const onDragOver = useCallback((e: React.DragEvent) => {
    e.preventDefault()
    e.stopPropagation()
    setIsDragging(true)
  }, [])

  const onDragLeave = useCallback((e: React.DragEvent) => {
    e.preventDefault()
    e.stopPropagation()
    setIsDragging(false)
  }, [])

  const onDrop = useCallback(
    (e: React.DragEvent) => {
      e.preventDefault()
      e.stopPropagation()
      setIsDragging(false)
      const file = e.dataTransfer.files[0]
      if (file) handleFile(file)
    },
    [handleFile],
  )

  const onFileSelect = useCallback(
    (e: React.ChangeEvent<HTMLInputElement>) => {
      const file = e.target.files?.[0]
      if (file) handleFile(file)
    },
    [handleFile],
  )

  // ─── Text mode submit ───

  const handleTextSubmit = useCallback(async () => {
    if (textContent.trim().length < 20) {
      toast.error("Matn kamida 20 ta belgidan iborat bo'lsin.")
      return
    }
    if (textTitle.trim().length < 1) {
      toast.error("Sarlavhani kiriting.")
      return
    }

    setIsUploading(true)
    try {
      const result = await textMutation.mutateAsync({
        title: textTitle.trim(),
        rawText: textContent.trim(),
      })
      toast.success("Material saqlandi!")
      router.push(`/materials/${result.documentId}`)
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Xatolik yuz berdi.")
      setIsUploading(false)
    }
  }, [textContent, textTitle, textMutation, router])

  // ─── YouTube mode submit ───

  const handleYoutubeSubmit = useCallback(async () => {
    const url = youtubeUrl.trim()
    if (url.length < 5) {
      toast.error("YouTube havolasini kiriting.")
      return
    }

    setIsUploading(true)
    try {
      const result = await youtubeMutation.mutateAsync({
        url,
        title: youtubeTitle.trim() || undefined,
      })
      toast.success("Transkript yuklab olindi!")
      router.push(`/materials/${result.documentId}`)
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Xatolik yuz berdi.")
      setIsUploading(false)
    }
  }, [youtubeUrl, youtubeTitle, youtubeMutation, router])

  // ─── Render ───

  return (
    <div className="w-full max-w-2xl">
      {/* Mode toggle */}
      <div className="mb-5 inline-flex rounded-[var(--radius-sm)] border border-border bg-surface p-1">
        <button
          type="button"
          onClick={() => setMode('file')}
          disabled={isUploading}
          className={[
            'px-4 py-1.5 text-[13px] rounded-[calc(var(--radius-sm)_-_4px)] transition-colors',
            mode === 'file'
              ? 'bg-cream text-ink shadow-[0_1px_2px_rgba(26,26,15,0.05)]'
              : 'text-ink-muted hover:text-ink',
          ].join(' ')}
        >
          Fayl yuklash
        </button>
        <button
          type="button"
          onClick={() => setMode('text')}
          disabled={isUploading}
          className={[
            'px-4 py-1.5 text-[13px] rounded-[calc(var(--radius-sm)_-_4px)] transition-colors',
            mode === 'text'
              ? 'bg-cream text-ink shadow-[0_1px_2px_rgba(26,26,15,0.05)]'
              : 'text-ink-muted hover:text-ink',
          ].join(' ')}
        >
          Matn yopishtirish
        </button>
        <button
          type="button"
          onClick={() => setMode('youtube')}
          disabled={isUploading}
          className={[
            'px-4 py-1.5 text-[13px] rounded-[calc(var(--radius-sm)_-_4px)] transition-colors',
            mode === 'youtube'
              ? 'bg-cream text-ink shadow-[0_1px_2px_rgba(26,26,15,0.05)]'
              : 'text-ink-muted hover:text-ink',
          ].join(' ')}
        >
          YouTube havola
        </button>
      </div>

      {/* File mode */}
      {mode === 'file' ? (
        <div
          onDragOver={onDragOver}
          onDragLeave={onDragLeave}
          onDrop={onDrop}
          className={[
            'rounded-[var(--radius)] border-2 border-dashed p-12 text-center transition-all',
            isDragging
              ? 'border-green-mid bg-green-light/15'
              : 'border-border-strong bg-surface-card',
            isUploading ? 'pointer-events-none opacity-70' : '',
          ].join(' ')}
        >
          {!isUploading ? (
            <>
              <p className="font-display text-[22px] leading-tight tracking-tight text-ink">
                Faylni shu yerga tashlang
              </p>
              <p className="mt-2 text-[14px] text-ink-muted">
                PDF, Word, PowerPoint, rasm yoki audio
              </p>
              <Button
                className="mt-6"
                onClick={() => fileInputRef.current?.click()}
              >
                Fayl tanlash
              </Button>
              <input
                ref={fileInputRef}
                type="file"
                accept=".pdf,.docx,.pptx,.png,.jpg,.jpeg,.webp,.mp3,.wav,.m4a,.ogg,.weba,application/pdf,application/vnd.openxmlformats-officedocument.wordprocessingml.document,application/vnd.openxmlformats-officedocument.presentationml.presentation,image/png,image/jpeg,image/webp,audio/mpeg,audio/wav,audio/mp4,audio/ogg,audio/webm"
                onChange={onFileSelect}
                className="hidden"
              />
            </>
          ) : (
            <div className="space-y-3">
              <p className="font-mono text-[12px] uppercase tracking-widest text-ink-soft">
                Yuklanmoqda… {uploadProgress}%
              </p>
              <div className="mx-auto h-1.5 w-64 overflow-hidden rounded-pill bg-surface">
                <div
                  className="h-full rounded-pill bg-green-mid transition-all duration-200 ease-out"
                  style={{ width: `${uploadProgress}%` }}
                />
              </div>
            </div>
          )}
        </div>
      ) : null}

      {/* Text mode */}
      {mode === 'text' ? (
        <div className="rounded-[var(--radius)] border border-border bg-surface-card p-6">
          <label className="block mb-1.5 font-mono text-[11px] uppercase tracking-[0.12em] text-ink-soft">
            Sarlavha
          </label>
          <input
            type="text"
            value={textTitle}
            onChange={(e) => setTextTitle(e.target.value)}
            disabled={isUploading}
            placeholder="Masalan: Fizika konspekti"
            className="w-full rounded-[var(--radius-sm)] border border-border bg-cream px-3 py-2 text-[14px] text-ink placeholder:text-ink-soft focus:outline-none focus:border-green-mid"
          />

          <label className="block mt-5 mb-1.5 font-mono text-[11px] uppercase tracking-[0.12em] text-ink-soft">
            Matn
          </label>
          <textarea
            value={textContent}
            onChange={(e) => setTextContent(e.target.value)}
            disabled={isUploading}
            placeholder="Matnni shu yerga yopishtiring…"
            rows={10}
            className="w-full rounded-[var(--radius-sm)] border border-border bg-cream px-3 py-2 text-[14px] text-ink placeholder:text-ink-soft focus:outline-none focus:border-green-mid resize-y"
          />
          <p className="mt-1.5 text-[12px] text-ink-soft">
            {textContent.length} belgi · kamida 20 ta kerak
          </p>

          <Button
            className="mt-5"
            onClick={handleTextSubmit}
            disabled={isUploading || textContent.trim().length < 20 || !textTitle.trim()}
            loading={isUploading}
          >
            Saqlash →
          </Button>
        </div>
      ) : null}

      {/* YouTube mode */}
      {mode === 'youtube' ? (
        <div className="rounded-[var(--radius)] border border-border bg-surface-card p-6">
          <label className="block mb-1.5 font-mono text-[11px] uppercase tracking-[0.12em] text-ink-soft">
            YouTube havola
          </label>
          <input
            type="url"
            value={youtubeUrl}
            onChange={(e) => setYoutubeUrl(e.target.value)}
            disabled={isUploading}
            placeholder="https://www.youtube.com/watch?v=..."
            className="w-full rounded-[var(--radius-sm)] border border-border bg-cream px-3 py-2 text-[14px] text-ink placeholder:text-ink-soft focus:outline-none focus:border-green-mid"
          />
          <p className="mt-1.5 text-[12px] text-ink-soft">
            Video transkripti olinadi. Subtitri bor videolar uchun ishlaydi.
          </p>

          <label className="block mt-5 mb-1.5 font-mono text-[11px] uppercase tracking-[0.12em] text-ink-soft">
            Sarlavha <span className="text-ink-soft">(ixtiyoriy)</span>
          </label>
          <input
            type="text"
            value={youtubeTitle}
            onChange={(e) => setYoutubeTitle(e.target.value)}
            disabled={isUploading}
            placeholder="Avtomatik aniqlanadi, lekin o'zingiz tanlashingiz ham mumkin"
            className="w-full rounded-[var(--radius-sm)] border border-border bg-cream px-3 py-2 text-[14px] text-ink placeholder:text-ink-soft focus:outline-none focus:border-green-mid"
          />

          <Button
            className="mt-5"
            onClick={handleYoutubeSubmit}
            disabled={isUploading || youtubeUrl.trim().length < 5}
            loading={isUploading}
          >
            {isUploading ? 'Yuklanmoqda…' : 'Transkriptni olish →'}
          </Button>

          <p className="mt-4 text-[11px] text-ink-soft">
            <span aria-hidden>ⓘ</span> Eslatma: faqat subtitri yoki avtomatik
            taniqli yozuvi bor videolar ishlaydi. Musiqa va dialogsiz videolar
            uchun mos emas.
          </p>
        </div>
      ) : null}
    </div>
  )
}
