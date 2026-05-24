'use client'

import { type ReactNode } from 'react'

/**
 * Lightweight markdown renderer.
 *
 * Supports:
 *   **bold**       → <strong>
 *   *italic*       → <em>
 *   `code`         → <code>
 *   - item / * item → bullet list
 *   1. item        → ordered list
 *   line breaks    → paragraphs
 *
 * Intentionally limited — for AI summary outputs which use simple formatting.
 * Avoids react-markdown's bundle weight (~50KB).
 */

type Props = {
  text: string
  className?: string
}

export function MarkdownText({ text, className = '' }: Props) {
  const blocks = parseBlocks(text)

  return (
    <div className={className}>
      {blocks.map((block, idx) => renderBlock(block, idx))}
    </div>
  )
}

// ─── Parser ─────────────────────────────────────────────────

type Block =
  | { kind: 'paragraph'; text: string }
  | { kind: 'ul'; items: string[] }
  | { kind: 'ol'; items: string[] }
  | { kind: 'heading'; level: 1 | 2 | 3; text: string }

function parseBlocks(input: string): Block[] {
  const lines = input.split('\n')
  const blocks: Block[] = []
  let i = 0

  while (i < lines.length) {
    const line = lines[i] ?? ''
    const trimmed = line.trim()

    if (!trimmed) {
      i++
      continue
    }

    // Heading
    const headingMatch = /^(#{1,3})\s+(.+)$/.exec(trimmed)
    if (headingMatch) {
      blocks.push({
        kind: 'heading',
        level: headingMatch[1].length as 1 | 2 | 3,
        text: headingMatch[2],
      })
      i++
      continue
    }

    // Unordered list
    if (/^[-*]\s+/.test(trimmed)) {
      const items: string[] = []
      while (i < lines.length && /^[-*]\s+/.test(lines[i]?.trim() ?? '')) {
        items.push((lines[i]?.trim() ?? '').replace(/^[-*]\s+/, ''))
        i++
      }
      blocks.push({ kind: 'ul', items })
      continue
    }

    // Ordered list
    if (/^\d+\.\s+/.test(trimmed)) {
      const items: string[] = []
      while (i < lines.length && /^\d+\.\s+/.test(lines[i]?.trim() ?? '')) {
        items.push((lines[i]?.trim() ?? '').replace(/^\d+\.\s+/, ''))
        i++
      }
      blocks.push({ kind: 'ol', items })
      continue
    }

    // Paragraph — collect until blank line
    const paraLines: string[] = [trimmed]
    i++
    while (i < lines.length && (lines[i]?.trim() ?? '') !== '' && !/^(#{1,3}\s|[-*]\s|\d+\.\s)/.test(lines[i]?.trim() ?? '')) {
      paraLines.push(lines[i]?.trim() ?? '')
      i++
    }
    blocks.push({ kind: 'paragraph', text: paraLines.join(' ') })
  }

  return blocks
}

// ─── Renderer ───────────────────────────────────────────────

function renderBlock(block: Block, key: number): ReactNode {
  switch (block.kind) {
    case 'heading': {
      const Tag = `h${block.level}` as 'h1' | 'h2' | 'h3'
      const sizes = {
        1: 'text-[22px] mt-5 mb-3',
        2: 'text-[18px] mt-4 mb-2',
        3: 'text-[16px] mt-3 mb-2',
      }[block.level]
      return (
        <Tag
          key={key}
          className={`font-display text-ink leading-tight ${sizes}`}
        >
          {renderInline(block.text)}
        </Tag>
      )
    }
    case 'paragraph':
      return (
        <p
          key={key}
          className="text-[14px] leading-relaxed text-ink-muted mb-3 last:mb-0"
        >
          {renderInline(block.text)}
        </p>
      )
    case 'ul':
      return (
        <ul key={key} className="flex flex-col gap-2 mb-3 last:mb-0">
          {block.items.map((item, idx) => (
            <li key={idx} className="flex gap-2.5 text-[14px] leading-relaxed text-ink-muted">
              <span aria-hidden className="mt-1.5 inline-block w-1 h-1 rounded-full bg-orange shrink-0" />
              <span>{renderInline(item)}</span>
            </li>
          ))}
        </ul>
      )
    case 'ol':
      return (
        <ol key={key} className="flex flex-col gap-2 mb-3 last:mb-0">
          {block.items.map((item, idx) => (
            <li key={idx} className="flex gap-3 text-[14px] leading-relaxed text-ink-muted">
              <span className="font-mono text-[12px] text-ink-soft tabular-nums mt-0.5 shrink-0">
                {String(idx + 1).padStart(2, '0')}
              </span>
              <span>{renderInline(item)}</span>
            </li>
          ))}
        </ol>
      )
  }
}

/** Render inline tokens: **bold**, *italic*, `code` */
function renderInline(text: string): ReactNode {
  // Tokenize: split into segments while preserving markup
  const parts: ReactNode[] = []
  // Pattern matches any of: **bold**, *italic*, `code`
  const regex = /(\*\*[^*]+\*\*|\*[^*]+\*|`[^`]+`)/g
  let lastIndex = 0
  let match: RegExpExecArray | null
  let key = 0

  while ((match = regex.exec(text)) !== null) {
    if (match.index > lastIndex) {
      parts.push(text.slice(lastIndex, match.index))
    }
    const token = match[0]
    if (token.startsWith('**')) {
      parts.push(
        <strong key={key++} className="font-medium text-ink">
          {token.slice(2, -2)}
        </strong>,
      )
    } else if (token.startsWith('*')) {
      parts.push(
        <em key={key++} className="italic">
          {token.slice(1, -1)}
        </em>,
      )
    } else if (token.startsWith('`')) {
      parts.push(
        <code
          key={key++}
          className="font-mono text-[12px] bg-surface px-1.5 py-0.5 rounded text-ink"
        >
          {token.slice(1, -1)}
        </code>,
      )
    }
    lastIndex = regex.lastIndex
  }

  if (lastIndex < text.length) {
    parts.push(text.slice(lastIndex))
  }

  return parts.length > 0 ? parts : text
}
