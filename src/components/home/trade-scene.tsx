// components/home/trade-scene.tsx
'use client'

import { useCallback, useEffect, useMemo, useRef } from 'react'
import { useTheme } from 'next-themes'
import {
  animate,
  motion,
  useMotionValue,
  useMotionValueEvent,
  useReducedMotion,
  useTransform,
} from 'framer-motion'
import { useIsMobile } from '@/hooks/use-mobile'
import { ChapterLabel, CountUp, Stage, StepStack, StoryLink, ramp, useDerived, useStageProgress } from './story-kit'
import {
  buildRanges,
  drawTrade,
  priceAt,
  readColors,
  volumeCapOf,
  type CanvasColors,
  type CanvasLayout,
  type PriceRanges,
} from './trade-canvas'
import type { FeaturedTrade, StoryEvent } from './use-story-data'

/* ------------------------------------------------------------------ */
/* Scroll → replay clock                                                */
/* ------------------------------------------------------------------ */

/** Where on the scroll the headline has gone and the replay has the stage */
const HERO_END = 0.075
/** Where the trade is closed and the result is shown */
const RESULT_FROM = 0.925

/**
 * Maps scroll progress to the replay clock. The base in front of the entry glides
 * by; from the entry on, every candle gets its share of the scroll and a candle on
 * which something happened gets more, so no caption flashes past.
 */
function buildTimeline(trade: FeaturedTrade) {
  const { entryIndex, endIndex, events, candles } = trade
  const SETUP_END = 0.17
  const MANAGE_END = 0.9
  const progress = [0, SETUP_END]
  const clock = [Math.max(0, entryIndex - 9), entryIndex - 1]

  const weights: number[] = []
  for (let i = entryIndex; i <= endIndex; i++) {
    weights.push(1 + 1.4 * events.filter((event) => event.index === i).length)
  }
  const total = weights.reduce((sum, weight) => sum + weight, 0)
  let passed = 0
  weights.forEach((weight, k) => {
    passed += weight
    progress.push(SETUP_END + (MANAGE_END - SETUP_END) * (passed / total))
    clock.push(entryIndex + k)
  })
  progress.push(1)
  clock.push(endIndex + Math.min(2, candles.length - 1 - endIndex))
  return { progress, clock }
}

function piecewise(xs: number[], ys: number[], v: number): number {
  if (v <= xs[0]) return ys[0]
  for (let i = 1; i < xs.length; i++) {
    if (v <= xs[i]) return ys[i - 1] + ((ys[i] - ys[i - 1]) * (v - xs[i - 1])) / (xs[i] - xs[i - 1] || 1)
  }
  return ys[ys.length - 1]
}

/* ------------------------------------------------------------------ */
/* Wording                                                              */
/* ------------------------------------------------------------------ */

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec']
const shortDate = (date: string) => `${MONTHS[Number(date.slice(5, 7)) - 1]} ${Number(date.slice(8, 10))}`
const longDate = (date: string) => `${shortDate(date)}, ${date.slice(0, 4)}`
const signed = (value: number, digits = 1) => `${value >= 0 ? '+' : '−'}${Math.abs(value).toFixed(digits)}`

function money(value: number, currency: string): string {
  try {
    return new Intl.NumberFormat('en-US', { style: 'currency', currency, minimumFractionDigits: 2 }).format(value)
  } catch {
    return value.toFixed(2)
  }
}

function eventLabel(event: StoryEvent, trade: FeaturedTrade): string {
  if (event.kind === 'entry') return 'Entry'
  if (event.kind === 'stop') return event.price >= trade.entryPrice ? 'Stop raised' : 'Stop moved'
  const stopped = event.reason === 'stop' || event.reason === 'backstop'
  if (event.final) return stopped ? 'Stopped out' : 'Final exit'
  if (stopped) return 'Stop hit'
  if (event.reason === 'strength') return 'Sold into strength'
  if (event.reason === 'violation') return 'Sold on a violation'
  return 'Reduced'
}

function eventFacts(event: StoryEvent, trade: FeaturedTrade): string {
  const price = money(event.price, trade.currency)
  if (event.kind === 'entry') return `${longDate(event.date)} · ${trade.riskPercent.toFixed(1)}% from entry to stop`
  if (event.kind === 'stop') return `${shortDate(event.date)} · stop at ${price}`
  const change = (event.price / trade.entryPrice - 1) * 100
  return `${shortDate(event.date)} · ${Math.round(event.sold * 100)}% of the position at ${price} · ${signed(change)}%`
}

