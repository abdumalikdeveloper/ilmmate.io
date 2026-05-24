/**
 * YouTube transcript extraction.
 *
 * Uses the youtube-transcript package which scrapes the publicly available
 * transcript track. Works for most videos with auto-generated or manual
 * captions. Fails silently if the video has no captions or is region-locked.
 */

import { YoutubeTranscript } from 'youtube-transcript'
import { ExtractionError, type ExtractionResult } from './extract'

/**
 * Normalize a YouTube URL or ID into the video ID.
 *
 * Accepted formats:
 *   https://www.youtube.com/watch?v=VIDEO_ID
 *   https://youtu.be/VIDEO_ID
 *   https://www.youtube.com/embed/VIDEO_ID
 *   https://www.youtube.com/shorts/VIDEO_ID
 *   VIDEO_ID (11 chars)
 */
export function parseYoutubeId(input: string): string | null {
  const trimmed = input.trim()
  // Direct 11-char ID
  if (/^[a-zA-Z0-9_-]{11}$/.test(trimmed)) return trimmed

  // URL patterns
  const patterns = [
    /(?:youtube\.com\/watch\?v=|youtu\.be\/|youtube\.com\/embed\/|youtube\.com\/shorts\/)([a-zA-Z0-9_-]{11})/,
    /youtube\.com\/.*[?&]v=([a-zA-Z0-9_-]{11})/,
  ]
  for (const p of patterns) {
    const m = p.exec(trimmed)
    if (m) return m[1]
  }
  return null
}

/**
 * Fetch transcript for a YouTube video ID.
 *
 * Returns plain text with timestamps stripped, joined with spaces.
 * Each line is a separate caption.
 */
export async function extractFromYoutube(
  urlOrId: string,
): Promise<ExtractionResult & { videoId: string; title?: string }> {
  const videoId = parseYoutubeId(urlOrId)
  if (!videoId) {
    throw new ExtractionError("YouTube havolasi noto'g'ri")
  }

  let entries: Array<{ text: string; duration: number; offset: number }>
  try {
    // youtube-transcript returns an array of entries
    entries = (await YoutubeTranscript.fetchTranscript(videoId, {
      lang: 'uz',
    }).catch(() =>
      // Fallback to default language
      YoutubeTranscript.fetchTranscript(videoId),
    )) as typeof entries
  } catch (err) {
    const raw = err instanceof Error ? err.message : String(err)
    // Common: "No transcripts are available for this video"
    if (/no transcripts? (are )?available/i.test(raw)) {
      throw new ExtractionError(
        "Bu videoda subtitr yo'q. Subtitri yoki avtomatik yozuvi bor videoni tanlang.",
      )
    }
    if (/disabled/i.test(raw)) {
      throw new ExtractionError(
        "Videoda subtitr o'chirib qo'yilgan. Boshqa video sinab ko'ring.",
      )
    }
    if (/video unavailable|not found/i.test(raw)) {
      throw new ExtractionError("Video topilmadi yoki ochilmaydi.")
    }
    throw new ExtractionError(`Transkript olib bo'lmadi: ${raw}`)
  }

  if (!entries || entries.length === 0) {
    throw new ExtractionError(
      "Bu videoda subtitr (transcript) mavjud emas",
    )
  }

  // Join all entries. Decode HTML entities (transcripts use them sometimes).
  const text = entries
    .map((e) =>
      e.text
        .replace(/&amp;/g, '&')
        .replace(/&lt;/g, '<')
        .replace(/&gt;/g, '>')
        .replace(/&quot;/g, '"')
        .replace(/&#39;/g, "'")
        .replace(/&nbsp;/g, ' ')
        .trim(),
    )
    .filter(Boolean)
    .join(' ')

  if (!text || text.length < 30) {
    throw new ExtractionError("Transkript juda qisqa yoki bo'sh")
  }

  // Approximate duration from last entry
  const lastEntry = entries[entries.length - 1]
  const durationSec = lastEntry
    ? Math.round((lastEntry.offset + lastEntry.duration) / 1000)
    : 0

  return {
    text,
    pageCount: 1,
    wordCount: text.split(/\s+/).filter(Boolean).length,
    videoId,
    title: `YouTube · ${formatDuration(durationSec)}`,
  }
}

function formatDuration(seconds: number): string {
  if (seconds <= 0) return ''
  const m = Math.floor(seconds / 60)
  const s = seconds % 60
  return `${m}:${String(s).padStart(2, '0')}`
}
