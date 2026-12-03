// components/home/charts-scene.tsx
'use client'

import { useMemo, useRef } from 'react'
import Link from 'next/link'
import { ArrowUpRight } from 'lucide-react'
import { motion, useInView, useReducedMotion, useScroll, useTransform, type MotionValue } from 'framer-motion'
import { RemoteImage } from '@/components/ui/remote-image'
import { MarketSurgeAttribution } from '@/components/charts/marketsurge-attribution'
import { chartViewerUrl } from '@/lib/charts/chart-image-url'
import { useIsMobile } from '@/hooks/use-mobile'
import { cn } from '@/lib/utils'
import { ChapterLabel, CountUp, Stage, StoryLink, clamp, useDerived, useStageProgress } from './story-kit'
import type { FeaturedTrade, StoryChart } from './use-story-data'

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec']
const longDate = (date: string) =>
  date ? `${MONTHS[Number(date.slice(5, 7)) - 1]} ${Number(date.slice(8, 10))}, ${date.slice(0, 4)}` : ''

/* Where on the scroll each part of the chapter happens (the chart tilts up into
   place before that, while the chapter is still scrolling onto the screen) */
const CLOSE_FROM = 0.07 // the view moves in on the right-hand side, where the notes are
const CLOSE_TO = 0.18
const FRAMES_TO = 0.56 // the charts of the trade have all been shown
const LEAVE_FROM = 0.6
const LEAVE_TO = 0.73
const WALL_FROM = 0.68

/* ------------------------------------------------------------------ */
/* The wall of charts                                                   */
/* ------------------------------------------------------------------ */

function WallRow({ charts, progress, direction }: { charts: StoryChart[]; progress: MotionValue<number>; direction: 1 | -1 }) {
  const x = useTransform(progress, [WALL_FROM, 1], direction === 1 ? ['-24%', '-4%'] : ['-4%', '-24%'])
  return (
    <motion.div className="flex w-max gap-3 md:gap-4" style={{ x }}>
      {charts.map((chart) => (
        <div
          key={chart.id}
          className="relative aspect-[2/1] w-[62vw] shrink-0 overflow-hidden rounded-lg border border-[var(--st-line)] bg-white shadow-sm md:w-[23rem] md:rounded-xl"
        >
          {chart.small && (
            <RemoteImage
              src={chart.small.src}
              alt={`${chart.symbol} ${chart.timeframe} chart, ${longDate(chart.date)}`}
              fill
              sizes="(min-width: 768px) 368px, 62vw"
              className="object-cover object-right"
            />
          )}
          <MarketSurgeAttribution size="xs" />
          <span className="absolute right-2 top-2 rounded-full bg-black/70 px-2 py-0.5 text-[10px] font-semibold tracking-wide text-white">
            {chart.symbol}
          </span>
        </div>
      ))}
    </motion.div>
  )
}

/* ------------------------------------------------------------------ */
/* The scene                                                            */
/* ------------------------------------------------------------------ */

