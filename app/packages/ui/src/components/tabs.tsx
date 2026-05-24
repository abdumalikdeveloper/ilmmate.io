'use client'

import { forwardRef, type ComponentPropsWithoutRef, type ElementRef } from 'react'
import * as TabsPrimitive from '@radix-ui/react-tabs'
import { cn } from '../lib/cn'

/**
 * Tabs — accessible tab navigation.
 *
 * Two visual variants on TabsList (controlled via prop):
 *   - 'pills' (default): pill-shaped active tab with green-mid background
 *   - 'underline': active tab marked with bottom border (editorial look)
 *
 * Usage:
 *   <Tabs defaultValue="signin">
 *     <TabsList>
 *       <TabsTrigger value="signin">Kirish</TabsTrigger>
 *       <TabsTrigger value="signup">Roʻyxatdan oʻtish</TabsTrigger>
 *     </TabsList>
 *     <TabsContent value="signin">...</TabsContent>
 *     <TabsContent value="signup">...</TabsContent>
 *   </Tabs>
 */

export const Tabs = TabsPrimitive.Root

interface TabsListProps extends ComponentPropsWithoutRef<typeof TabsPrimitive.List> {
  variant?: 'pills' | 'underline'
}

export const TabsList = forwardRef<ElementRef<typeof TabsPrimitive.List>, TabsListProps>(
  function TabsList({ className, variant = 'pills', ...props }, ref) {
    return (
      <TabsPrimitive.List
        ref={ref}
        data-variant={variant}
        className={cn(
          'inline-flex items-center',
          variant === 'pills' && 'h-10 gap-1 rounded-pill border border-border bg-surface p-1',
          variant === 'underline' && 'gap-6 border-b border-border',
          className,
        )}
        {...props}
      />
    )
  },
)

interface TabsTriggerProps
  extends ComponentPropsWithoutRef<typeof TabsPrimitive.Trigger> {}

export const TabsTrigger = forwardRef<
  ElementRef<typeof TabsPrimitive.Trigger>,
  TabsTriggerProps
>(function TabsTrigger({ className, ...props }, ref) {
  return (
    <TabsPrimitive.Trigger
      ref={ref}
      className={cn(
        // Base — applies to both variants
        'inline-flex items-center justify-center whitespace-nowrap',
        'text-sm font-medium transition-all',
        'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-green-mid/40',
        'disabled:pointer-events-none disabled:opacity-50',
        // Pills variant (default styling for data-variant=pills parent)
        '[[data-variant=pills]_&]:rounded-pill [[data-variant=pills]_&]:px-4 [[data-variant=pills]_&]:py-1.5',
        '[[data-variant=pills]_&]:text-ink-muted',
        '[[data-variant=pills]_&]:hover:text-ink',
        '[[data-variant=pills]_&]:data-[state=active]:bg-green-mid [[data-variant=pills]_&]:data-[state=active]:text-cream',
        '[[data-variant=pills]_&]:data-[state=active]:shadow-soft',
        // Underline variant
        '[[data-variant=underline]_&]:py-3 [[data-variant=underline]_&]:border-b-2 [[data-variant=underline]_&]:border-transparent',
        '[[data-variant=underline]_&]:text-ink-muted',
        '[[data-variant=underline]_&]:hover:text-ink',
        '[[data-variant=underline]_&]:data-[state=active]:border-green-mid [[data-variant=underline]_&]:data-[state=active]:text-ink',
        '[[data-variant=underline]_&]:-mb-px',
        className,
      )}
      {...props}
    />
  )
})

export const TabsContent = forwardRef<
  ElementRef<typeof TabsPrimitive.Content>,
  ComponentPropsWithoutRef<typeof TabsPrimitive.Content>
>(function TabsContent({ className, ...props }, ref) {
  return (
    <TabsPrimitive.Content
      ref={ref}
      className={cn(
        'mt-4 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-green-mid/40',
        'data-[state=active]:animate-in data-[state=active]:fade-in-0',
        className,
      )}
      {...props}
    />
  )
})
