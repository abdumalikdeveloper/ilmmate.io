/**
 * Aura — the per-user accent color tied to their primary subject area.
 *
 * The aura ring around an avatar, the color of milestone markers, the
 * subtle glow in their dashboard — all driven by this single value.
 *
 * The mapping to CSS variables happens via the `auraColorVar()` helper
 * so that components can compose with Tailwind utilities + dynamic colors.
 */

export type Aura = 'it' | 'econ' | 'lang' | 'sci' | 'hum' | 'math'

export const AURA_OPTIONS: readonly Aura[] = ['it', 'econ', 'lang', 'sci', 'hum', 'math'] as const

/**
 * Maps an aura to its CSS variable reference.
 * Use this when you need to set a dynamic color in inline styles.
 *
 *   <div style={{ color: auraColorVar('it') }} />  → color: var(--color-aura-it)
 */
export function auraColorVar(aura: Aura): string {
  return `var(--color-aura-${aura})`
}

/**
 * Uzbek labels for each aura. Use these in UI copy.
 * Kept here so it ships with the type — translators see them together.
 */
export const AURA_LABELS_UZ: Record<Aura, string> = {
  it: 'IT va dasturlash',
  econ: 'Iqtisodiyot',
  lang: 'Tillar',
  sci: 'Tabiiy fanlar',
  hum: 'Gumanitar fanlar',
  math: 'Matematika',
}
