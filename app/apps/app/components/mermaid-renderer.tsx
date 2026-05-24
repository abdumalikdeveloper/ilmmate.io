'use client'

import { useEffect, useRef, useState } from 'react'

/**
 * Mermaid renderer with zoom + pan support.
 *
 * Mermaid's CDN is huge (~1MB) — we lazy-load it via dynamic import only
 * when this component mounts. SSR is impossible because mermaid needs DOM.
 *
 * Zoom/pan via wheel and drag — sufficient for mobile pinch-zoom too
 * because mermaid produces an SVG we can transform with CSS.
 */
export function MermaidRenderer({ source }: { source: string }) {
  const containerRef = useRef<HTMLDivElement>(null)
  const [error, setError] = useState<string | null>(null)
  const [isReady, setIsReady] = useState(false)

  // Transform state
  const [scale, setScale] = useState(1)
  const [translate, setTranslate] = useState({ x: 0, y: 0 })
  const dragRef = useRef<{ startX: number; startY: number; origX: number; origY: number } | null>(
    null,
  )

  useEffect(() => {
    let cancelled = false

    async function render() {
      try {
        // Dynamic import — mermaid is ~1MB
        const mermaidMod = await import('mermaid')
        if (cancelled) return
        const mermaid = mermaidMod.default

        // Initialize once with our theme
        mermaid.initialize({
          startOnLoad: false,
          theme: 'base',
          themeVariables: {
            primaryColor: '#FFEF91',
            primaryTextColor: '#1a1a0f',
            primaryBorderColor: '#9AD872',
            lineColor: '#9AD872',
            secondaryColor: '#FFA02E',
            tertiaryColor: '#FFFDF4',
            fontFamily: 'DM Sans, sans-serif',
            fontSize: '14px',
          },
          mindmap: {
            padding: 20,
            maxNodeWidth: 200,
          },
          securityLevel: 'loose',
        })

        // Unique id to allow re-renders
        const id = `mermaid-${Date.now()}`
        const { svg } = await mermaid.render(id, source)

        if (cancelled || !containerRef.current) return
        containerRef.current.innerHTML = svg

        // Make SVG responsive
        const svgEl = containerRef.current.querySelector('svg')
        if (svgEl) {
          svgEl.style.maxWidth = '100%'
          svgEl.style.height = 'auto'
          svgEl.removeAttribute('width')
          svgEl.removeAttribute('height')
        }

        setIsReady(true)
        setError(null)
      } catch (err) {
        if (cancelled) return
        console.error('[Mermaid render error]', err)
        setError(
          err instanceof Error
            ? err.message
            : 'Aqliy xaritani chizib bo\'lmadi',
        )
      }
    }

    render()
    return () => {
      cancelled = true
    }
  }, [source])

  // ─── Zoom + pan handlers ───

  const handleWheel = (e: React.WheelEvent) => {
    e.preventDefault()
    const delta = e.deltaY > 0 ? -0.1 : 0.1
    setScale((s) => Math.max(0.3, Math.min(3, s + delta)))
  }

  const handleMouseDown = (e: React.MouseEvent) => {
    dragRef.current = {
      startX: e.clientX,
      startY: e.clientY,
      origX: translate.x,
      origY: translate.y,
    }
  }

  const handleMouseMove = (e: React.MouseEvent) => {
    if (!dragRef.current) return
    const dx = e.clientX - dragRef.current.startX
    const dy = e.clientY - dragRef.current.startY
    setTranslate({
      x: dragRef.current.origX + dx,
      y: dragRef.current.origY + dy,
    })
  }

  const handleMouseUp = () => {
    dragRef.current = null
  }

  const resetView = () => {
    setScale(1)
    setTranslate({ x: 0, y: 0 })
  }

  if (error) {
    return (
      <div className="rounded-[var(--radius-sm)] border border-danger/30 bg-yellow/10 p-6">
        <p className="font-mono text-[11px] uppercase tracking-[0.12em] text-danger mb-2">
          Render xatosi
        </p>
        <p className="text-[13px] text-ink leading-relaxed">{error}</p>
        <details className="mt-3">
          <summary className="cursor-pointer text-[12px] text-ink-soft hover:text-ink">
            Mermaid manbaini ko'rsatish
          </summary>
          <pre className="mt-2 rounded bg-surface p-3 text-[11px] overflow-x-auto whitespace-pre-wrap">
            {source}
          </pre>
        </details>
      </div>
    )
  }

  /** Serialize the inner SVG with inline styles + return XML string. */
  const serializeSvg = (): { xml: string; width: number; height: number } | null => {
    const svgEl = containerRef.current?.querySelector('svg')
    if (!svgEl) return null

    const clone = svgEl.cloneNode(true) as SVGSVGElement
    const bbox = svgEl.getBoundingClientRect()
    const width = bbox.width || 800
    const height = bbox.height || 600

    clone.setAttribute('width', String(width))
    clone.setAttribute('height', String(height))
    clone.setAttribute('xmlns', 'http://www.w3.org/2000/svg')

    // Strip external <link>/<style> that pull Google Fonts —
    // this is what taints the canvas. Force a safe system font fallback.
    const styles = clone.querySelectorAll('style')
    styles.forEach((s) => {
      // Replace external font-face declarations with a no-op style
      // and bake a generic-family default into the doc.
      const txt = s.textContent ?? ''
      if (/@import|@font-face/i.test(txt)) {
        s.textContent = txt.replace(/@import[^;]+;/g, '').replace(/@font-face\s*\{[^}]*\}/g, '')
      }
    })

    // Inject a font-family override so labels still render legibly without
    // depending on external fonts.
    const fontStyle = document.createElement('style')
    fontStyle.textContent = `
      * { font-family: -apple-system, "Segoe UI", "Helvetica Neue", Arial, sans-serif !important; }
    `
    clone.insertBefore(fontStyle, clone.firstChild)

    const xml = new XMLSerializer().serializeToString(clone)
    return { xml, width, height }
  }

  /** Download as SVG — always works, vector-perfect. */
  const exportSVG = () => {
    const result = serializeSvg()
    if (!result) return
    // For SVG we keep the original fonts — they'll re-resolve when reopened
    const svgEl = containerRef.current?.querySelector('svg')
    if (!svgEl) return
    const clone = svgEl.cloneNode(true) as SVGSVGElement
    clone.setAttribute('width', String(result.width))
    clone.setAttribute('height', String(result.height))
    clone.setAttribute('xmlns', 'http://www.w3.org/2000/svg')
    const xml = new XMLSerializer().serializeToString(clone)
    const blob = new Blob([xml], { type: 'image/svg+xml;charset=utf-8' })
    const url = URL.createObjectURL(blob)
    const link = document.createElement('a')
    link.href = url
    link.download = `mindmap-${Date.now()}.svg`
    document.body.appendChild(link)
    link.click()
    document.body.removeChild(link)
    URL.revokeObjectURL(url)
  }

  /** Download as PNG. Uses data URI to avoid tainted-canvas issues. */
  const exportPNG = () => {
    const result = serializeSvg()
    if (!result) return
    const scale = 2

    // Convert to data URI (NOT blob URL) — blob: URLs from foreign-origin
    // resources taint the canvas. Data URIs encoded inline don't.
    // unescape + encodeURIComponent dance handles Unicode (UTF-8 in btoa).
    const base64 = btoa(unescape(encodeURIComponent(result.xml)))
    const dataUri = `data:image/svg+xml;base64,${base64}`

    const img = new Image()
    img.crossOrigin = 'anonymous'
    img.onload = () => {
      const canvas = document.createElement('canvas')
      canvas.width = result.width * scale
      canvas.height = result.height * scale
      const ctx = canvas.getContext('2d')
      if (!ctx) return

      ctx.fillStyle = '#FFFDF4'
      ctx.fillRect(0, 0, canvas.width, canvas.height)
      ctx.drawImage(img, 0, 0, canvas.width, canvas.height)

      try {
        canvas.toBlob((blob) => {
          if (!blob) return
          const link = document.createElement('a')
          const url = URL.createObjectURL(blob)
          link.href = url
          link.download = `mindmap-${Date.now()}.png`
          document.body.appendChild(link)
          link.click()
          document.body.removeChild(link)
          URL.revokeObjectURL(url)
        }, 'image/png')
      } catch (err) {
        // Tainted canvas fallback: download the SVG instead
        console.warn('PNG export failed (canvas tainted), falling back to SVG', err)
        exportSVG()
      }
    }
    img.onerror = () => {
      console.warn('PNG export image load failed, falling back to SVG')
      exportSVG()
    }
    img.src = dataUri
  }

  return (
    <div className="relative">
      {/* Controls */}
      <div className="absolute top-3 right-3 z-10 flex gap-1.5">
        <button
          type="button"
          onClick={() => setScale((s) => Math.min(3, s + 0.2))}
          className="flex h-9 w-9 items-center justify-center rounded-full bg-cream border border-border text-ink hover:bg-surface transition-colors shadow-sm"
          title="Yaqinlashtirish"
        >
          +
        </button>
        <button
          type="button"
          onClick={() => setScale((s) => Math.max(0.3, s - 0.2))}
          className="flex h-9 w-9 items-center justify-center rounded-full bg-cream border border-border text-ink hover:bg-surface transition-colors shadow-sm"
          title="Uzoqlashtirish"
        >
          −
        </button>
        <button
          type="button"
          onClick={resetView}
          className="flex h-9 px-3 items-center justify-center rounded-full bg-cream border border-border text-ink hover:bg-surface transition-colors shadow-sm font-mono text-[10px] uppercase tracking-wider"
          title="Asl ko'rinish"
        >
          Asl
        </button>
        <button
          type="button"
          onClick={exportSVG}
          className="flex h-9 px-3 items-center justify-center rounded-full bg-cream border border-border text-ink hover:bg-surface transition-colors shadow-sm font-mono text-[10px] uppercase tracking-wider"
          title="SVG sifatida yuklab olish (vektor, sifatli)"
        >
          SVG
        </button>
        <button
          type="button"
          onClick={exportPNG}
          className="flex h-9 px-3 items-center justify-center rounded-full bg-cream border border-border text-ink hover:bg-surface transition-colors shadow-sm font-mono text-[10px] uppercase tracking-wider"
          title="PNG sifatida yuklab olish"
        >
          PNG
        </button>
      </div>

      {/* Canvas */}
      <div
        className="relative overflow-hidden rounded-[var(--radius)] border border-border bg-cream"
        style={{ height: '500px', cursor: dragRef.current ? 'grabbing' : 'grab' }}
        onWheel={handleWheel}
        onMouseDown={handleMouseDown}
        onMouseMove={handleMouseMove}
        onMouseUp={handleMouseUp}
        onMouseLeave={handleMouseUp}
      >
        {!isReady ? (
          <div className="absolute inset-0 flex items-center justify-center">
            <p className="font-mono text-[11px] uppercase tracking-widest text-ink-soft">
              Chizilmoqda…
            </p>
          </div>
        ) : null}
        <div
          ref={containerRef}
          className="flex h-full w-full items-center justify-center p-6 select-none"
          style={{
            transform: `translate(${translate.x}px, ${translate.y}px) scale(${scale})`,
            transformOrigin: 'center center',
            transition: dragRef.current ? 'none' : 'transform 0.15s ease-out',
          }}
        />
      </div>

      {/* Hint */}
      <p className="mt-3 text-center font-mono text-[10px] uppercase tracking-[0.12em] text-ink-soft">
        Sichqoncha bilan suring · g'ildirak bilan yaqinlashtiring
      </p>
    </div>
  )
}
