'use client'

import { forwardRef, type ComponentPropsWithoutRef, type ElementRef } from 'react'
import * as CheckboxPrimitive from '@radix-ui/react-checkbox'
import { Check, Minus } from 'lucide-react'
import { cn } from '../lib/cn'

/**
 * Checkbox — accessible checkbox primitive.
 *
 * Supports tri-state via Radix (checked / unchecked / indeterminate).
 * Visual: 18×18 square with rounded corners. Checked = green-mid background
 * with cream check mark. Indeterminate = orange minus. Focus ring tinted
 * with brand green.
 */

export interface CheckboxProps
  extends ComponentPropsWithoutRef<typeof CheckboxPrimitive.Root> {}

export const Checkbox = forwardRef<
  ElementRef<typeof CheckboxPrimitive.Root>,
  CheckboxProps
>(function Checkbox({ className, ...props }, ref) {
  return (
    <CheckboxPrimitive.Root
      ref={ref}
      className={cn(
        // Base box
        'peer inline-flex h-[18px] w-[18px] shrink-0 items-center justify-center',
        'rounded-[5px] border border-border-strong bg-surface-card',
        'transition-colors duration-150',
        // Hover
        'hover:border-green-mid',
        // Focus
        'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-green-mid/40 focus-visible:ring-offset-2 focus-visible:ring-offset-cream',
        // Checked / indeterminate
        'data-[state=checked]:border-green-mid data-[state=checked]:bg-green-mid data-[state=checked]:text-cream',
        'data-[state=indeterminate]:border-orange data-[state=indeterminate]:bg-orange data-[state=indeterminate]:text-cream',
        // Disabled
        'disabled:cursor-not-allowed disabled:opacity-50',
        className,
      )}
      {...props}
    >
      <CheckboxPrimitive.Indicator className="inline-flex items-center justify-center">
        {props.checked === 'indeterminate' ? (
          <Minus className="h-3 w-3" strokeWidth={3} />
        ) : (
          <Check className="h-3 w-3" strokeWidth={3} />
        )}
      </CheckboxPrimitive.Indicator>
    </CheckboxPrimitive.Root>
  )
})
