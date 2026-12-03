// components/layout/page-header.tsx
'use client'

import type { ReactNode } from 'react'
import { motion, useReducedMotion } from 'framer-motion'
import { cn } from '@/lib/utils'

const EASE = [0.16, 1, 0.3, 1] as const

/**
 * The opening of every inner page: a small label, a large title that rises into
 * place, and one line about what the page is. Same voice as the home page chapters.
 */
export function PageHeader({
  eyebrow,
  title,
  children,
  actions,
  className,
}: {
  /** The small label above the title */
  eyebrow?: string
  title: string
  /** One or two sentences under the title */
  children?: ReactNode
  /** Buttons or links shown beside the title on wide screens */
  actions?: ReactNode
  className?: string
}) {
  const reduce = useReducedMotion()
  return (
    <header className={cn('flex flex-wrap items-end justify-between gap-x-10 gap-y-6 pb-8 pt-10 md:pb-12 md:pt-16', className)}>
      <div className="min-w-0">
        {eyebrow && (
          <motion.p
            className="mb-3 flex items-center gap-3 text-[11px] font-semibold uppercase tracking-[0.22em] text-muted-foreground"
            initial={reduce ? false : { opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ duration: 0.8 }}
          >
            <span aria-hidden="true" className="h-px w-8 bg-foreground/25" />
            {eyebrow}
          </motion.p>
        )}
        <h1 className="overflow-hidden pb-[0.1em] text-[clamp(2.3rem,5.2vw,4.4rem)] font-bold leading-[0.98] tracking-[-0.045em]">
          <motion.span
            className="block"
            initial={reduce ? false : { y: '105%' }}
            animate={{ y: 0 }}
            transition={{ duration: 0.9, ease: EASE }}
          >
            {title}
          </motion.span>
        </h1>
        {children && (
          <motion.div
            className="mt-4 max-w-2xl text-base leading-relaxed text-muted-foreground md:text-lg"
            initial={reduce ? false : { opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.8, delay: 0.18, ease: EASE }}
          >
            {children}
          </motion.div>
        )}
      </div>
      {actions && (
        <motion.div
          className="flex flex-wrap items-center gap-3"
          initial={reduce ? false : { opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ duration: 0.8, delay: 0.3 }}
        >
          {actions}
        </motion.div>
      )}
    </header>
  )
}
