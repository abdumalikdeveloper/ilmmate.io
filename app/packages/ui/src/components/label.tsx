'use client'

import { forwardRef, type ComponentPropsWithoutRef, type ElementRef } from 'react'
import * as LabelPrimitive from '@radix-ui/react-label'
import { cn } from '../lib/cn'

/**
 * Label — accessible form label.
 *
 * Wraps Radix Label primitive. Provides proper htmlFor association without
 * requiring the user to wire IDs manually (Radix handles it via context when
 * Label is the parent of an input).
 *
 * Use the `required` and `optional` props to add automatic visual indicators
 * (consistent with the existing Input component's labels).
 */

export interface LabelProps extends ComponentPropsWithoutRef<typeof LabelPrimitive.Root> {
  /** Show "Majburiy" indicator. Pure visual — doesn't add HTML required attr. */
  required?: boolean
  /** Show "Ixtiyoriy" indicator. */
  optional?: boolean
}

export const Label = forwardRef<ElementRef<typeof LabelPrimitive.Root>, LabelProps>(
  function Label({ className, required, optional, children, ...props }, ref) {
    return (
      <LabelPrimitive.Root
        ref={ref}
        className={cn(
          'flex items-baseline justify-between gap-2 text-sm font-medium text-ink',
          'peer-disabled:cursor-not-allowed peer-disabled:opacity-70',
          className,
        )}
        {...props}
      >
        <span>{children}</span>
        {required ? (
          <span className="text-[11px] font-normal text-ink-soft">Majburiy</span>
        ) : optional ? (
          <span className="text-[11px] font-normal text-ink-soft">Ixtiyoriy</span>
        ) : null}
      </LabelPrimitive.Root>
    )
  },
)
