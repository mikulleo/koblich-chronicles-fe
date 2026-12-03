// components/ui/motion.tsx
'use client'

import { useEffect, useRef, type ReactNode } from 'react'
import { animate, motion, useInView, useReducedMotion } from 'framer-motion'
import { cn } from '@/lib/utils'

const EASE = [0.22, 1, 0.36, 1] as const

/** Fades and lifts its children in when they scroll into view */
export function Reveal({
  children,
  className,
  delay = 0,
  y = 28,
}: {
  children: ReactNode
  className?: string
  delay?: number
  y?: number
}) {
  const ref = useRef<HTMLDivElement>(null)
  const inView = useInView(ref, { once: true, margin: '0px 0px -12% 0px' })
  const reduce = useReducedMotion()
  return (
    <motion.div
      ref={ref}
      className={className}
      initial={false}
      animate={reduce || inView ? { opacity: 1, y: 0 } : { opacity: 0, y }}
      transition={{ duration: 0.8, delay, ease: EASE }}
    >
      {children}
    </motion.div>
  )
}

/** A number that counts up the first time it is switched on */
export function CountUp({
  value,
  active = true,
  decimals = 0,
  prefix = '',
  suffix = '',
  className,
}: {
  value: number
  active?: boolean
  decimals?: number
  prefix?: string
  suffix?: string
  className?: string
}) {
  const ref = useRef<HTMLSpanElement>(null)
  const reduce = useReducedMotion()
  const format = (v: number) =>
    `${prefix}${v.toLocaleString('en-US', { minimumFractionDigits: decimals, maximumFractionDigits: decimals })}${suffix}`

  useEffect(() => {
    const node = ref.current
    if (!node) return
    if (!active || reduce) {
      node.textContent = format(active ? value : 0)
      return
    }
    const controls = animate(0, value, {
      duration: 1.1,
      ease: [0.16, 1, 0.3, 1],
      onUpdate: (v) => {
        node.textContent = format(v)
      },
    })
    return () => controls.stop()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [value, active, reduce])

  return (
    <span ref={ref} className={cn('tabular-nums', className)}>
      {format(value)}
    </span>
  )
}

const NUMBER = /\d[\d,]*(?:\.\d+)?/g

/** `text` with every number in it scaled by `t` (0–1), keeping decimals and thousands separators */
function scaled(text: string, t: number): string {
  return text.replace(NUMBER, (match) => {
    const decimals = match.includes('.') ? match.split('.')[1].length : 0
    const target = Number(match.replace(/,/g, ''))
    if (!Number.isFinite(target)) return match
    const value = target * t
    return match.includes(',')
      ? value.toLocaleString('en-US', { minimumFractionDigits: decimals, maximumFractionDigits: decimals })
      : value.toFixed(decimals)
  })
}

/**
 * An already formatted figure ("+6.25%", "186", "1.47", "91 / 95 / 0") whose numbers
 * tick up from zero when it comes into view, and again whenever it changes. Signs,
 * units and separators stay where they are.
 */
export function TickUp({ text, className }: { text: string; className?: string }) {
  const ref = useRef<HTMLSpanElement>(null)
  const inView = useInView(ref, { once: true, margin: '0px 0px -8% 0px' })
  const reduce = useReducedMotion()

  useEffect(() => {
    const node = ref.current
    if (!node) return
    if (reduce || !inView) {
      node.textContent = reduce ? text : scaled(text, 0)
      return
    }
    const controls = animate(0, 1, {
      duration: 0.9,
      ease: [0.16, 1, 0.3, 1],
      onUpdate: (t) => {
        node.textContent = scaled(text, t)
      },
      onComplete: () => {
        node.textContent = text
      },
    })
    return () => controls.stop()
  }, [text, inView, reduce])

  return (
    <span ref={ref} className={cn('tabular-nums', className)} aria-label={text}>
      {text}
    </span>
  )
}
