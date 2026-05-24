'use client'

import { useEffect, useRef, useState, type ReactNode } from 'react'

/**
 * ScrollReveal — sahifani aylantirganda elementlarni asta-sekin ko'rsatish.
 *
 * `IntersectionObserver` ishlatadi — element ko'rinish maydoniga kirganda
 * `.visible` class qo'shadi. Animatsiya o'zi CSS'da (globals.css'da `.reveal`).
 *
 * Bir marta ko'ringan element ko'rinishda qoladi (`triggerOnce: true`).
 * Reduced-motion uchun CSS o'zi animatsiyani o'chiradi.
 *
 * Foydalanish:
 *   <ScrollReveal>
 *     <SectionContent />
 *   </ScrollReveal>
 *
 *   <ScrollReveal stagger>
 *     <Card />
 *     <Card />
 *     <Card />
 *   </ScrollReveal>
 */

export interface ScrollRevealProps {
  children: ReactNode
  /** Children'lar ketma-ket ko'rinsin (60ms oraliq bilan). */
  stagger?: boolean
  /** Ko'rsatish chegarasi (0–1). 0.1 = element 10% ko'ringanda boshlash. */
  threshold?: number
  /** Tezda chiqish uchun yuqori chegara, masalan: '-50px'. */
  rootMargin?: string
  /** Tag turini o'zgartirish (default `div`). */
  as?: keyof JSX.IntrinsicElements
  className?: string
}

export function ScrollReveal({
  children,
  stagger,
  threshold = 0.12,
  rootMargin = '0px',
  as: Tag = 'div',
  className,
}: ScrollRevealProps) {
  const ref = useRef<HTMLElement | null>(null)
  const [visible, setVisible] = useState(false)

  useEffect(() => {
    const el = ref.current
    if (!el) return

    // Reduced motion — darhol ko'rsatamiz
    if (typeof window !== 'undefined') {
      const mq = window.matchMedia('(prefers-reduced-motion: reduce)')
      if (mq.matches) {
        setVisible(true)
        return
      }
    }

    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) {
            setVisible(true)
            observer.disconnect()
            break
          }
        }
      },
      { threshold, rootMargin },
    )

    observer.observe(el)
    return () => observer.disconnect()
  }, [threshold, rootMargin])

  const classes = [
    stagger ? 'reveal-stagger' : 'reveal',
    visible ? 'visible' : '',
    className ?? '',
  ]
    .filter(Boolean)
    .join(' ')

  // Type wiggle: dynamic tag with ref
  const Element = Tag as 'div'

  return (
    <Element ref={ref as React.RefObject<HTMLDivElement>} className={classes}>
      {children}
    </Element>
  )
}
