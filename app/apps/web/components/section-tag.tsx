/**
 * SectionTag — the small, monospaced section label.
 *
 * Visual: a short horizontal line followed by uppercase mono text.
 * Used as the first element in every marketing section header.
 *
 *   ─── Funksional arxitektura
 */
export function SectionTag({ children }: { children: React.ReactNode }) {
  return (
    <div className="mb-5 inline-flex items-center gap-2.5 font-mono text-[11px] uppercase tracking-[0.1em] text-green-mid">
      <span aria-hidden className="block h-px w-5 bg-green-mid" />
      <span>{children}</span>
    </div>
  )
}
