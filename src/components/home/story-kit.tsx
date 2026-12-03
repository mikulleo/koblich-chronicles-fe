// components/home/story-kit.tsx
'use client'

import { forwardRef, useEffect, useRef, useState, type ReactNode, type RefObject } from 'react'
import Link from 'next/link'
import { ArrowRight } from 'lucide-react'
import {
  motion,
  useMotionValueEvent,
  useReducedMotion,
  useScroll,
  useSpring,
  type MotionValue,
} from 'framer-motion'
import { cn } from '@/lib/utils'
import { trackNavClick } from '@/lib/analytics'

// Shared with the inner pages
export { CountUp, Reveal } from '@/components/ui/motion'

/* ------------------------------------------------------------------ */
/* Scroll plumbing                                                      */
/* ------------------------------------------------------------------ */

/**
 * A chapter that stays on screen while the page scrolls past it: the section is
 * several screens tall and its content is pinned for the whole distance. What happens
 * inside is driven by `useStageProgress` (0 at the start, 1 at the end).
 */
export const Stage = forwardRef<
  HTMLElement,
  { id?: string; screens: number; className?: string; children: ReactNode; label: string }
>(function Stage({ id, screens, className, children, label }, ref) {
  return (
    <section
      ref={ref}
      id={id}
      aria-label={label}
      data-chapter={id}
      className={cn('relative', className)}
      style={{ height: `${screens * 100}vh` }}
    >
      <div className="sticky top-0 h-[100svh] overflow-hidden">{children}</div>
    </section>
  )
})

/**
 * Progress of the page through a stage. Lightly sprung, so a mouse wheel that moves
 * in steps still produces continuous motion.
 */
export function useStageProgress(ref: RefObject<HTMLElement | null>): MotionValue<number> {
  const reduce = useReducedMotion()
  const { scrollYProgress } = useScroll({ target: ref, offset: ['start start', 'end end'] })
  const smooth = useSpring(scrollYProgress, { stiffness: 170, damping: 30, mass: 0.3, restDelta: 0.0002 })
  return reduce ? scrollYProgress : smooth
}

/**
 * React state computed from a motion value. Re-renders only when the computed value
 * changes, so a stage can switch captions without rendering on every scroll frame.
 */
export function useDerived<T>(value: MotionValue<number>, compute: (v: number) => T, deps: unknown[] = []): T {
  const fn = useRef(compute)
  fn.current = compute
  const [state, setState] = useState<T>(() => compute(value.get()))
  const update = (v: number) => {
    const next = fn.current(v)
    setState((previous) => (Object.is(previous, next) ? previous : next))
  }
  useMotionValueEvent(value, 'change', update)
  // The inputs of `compute` changed (data arrived): recompute without waiting for a scroll
  // eslint-disable-next-line react-hooks/exhaustive-deps
  useEffect(() => update(value.get()), deps)
  return state
}

export const clamp = (v: number, min = 0, max = 1) => Math.min(max, Math.max(min, v))
/** 0 → 1 as `v` goes from `from` to `to`, eased at both ends */
export function ramp(v: number, from: number, to: number): number {
  const t = clamp((v - from) / (to - from))
  return t * t * (3 - 2 * t)
}

/* ------------------------------------------------------------------ */
/* Text pieces                                                          */
/* ------------------------------------------------------------------ */

export function ChapterLabel({ number, children, className }: { number: string; children: ReactNode; className?: string }) {
  return (
    <p className={cn('flex items-center gap-3 text-[11px] font-semibold uppercase tracking-[0.22em] text-[var(--st-dim)]', className)}>
      <span className="tabular-nums text-[var(--st-fg)]">{number}</span>
      <span aria-hidden="true" className="h-px w-8 bg-[var(--st-faint)]" />
      <span>{children}</span>
    </p>
  )
}

/**
 * Several blocks in the same place, one visible at a time. Used for captions that
 * change while a stage is pinned: all are rendered, the active one fades in.
 */
export function StepStack({
  active,
  children,
  className,
  align = 'center',
}: {
  active: number
  children: ReactNode[]
  className?: string
  align?: 'center' | 'start' | 'end'
}) {
  const justify = align === 'center' ? 'justify-center' : align === 'end' ? 'justify-end' : 'justify-start'
  return (
    <div className={cn('relative', className)}>
      {children.map((child, i) => {
        const on = i === active
        return (
          <motion.div
            key={i}
            // Hidden steps are out of the tab order and the accessibility tree, not just invisible
            inert={!on}
            className={cn('absolute inset-0 flex flex-col', justify, on ? 'pointer-events-auto' : 'pointer-events-none')}
            initial={false}
            animate={{ opacity: on ? 1 : 0, y: on ? 0 : i < active ? -18 : 18, filter: on ? 'blur(0px)' : 'blur(6px)' }}
            transition={{ duration: on ? 0.45 : 0.25, ease: [0.22, 1, 0.36, 1] }}
          >
            {child}
          </motion.div>
        )
      })}
    </div>
  )
}

/* ------------------------------------------------------------------ */
/* Links                                                                */
/* ------------------------------------------------------------------ */

const PILL =
  'group inline-flex h-11 items-center justify-center gap-2 whitespace-nowrap rounded-full px-6 text-sm font-semibold transition-[transform,background-color,border-color,opacity] duration-200 active:scale-[0.97] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--st-accent)] focus-visible:ring-offset-2 focus-visible:ring-offset-[var(--st-bg)]'

/** The story's call-to-action: a pill that links into the site and reports the click */
export function StoryLink({
  href,
  label,
  source,
  variant = 'solid',
  children,
  className,
}: {
  href: string
  /** What analytics sees */
  label: string
  source: string
  variant?: 'solid' | 'outline'
  children: ReactNode
  className?: string
}) {
  return (
    <Link
      href={href}
      onClick={() => trackNavClick({ label, href, source })}
      className={cn(
        PILL,
        variant === 'solid'
          ? 'bg-[var(--st-fg)] text-[var(--st-bg)] hover:opacity-90'
          : 'border border-[var(--st-faint)] text-[var(--st-fg)] hover:border-[var(--st-fg)]',
        className,
      )}
    >
      {children}
      <ArrowRight aria-hidden="true" className="h-4 w-4 transition-transform duration-200 group-hover:translate-x-0.5" />
    </Link>
  )
}