/* ------------------------------------------------------------------ */
/* Captions                                                             */
/* ------------------------------------------------------------------ */

function Badge({ tone, children }: { tone: 'accent' | 'up' | 'down' | 'plain'; children: React.ReactNode }) {
  const color =
    tone === 'accent' ? 'var(--st-accent)' : tone === 'up' ? 'var(--st-up)' : tone === 'down' ? 'var(--st-down)' : 'var(--st-fg)'
  return (
    <span className="inline-flex items-center gap-2 text-[11px] font-semibold uppercase tracking-[0.18em]" style={{ color }}>
      <span aria-hidden="true" className="h-1.5 w-1.5 rounded-full" style={{ backgroundColor: color }} />
      {children}
    </span>
  )
}

const CAPTION_TEXT = 'mt-3 text-[clamp(1.3rem,2.25vw,2.05rem)] font-semibold leading-[1.18] tracking-[-0.022em] text-balance'
const CAPTION_FACTS = 'mt-3 text-sm tabular-nums text-[var(--st-dim)]'

function HeldMeter({ held }: { held: number }) {
  return (
    <div className="mt-5 flex items-center gap-3 text-xs tabular-nums text-[var(--st-dim)]">
      <span className="h-1 w-28 overflow-hidden rounded-full bg-[var(--st-line)]">
        <span
          className="block h-full rounded-full bg-[var(--st-fg)] transition-[width] duration-500 ease-out"
          style={{ width: `${Math.round(held * 100)}%` }}
        />
      </span>
      {held > 0.005 ? `${Math.round(held * 100)}% of the position held` : 'Position closed'}
    </div>
  )
}

function SetupCaption({ trade }: { trade: FeaturedTrade }) {
  const chart = trade.charts.find((item) => item.notes.setupEntry) ?? trade.charts[0]
  const notes = chart?.notes
  return (
    <div>
      <Badge tone="plain">The setup</Badge>
      <p className={CAPTION_TEXT}>
        {notes?.setupEntry ? <>&ldquo;{notes.setupEntry}&rdquo;</> : `${trade.symbol}, before the entry.`}
      </p>
      {(notes?.trend || notes?.fundamentals) && (
        <p className={CAPTION_FACTS}>{[notes.trend, notes.fundamentals].filter(Boolean).join(' · ')}</p>
      )}
    </div>
  )
}

function EventCaption({ event, trade }: { event: StoryEvent; trade: FeaturedTrade }) {
  const tone =
    event.kind === 'entry' ? 'accent' : event.kind === 'stop' ? (event.price >= trade.entryPrice ? 'up' : 'down') : 'plain'
  const price = money(event.price, trade.currency)
  const fallback =
    event.kind === 'entry'
      ? `In at ${price}. Stop at ${money(trade.initialStop, trade.currency)}.`
      : event.kind === 'stop'
        ? `Stop to ${price}.`
        : `${Math.round(event.sold * 100)}% sold at ${price}.`
  return (
    <div>
      <Badge tone={tone}>{eventLabel(event, trade)}</Badge>
      <p className={CAPTION_TEXT}>{event.note ? <>&ldquo;{event.note}&rdquo;</> : fallback}</p>
      <p className={CAPTION_FACTS}>{eventFacts(event, trade)}</p>
      {event.kind !== 'entry' && <HeldMeter held={event.held} />}
    </div>
  )
}

function ResultCaption({ trade, active }: { trade: FeaturedTrade; active: boolean }) {
  const sells = trade.events.filter((event) => event.kind === 'exit').length
  const stops = trade.events.filter((event) => event.kind === 'stop').length
  return (
    <div>
      <Badge tone={trade.rRatio >= 0 ? 'up' : 'down'}>The result</Badge>
      <p className="mt-2 text-[clamp(3.4rem,8vw,7rem)] font-bold leading-none tracking-[-0.05em]">
        <CountUp value={trade.rRatio} decimals={2} prefix={trade.rRatio >= 0 ? '+' : ''} suffix="R" active={active} />
      </p>
      <p className="mt-3 text-base tabular-nums text-[var(--st-dim)] md:text-lg">
        {signed(trade.profitLossPercent)}% on the position in {trade.daysHeld} days. {sells} sells
        {stops > 0 ? `, ${stops} stop moves` : ''}.
      </p>
      <div className="mt-6 flex flex-wrap gap-3">
        <StoryLink href="/trades" label="Trades" source="home_story_trade">
          Browse all trades
        </StoryLink>
        <StoryLink href="/gym" label="Trading Gym" source="home_story_trade" variant="outline">
          Replay one yourself
        </StoryLink>
      </div>
    </div>
  )
}

