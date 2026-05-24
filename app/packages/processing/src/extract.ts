/**
 * Text extraction — pulls plaintext from PDF and DOCX files.
 *
 * Both extractors normalize whitespace and strip control characters before
 * returning, so downstream LLM prompts receive clean input.
 *
 * Limits:
 *  - PDF: pdf-parse processes the whole document in memory. For our 50 MB
 *    cap that's fine but if we raise it later we'll need streaming.
 *  - DOCX: mammoth converts the XML body to plaintext (no styles, no images).
 */

import mammoth from 'mammoth'
import pdfParse from 'pdf-parse'
import { fetchObject } from '@ilmmate/storage'

export type ExtractionResult = {
  text: string
  /** Page count for PDFs, paragraph count for DOCX. Best-effort. */
  pageCount?: number
  /** Approximate token count (chars / 4). Good enough for LLM budgeting. */
  approxTokens: number
}

export class ExtractionError extends Error {
  constructor(
    message: string,
    public readonly cause?: unknown,
  ) {
    super(message)
    this.name = 'ExtractionError'
  }
}

/** Strip control chars, collapse whitespace, trim. */
function normalize(text: string): string {
  return text
    .replace(/[\x00-\x08\x0B\x0C\x0E-\x1F]/g, '') // control chars
    .replace(/\r\n/g, '\n')                       // CRLF → LF
    .replace(/[ \t]+/g, ' ')                      // collapse spaces/tabs
    .replace(/\n{3,}/g, '\n\n')                   // collapse blank lines
    .trim()
}

/** Rough token estimate (1 token ≈ 4 chars for English/Uzbek). */
function approxTokenCount(text: string): number {
  return Math.ceil(text.length / 4)
}

// ─── PDF ───

export async function extractFromPdf(buffer: Buffer): Promise<ExtractionResult> {
  try {
    const result = await pdfParse(buffer)
    const text = normalize(result.text ?? '')
    if (text.length === 0) {
      throw new ExtractionError("PDF dan matn topilmadi. Skanerlangan PDF bo'lishi mumkin.")
    }
    return {
      text,
      pageCount: result.numpages,
      approxTokens: approxTokenCount(text),
    }
  } catch (err) {
    if (err instanceof ExtractionError) throw err
    throw new ExtractionError(
      "PDF'ni o'qib bo'lmadi. Fayl shikastlanganmi yoki shifrlanganmi?",
      err,
    )
  }
}

// ─── DOCX ───

export async function extractFromDocx(buffer: Buffer): Promise<ExtractionResult> {
  try {
    const result = await mammoth.extractRawText({ buffer })
    const text = normalize(result.value ?? '')
    if (text.length === 0) {
      throw new ExtractionError("DOCX dan matn topilmadi. Fayl bo'sh.")
    }
    return {
      text,
      // mammoth doesn't give us pages, but we can count paragraphs
      pageCount: undefined,
      approxTokens: approxTokenCount(text),
    }
  } catch (err) {
    if (err instanceof ExtractionError) throw err
    throw new ExtractionError(
      "DOCX'ni o'qib bo'lmadi. Fayl shikastlangan bo'lishi mumkin.",
      err,
    )
  }
}

// ─── Dispatcher ───

/**
 * Extract text from a PPTX file.
 *
 * PPTX is a zip archive of XML files. Each slide is at ppt/slides/slideN.xml.
 * We extract text from <a:t> elements (text runs).
 */
export async function extractFromPptx(buffer: Buffer): Promise<ExtractionResult> {
  try {
    const JSZip = (await import('jszip')).default
    const zip = await JSZip.loadAsync(buffer)

    // Collect slide XML files in order
    const slideFiles: Array<{ name: string; idx: number }> = []
    zip.forEach((relativePath) => {
      const m = /^ppt\/slides\/slide(\d+)\.xml$/.exec(relativePath)
      if (m) slideFiles.push({ name: relativePath, idx: Number(m[1]) })
    })
    slideFiles.sort((a, b) => a.idx - b.idx)

    if (slideFiles.length === 0) {
      throw new ExtractionError("PPTX faylida slaydlar topilmadi")
    }

    let allText = ''
    let pageCount = 0
    for (const sf of slideFiles) {
      const file = zip.file(sf.name)
      if (!file) continue
      const xml = await file.async('string')
      // Extract all <a:t>…</a:t> bodies. Simple regex (PPTX text runs are flat).
      const matches = xml.matchAll(/<a:t[^>]*>([\s\S]*?)<\/a:t>/g)
      const parts: string[] = []
      for (const m of matches) {
        // Decode XML entities and trim
        const decoded = (m[1] ?? '')
          .replace(/&amp;/g, '&')
          .replace(/&lt;/g, '<')
          .replace(/&gt;/g, '>')
          .replace(/&quot;/g, '"')
          .replace(/&apos;/g, "'")
          .trim()
        if (decoded) parts.push(decoded)
      }
      if (parts.length > 0) {
        allText += `--- Slayd ${sf.idx} ---\n${parts.join(' ')}\n\n`
        pageCount++
      }
    }

    if (!allText.trim()) {
      throw new ExtractionError("PPTX faylidan matn ajratib bo'lmadi")
    }

    return {
      text: allText.trim(),
      pageCount,
      wordCount: allText.trim().split(/\s+/).length,
    }
  } catch (err) {
    if (err instanceof ExtractionError) throw err
    throw new ExtractionError(
      `PPTX o'qishda xato: ${err instanceof Error ? err.message : String(err)}`,
    )
  }
}

/**
 * Extract text from a R2-hosted document by key.
 * `sourceType` determines the parser used.
 */
export async function extractFromR2(args: {
  key: string
  sourceType: 'pdf' | 'docx' | 'pptx'
}): Promise<ExtractionResult> {
  const buffer = await fetchObject(args.key)
  if (args.sourceType === 'pdf') return extractFromPdf(buffer)
  if (args.sourceType === 'docx') return extractFromDocx(buffer)
  if (args.sourceType === 'pptx') return extractFromPptx(buffer)
  throw new ExtractionError(`Qo'llab-quvvatlanmagan format: ${args.sourceType}`)
}