export function ChartsScene({
  number,
  trade,
  wall,
  total,
  loading,
}: {
  number: string
  trade: FeaturedTrade | null
  wall: StoryChart[]
  total: number | null
  loading: boolean
}) {
  const stageRef = useRef<HTMLElement>(null)
  const progress = useStageProgress(stageRef)
  // 0 → 1 while the chapter scrolls onto the screen, before it is pinned
  const { scrollYProgress: arriving } = useScroll({ target: stageRef, offset: ['start end', 'start start'] })
  const reduce = useReducedMotion()
  const isMobile = useIsMobile()
  // Nothing is downloaded until the chapter is about to come on screen
  const near = useInView(stageRef, { once: true, margin: '120% 0px 120% 0px' })

  // The charts of the replayed trade, in order — or the newest ones if it has none
  const frames = useMemo(() => {
    const own = (trade?.charts ?? []).filter((chart) => chart.large && chart.timeframe === 'daily')
    const annotated = own.filter((chart) => chart.annotated)
    const picked = annotated.length >= 2 ? annotated : own
    return (picked.length ? picked : wall.filter((chart) => chart.large).slice(0, 3)).slice(0, 5)
  }, [trade, wall])

  const rows = useMemo(() => {
    const perRow = Math.ceil(wall.length / 3) || 1
    return [wall.slice(0, perRow), wall.slice(perRow, perRow * 2), wall.slice(perRow * 2)].filter((row) => row.length >= 3)
  }, [wall])

  const frame = useDerived(
    progress,
    (v) => clamp(Math.floor(((v - CLOSE_FROM) / (FRAMES_TO - CLOSE_FROM)) * frames.length), 0, Math.max(0, frames.length - 1)),
    [frames.length],
  )
  const wallOn = useDerived(progress, (v) => v >= WALL_FROM + 0.04)

  /* The framed chart: tilts up, moves in close, then leaves for the wall */
  const tiltIn = useTransform(arriving, [0.25, 1], reduce ? [0, 0] : [36, 0])
  const tiltOut = useTransform(progress, [LEAVE_FROM, LEAVE_TO], reduce ? [0, 0] : [0, -12])
  const rotateX = useTransform(() => tiltIn.get() + tiltOut.get())
  const scaleIn = useTransform(arriving, [0.25, 1], [0.78, 1])
  const scalePinned = useTransform(progress, [CLOSE_FROM, CLOSE_TO, LEAVE_FROM, LEAVE_TO], [1, 1.07, 1.07, 0.72])
  const cardScale = useTransform(() => scaleIn.get() * scalePinned.get())
  const cardY = useTransform(progress, [CLOSE_FROM, CLOSE_TO, LEAVE_FROM, LEAVE_TO], ['0%', '-9%', '-9%', '-20%'])
  const opacityIn = useTransform(arriving, [0.2, 0.55], [0, 1])
  const opacityOut = useTransform(progress, [LEAVE_FROM, LEAVE_TO], [1, 0])
  const cardOpacity = useTransform(() => opacityIn.get() * opacityOut.get())
  const zoom = useTransform(
    progress,
    [CLOSE_FROM, CLOSE_TO, FRAMES_TO, LEAVE_FROM + 0.05],
    reduce ? [1, 1, 1, 1] : isMobile ? [1, 1.3, 1.3, 1] : [1, 2, 2, 1],
  )
  const headingOpacity = useTransform(progress, [CLOSE_FROM, CLOSE_FROM + 0.07], [1, 0])
  const headingY = useTransform(progress, [CLOSE_FROM, CLOSE_FROM + 0.07], [0, -30])
  const wallOpacity = useTransform(progress, [WALL_FROM - 0.02, WALL_FROM + 0.1], [0, 1])
  const wallScale = useTransform(progress, [WALL_FROM - 0.02, 1], reduce ? [1.1, 1.1] : [1.24, 1.08])

  if (!loading && frames.length === 0 && rows.length === 0) return null
  const current = frames[frame]

  return (
    <Stage ref={stageRef} id="charts" screens={4.4} label="What I see" className="bg-[var(--st-bg-soft)]">
      {/* Heading */}
      <motion.div
        className="absolute inset-x-5 top-20 md:inset-x-[5vw] md:top-24"
        style={{ opacity: headingOpacity, y: headingY }}
      >
        <ChapterLabel number={number}>What I see</ChapterLabel>
        <h2 className="mt-4 max-w-4xl text-[clamp(1.3rem,2.5vw,2.2rem)] font-semibold leading-[1.2] tracking-[-0.022em] text-balance">
          A chart in a model book is only worth something if a human eye looked at it and described what it sees.
        </h2>
      </motion.div>

      {/* The framed chart */}
      <div className="absolute inset-x-0 bottom-0 top-[13.5rem] flex items-start justify-center px-4 [perspective:1800px] md:top-[15rem] md:px-[5vw]">
        <motion.div
          className="relative w-full origin-top"
          style={{
            rotateX,
            scale: cardScale,
            y: cardY,
            opacity: cardOpacity,
            // never taller than the room under the heading
            maxWidth: isMobile ? 'calc((100svh - 18rem) / 1.02)' : 'min(1240px, calc((100svh - 19rem) * 2.03))',
          }}
        >
          <div className="relative aspect-[1/1.02] overflow-hidden rounded-xl border border-[var(--st-line)] bg-white shadow-[0_40px_120px_-30px_rgba(8,20,50,0.45)] md:aspect-[2.03/1] md:rounded-2xl">
            <motion.div className="absolute inset-0" style={{ scale: zoom, transformOrigin: isMobile ? '92% 30%' : '84% 32%' }}>
              {near &&
                frames.map((chart, i) => (
                  <div
                    key={chart.id}
                    className={cn('absolute inset-0 transition-opacity duration-500', i <= frame ? 'opacity-100' : 'opacity-0')}
                  >
                    <RemoteImage
                      src={chart.large!.src}
                      alt={`Annotated ${chart.symbol} ${chart.timeframe} chart, ${longDate(chart.date)}`}
                      fill
                      sizes="(min-width: 768px) min(1240px, 90vw), 180vw"
                      className="object-cover object-[92%_30%] md:object-center"
                    />
                  </div>
                ))}
            </motion.div>
            <MarketSurgeAttribution size={isMobile ? 'sm' : 'md'} />
          </div>

          {/* What is on the frame right now */}
          {current && (
            <div className="mt-3 flex items-center justify-between gap-4 text-xs font-medium tabular-nums text-[var(--st-dim)] md:text-sm">
              <p>
                <span className="font-semibold text-[var(--st-fg)]">{current.symbol}</span> · {current.timeframe} ·{' '}
                {longDate(current.date)}
              </p>
              <div className="flex items-center gap-3">
                {frames.length > 1 && (
                  <span aria-hidden="true" className="flex gap-1">
                    {frames.map((chart, i) => (
                      <span
                        key={chart.id}
                        className={cn(
                          'h-1 rounded-full transition-all duration-300',
                          i === frame ? 'w-5 bg-[var(--st-fg)]' : 'w-1.5 bg-[var(--st-faint)]',
                        )}
                      />
                    ))}
                  </span>
                )}
                {current.original && (
                  <Link
                    href={chartViewerUrl(current.original, `${current.symbol} ${current.timeframe}`)}
                    target="_blank"
                    className="hidden items-center gap-1 underline-offset-4 hover:text-[var(--st-fg)] hover:underline md:inline-flex"
                  >
                    Full chart
                    <ArrowUpRight aria-hidden="true" className="h-3.5 w-3.5" />
                  </Link>
                )}
              </div>
            </div>
          )}
        </motion.div>
      </div>

      {/* The wall */}
      {rows.length > 0 && (
        <motion.div
          className={cn('absolute inset-0', !wallOn && 'pointer-events-none')}
          style={{ opacity: wallOpacity }}
          inert={!wallOn}
        >
          <motion.div
            className="absolute inset-0 flex flex-col justify-center gap-3 md:gap-4"
            style={{ scale: wallScale, rotate: reduce ? 0 : -5 }}
          >
            {near &&
              rows.map((row, i) => <WallRow key={i} charts={row} progress={progress} direction={i % 2 === 0 ? 1 : -1} />)}
          </motion.div>
          <div className="story-wall-scrim absolute inset-0 flex flex-col items-center justify-center px-6 text-center">
            {total !== null && (
              <p className="text-[clamp(4rem,13vw,11rem)] font-bold leading-none tracking-[-0.055em]">
                <CountUp value={total} active={wallOn} />
              </p>
            )}
            <p className="mt-3 max-w-xl text-base leading-relaxed text-[var(--st-dim)] md:text-xl">
              Annotated MarketSurge charts of the trades worth studying. Filter by ticker or tag to find a pattern.
            </p>
            <StoryLink href="/charts" label="Charts" source="home_story_charts" className="mt-7">
              Open the charts
            </StoryLink>
            <p className="mt-6 text-[11px] text-[var(--st-dim)]">Charts courtesy of MarketSurge. © MarketSurge. #IBDpartner</p>
          </div>
        </motion.div>
      )}
    </Stage>
  )
}