/* ------------------------------------------------------------------ */
/* The headline                                                         */
/* ------------------------------------------------------------------ */

function RisingLine({ children, delay }: { children: React.ReactNode; delay: number }) {
  const reduce = useReducedMotion()
  return (
    <span className="block overflow-hidden pb-[0.08em]">
      <motion.span
        className="block"
        initial={reduce ? false : { y: '105%' }}
        animate={{ y: 0 }}
        transition={{ duration: 1, delay, ease: [0.16, 1, 0.3, 1] }}
      >
        {children}
      </motion.span>
    </span>
  )
}

/* ------------------------------------------------------------------ */
/* The scene                                                            */
/* ------------------------------------------------------------------ */

export function TradeScene({
  trade,
  loading,
  membershipVisible,
}: {
  trade: FeaturedTrade | null
  loading: boolean
  membershipVisible: boolean
}) {
  const stageRef = useRef<HTMLElement>(null)
  const boxRef = useRef<HTMLDivElement>(null)
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const dateRef = useRef<HTMLParagraphElement>(null)
  const changeRef = useRef<HTMLParagraphElement>(null)

  const reduce = useReducedMotion()
  const isMobile = useIsMobile()
  const { resolvedTheme } = useTheme()
  const progress = useStageProgress(stageRef)

  // Without a trade to replay this is a plain one-screen headline
  const replay = Boolean(trade)
  const screens = replay || loading ? 7.5 : 1

  /* ── Scroll → clock ── */
  const timeline = useMemo(() => (trade ? buildTimeline(trade) : null), [trade])
  const timelineRef = useRef(timeline)
  timelineRef.current = timeline
  const clock = useTransform(progress, (v) => {
    const current = timelineRef.current
    return current ? piecewise(current.progress, current.clock, v) : 0
  })
  // On arrival the base draws itself in from the left
  const intro = useMotionValue(1)

  /* ── What the canvas needs ── */
  const layout = useMemo<CanvasLayout>(
    () =>
      isMobile
        ? { visible: 44, anchor: 0.86, axis: 78, padTop: 74, padBottom: 22, volume: 38, focus: 30 }
        : { visible: 96, anchor: 0.72, axis: 100, padTop: 112, padBottom: 30, volume: 76, focus: 40 },
    [isMobile],
  )
  const prepared = useMemo(() => {
    if (!trade) return null
    return {
      ranges: buildRanges(trade, layout) as PriceRanges,
      volumeCap: volumeCapOf(trade),
    }
  }, [trade, layout])

  const sizeRef = useRef({ width: 0, height: 0 })
  const colorsRef = useRef<CanvasColors | null>(null)
  const frameRef = useRef(0)
  const drawRef = useRef<() => void>(() => undefined)

  drawRef.current = () => {
    const canvas = canvasRef.current
    const { width, height } = sizeRef.current
    if (!canvas || !trade || !prepared || !width || !height) return
    if (!colorsRef.current && stageRef.current) colorsRef.current = readColors(stageRef.current)
    const ctx = canvas.getContext('2d')
    if (!ctx || !colorsRef.current) return

    const dpr = Math.min(window.devicePixelRatio || 1, 2)
    if (canvas.width !== Math.round(width * dpr) || canvas.height !== Math.round(height * dpr)) {
      canvas.width = Math.round(width * dpr)
      canvas.height = Math.round(height * dpr)
    }
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0)

    const cur = clock.get() - intro.get() * 26
    const p = progress.get()
    // Under the headline the chart keeps to the right; it glides into place as the headline leaves
    const aside = isMobile ? 0 : 1 - ramp(p, 0.015, HERO_END + 0.04)
    canvas.style.setProperty('--story-fade-shift', `${(aside * 15).toFixed(2)}%`)
    let active = -1
    if (p < RESULT_FROM) {
      trade.events.forEach((event, i) => {
        if (event.at <= cur) active = i
      })
    }
    drawTrade({
      ctx,
      width,
      height,
      trade,
      ranges: prepared.ranges,
      cur,
      active,
      colors: colorsRef.current,
      layout,
      volumeCap: prepared.volumeCap,
      anchorShift: aside * 0.14,
    })

    // The readout above the price axis
    const { index, price } = priceAt(trade, cur)
    if (dateRef.current) {
      const day = index - trade.entryIndex + 1
      dateRef.current.textContent =
        day >= 1 ? `${shortDate(trade.candles[index].time)} · day ${day}` : shortDate(trade.candles[index].time)
    }
    if (changeRef.current) {
      const inTrade = cur >= trade.events[0].at
      const change = (price / trade.entryPrice - 1) * 100
      changeRef.current.textContent = inTrade ? `${signed(change)}% vs entry` : 'before the entry'
      changeRef.current.style.color = inTrade ? (change >= 0 ? 'var(--st-up)' : 'var(--st-down)') : 'var(--st-dim)'
    }
  }

  const schedule = useCallback(() => {
    if (frameRef.current) return
    frameRef.current = requestAnimationFrame(() => {
      frameRef.current = 0
      drawRef.current()
    })
  }, [])

  useMotionValueEvent(clock, 'change', schedule)
  useMotionValueEvent(progress, 'change', schedule)
  useMotionValueEvent(intro, 'change', schedule)
  useEffect(schedule, [schedule, trade, prepared, layout])
  useEffect(
    () => () => {
      // Reset as well as cancel: a remount (React strict mode does one) must be able to schedule again
      cancelAnimationFrame(frameRef.current)
      frameRef.current = 0
    },
    [],
  )

  // Theme switched: the tokens changed, read them again
  useEffect(() => {
    colorsRef.current = null
    schedule()
  }, [resolvedTheme, schedule])

  useEffect(() => {
    const box = boxRef.current
    if (!box) return
    const observer = new ResizeObserver(([entry]) => {
      sizeRef.current = { width: entry.contentRect.width, height: entry.contentRect.height }
      schedule()
    })
    observer.observe(box)
    return () => observer.disconnect()
  }, [schedule])

  useEffect(() => {
    if (!trade) return
    if (reduce) {
      intro.set(0)
      return
    }
    const controls = animate(intro, 0, { duration: 2.2, ease: [0.16, 1, 0.3, 1] })
    return () => controls.stop()
  }, [trade, reduce, intro])

  /* ── What is on stage ── */
  const phase = useDerived(progress, (v) => (v < HERO_END ? 'hero' : v >= RESULT_FROM ? 'result' : 'story'))
  const activeEvent = useDerived(
    clock,
    (v) => {
      let index = -1
      trade?.events.forEach((event, i) => {
        if (event.at <= v) index = i
      })
      return index
    },
    [trade],
  )
  // 0 = the setup, 1…n = the events, n + 1 = the result
  const caption = !trade ? 0 : phase === 'result' ? trade.events.length + 1 : activeEvent + 1

  const heroOpacity = useTransform(progress, [0.02, HERO_END], [1, 0])
  const heroY = useTransform(progress, [0, HERO_END], [0, -70])
  const hudOpacity = useTransform(progress, [HERO_END * 0.8, HERO_END + 0.035], [0, 1])
  const cueOpacity = useTransform(progress, [0, 0.02], [1, 0])

  return (
    <Stage ref={stageRef} id="trade" screens={screens} label="One trade, start to finish" className="bg-[var(--st-bg)]">
      {/* The replay */}
      <div ref={boxRef} className="absolute inset-x-0 top-14 bottom-[40%] md:bottom-0">
        <canvas
          ref={canvasRef}
          aria-hidden="true"
          className="story-chart-fade h-full w-full transition-opacity duration-1000"
          style={{ opacity: trade ? 1 : 0 }}
        />
      </div>

      {/* The headline */}
      <motion.div
        className="absolute inset-0 flex flex-col justify-end px-5 pb-9 md:justify-center md:px-[5vw] md:pb-0"
        style={replay ? { opacity: heroOpacity, y: heroY, pointerEvents: phase === 'hero' ? 'auto' : 'none' } : undefined}
        inert={replay && phase !== 'hero'}
      >
        <div className="max-w-[46rem]">
          <h1>
            <motion.span
              className="block text-xs font-semibold uppercase tracking-[0.24em] text-[var(--st-dim)] md:text-[13px]"
              initial={reduce ? false : { opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ duration: 1, delay: 0.1 }}
            >
              Koblich Chronicles
            </motion.span>
            <span className="mt-4 block text-[clamp(2.9rem,8.4vw,7.6rem)] font-bold leading-[0.94] tracking-[-0.048em] md:mt-5">
              <RisingLine delay={0.15}>Real trades.</RisingLine>
              <RisingLine delay={0.28}>No hindsight.</RisingLine>
            </span>
          </h1>
          <motion.div
            initial={reduce ? false : { opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.9, delay: 0.55, ease: [0.22, 1, 0.36, 1] }}
          >
            <p className="mt-5 max-w-xl text-base leading-relaxed text-[var(--st-dim)] md:mt-7 md:text-xl">
              {membershipVisible
                ? 'An interactive stock model book: real trades, annotated charts, and my weekly view on the markets.'
                : 'Interactive stock model-book with insights to single trades'}
            </p>
            <div className="mt-6 flex flex-wrap gap-3 md:mt-8">
              <StoryLink href="/trades" label="Trades" source="home_hero">
                Browse the trades
              </StoryLink>
              {membershipVisible && (
                <StoryLink href="/membership" label="Membership" source="home_hero" variant="outline">
                  Membership
                </StoryLink>
              )}
            </div>
          </motion.div>
        </div>
      </motion.div>

      {/* Scroll cue */}
      {replay && (
        <motion.div
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 bottom-6 hidden flex-col items-center gap-2 text-[11px] font-semibold uppercase tracking-[0.22em] text-[var(--st-dim)] md:flex"
          style={{ opacity: cueOpacity }}
        >
          Scroll to follow one trade
          <span className="story-scroll-cue block h-9 w-px bg-[var(--st-fg)]" />
        </motion.div>
      )}

      {/* The trade, told */}
      {trade && (
        <motion.div className="pointer-events-none absolute inset-0" style={{ opacity: hudOpacity }} inert={phase === 'hero'}>
          {/* The replay is a drawing: this says the same in words */}
          <p className="sr-only">
            {trade.symbol}, {trade.name}: bought on {longDate(trade.entryDate)} at {money(trade.entryPrice, trade.currency)} with a
            stop at {money(trade.initialStop, trade.currency)}. Closed after {trade.daysHeld} days at {signed(trade.rRatio, 2)}R,{' '}
            {signed(trade.profitLossPercent)}% on the position.
          </p>
          <div className="absolute left-5 top-[4.6rem] md:left-[5vw] md:top-24">
            <ChapterLabel number="01">One trade, start to finish</ChapterLabel>
            <div className="mt-3 flex items-baseline gap-3 md:mt-5">
              <p className="text-3xl font-bold tracking-[-0.03em] md:text-5xl">{trade.symbol}</p>
              <p className="max-w-[40vw] truncate text-sm text-[var(--st-dim)] md:text-base">{trade.name}</p>
            </div>
            {trade.tags.length > 0 && (
              <p className="mt-2 hidden text-xs font-medium uppercase tracking-[0.14em] text-[var(--st-dim)] md:block">
                {trade.tags.slice(0, 3).join(' · ')}
              </p>
            )}
          </div>

          <div className="absolute right-[88px] top-[4.7rem] text-right md:right-[124px] md:top-24">
            <p ref={dateRef} className="text-xs font-semibold tabular-nums md:text-sm" />
            <p ref={changeRef} className="mt-0.5 text-xs font-semibold tabular-nums md:text-sm" />
          </div>

          <StepStack
            active={caption}
            align={isMobile ? 'start' : 'center'}
            className="absolute inset-x-5 bottom-4 top-[62%] md:inset-x-auto md:bottom-0 md:left-[5vw] md:top-28 md:w-[min(31vw,27rem)]"
          >
            {[
              <SetupCaption key="setup" trade={trade} />,
              ...trade.events.map((event, i) => <EventCaption key={i} event={event} trade={trade} />),
              <ResultCaption key="result" trade={trade} active={phase === 'result'} />,
            ]}
          </StepStack>
        </motion.div>
      )}
    </Stage>
  )
}
