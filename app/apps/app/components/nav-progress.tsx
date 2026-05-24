'use client'

import { useEffect, useState } from 'react'
import { usePathname } from 'next/navigation'

/**
 * Top progress bar — shows during route transitions.
 *
 * Approach: track pathname changes. When pathname is about to change
 * (intercept Link clicks), show bar at 30%, animate to 70% over ~600ms,
 * then complete to 100% when new pathname commits, fade out.
 *
 * This is a lightweight alternative to NProgress that uses only React
 * state — no global side effects.
 *
 * Sits at top: position fixed, z-50 above sidebar, 2px tall, green.
 */
export function NavProgress() {
  const pathname = usePathname()
  const [progress, setProgress] = useState(0)
  const [visible, setVisible] = useState(false)

  // When user clicks an internal Link, show bar (intercepted globally).
  useEffect(() => {
    const handleClick = (e: MouseEvent) => {
      const target = e.target as HTMLElement | null
      if (!target) return
      const anchor = target.closest('a')
      if (!anchor) return
      const href = anchor.getAttribute('href')
      if (!href) return
      // Skip external, hash, mailto, tel
      if (
        href.startsWith('http') ||
        href.startsWith('#') ||
        href.startsWith('mailto:') ||
        href.startsWith('tel:')
      )
        return
      // Skip if modifier keys (open in new tab)
      if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return
      // Skip if same path
      if (href === pathname) return

      setVisible(true)
      setProgress(20)
    }

    document.addEventListener('click', handleClick)
    return () => document.removeEventListener('click', handleClick)
  }, [pathname])

  // Animate progress upward while visible (slow asymptote toward 90%).
  useEffect(() => {
    if (!visible) return
    let raf: number
    const step = () => {
      setProgress((p) => {
        if (p >= 90) return p
        // slow approach
        const inc = Math.max(0.5, (95 - p) * 0.05)
        return Math.min(90, p + inc)
      })
      raf = requestAnimationFrame(step)
    }
    raf = requestAnimationFrame(step)
    return () => cancelAnimationFrame(raf)
  }, [visible])

  // When pathname changes, complete and hide.
  useEffect(() => {
    if (!visible) return
    setProgress(100)
    const timeout = setTimeout(() => {
      setVisible(false)
      setProgress(0)
    }, 200)
    return () => clearTimeout(timeout)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pathname])

  return (
    <div
      aria-hidden
      className="fixed top-0 left-0 right-0 z-[100] h-[2px] pointer-events-none"
      style={{ opacity: visible ? 1 : 0, transition: 'opacity 200ms' }}
    >
      <div
        className="h-full bg-green-mid"
        style={{
          width: `${progress}%`,
          transition: progress === 100 ? 'width 150ms ease-out' : 'width 200ms ease-out',
          boxShadow: '0 0 8px rgba(70, 132, 50, 0.4)',
        }}
      />
    </div>
  )
}
