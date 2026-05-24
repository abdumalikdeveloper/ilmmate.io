'use client'

import { forwardRef, type ComponentPropsWithoutRef, type ElementRef } from 'react'
import * as RadioGroupPrimitive from '@radix-ui/react-radio-group'
import { cn } from '../lib/cn'

/**
 * RadioGroup — accessible single-choice group.
 *
 * Usage:
 *   <RadioGroup value={x} onValueChange={setX}>
 *     <div className="flex items-center gap-2">
 *       <RadioItem value="opt1" id="opt1" />
 *       <Label htmlFor="opt1">Variant 1</Label>
 *     </div>
 *   </RadioGroup>
 */

export const RadioGroup = forwardRef<
  ElementRef<typeof RadioGroupPrimitive.Root>,
  ComponentPropsWithoutRef<typeof RadioGroupPrimitive.Root>
>(function RadioGroup({ className, ...props }, ref) {
  return (
    <RadioGroupPrimitive.Root
      ref={ref}
      className={cn('flex flex-col gap-3', className)}
      {...props}
    />
  )
})

export const RadioItem = forwardRef<
  ElementRef<typeof RadioGroupPrimitive.Item>,
  ComponentPropsWithoutRef<typeof RadioGroupPrimitive.Item>
>(function RadioItem({ className, ...props }, ref) {
  return (
    <RadioGroupPrimitive.Item
      ref={ref}
      className={cn(
        // Base circle
        'inline-flex h-5 w-5 shrink-0 items-center justify-center',
        'rounded-full border border-border-strong bg-surface-card',
        'transition-colors duration-150',
        // Hover
        'hover:border-green-mid',
        // Focus
        'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-green-mid/40 focus-visible:ring-offset-2 focus-visible:ring-offset-cream',
        // Checked
        'data-[state=checked]:border-green-mid',
        // Disabled
        'disabled:cursor-not-allowed disabled:opacity-50',
        className,
      )}
      {...props}
    >
      <RadioGroupPrimitive.Indicator className="inline-flex h-2.5 w-2.5 rounded-full bg-green-mid" />
    </RadioGroupPrimitive.Item>
  )
})
