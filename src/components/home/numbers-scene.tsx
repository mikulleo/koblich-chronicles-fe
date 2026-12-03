// components/home/numbers-scene.tsx
'use client'

import { useCallback, useEffect, useMemo, useRef } from 'react'
import { useTheme } from 'next-themes'
import { useMotionValueEvent } from 'framer-motion'
import { ChapterLabel, CountUp, Stage, StepStack, StoryLink, clamp, ramp, useDerived, useStageProgress } from './story-kit'
import { readColors, type CanvasColors } from './trade-canvas'
import type { StoryStats } from './use-story-data'

/* Where on the scroll each statement takes over */
const STEPS = [0, 0.2, 0.42, 0.63, 0.84]

const signed = (value: number, digits = 1) => `${value >= 0 ? '+' : '−'}${Math.abs(value).toFixed(digits)}`

/**
 * The scale of the bars. A handful of outliers would flatten everything else, so the
 * scale ends at the 97th percentile on each side; the few bars beyond it run off the
 * plot and the real extremes are written next to them.
 */
function scaleOf(results: number[]) {
  const losses = results.filter((value) => value < 0).map(Math.abs).sort((a, b) => a - b)
  const gains = results.filter((value) => value >= 0).sort((a, b) => a - b)
  const quantile = (values: number[]) => values[Math.floor(values.length * 0.97)] ?? values[values.length - 1] ?? 1
  return { down: Math.max(1, quantile(losses)), up: Math.max(1, quantile(gains)) }
}

interface BarsInput {
  ctx: CanvasRenderingContext2D
  width: number
  height: number
  stats: StoryStats
  scale: { down: number; up: number }
  p: number
  colors: CanvasColors
}

/** Every trade as one bar, worst to best. `p` is the scroll progress of the chapter. */
function drawBars({ ctx, width: W, height: H, stats, scale, p, colors: c }: BarsInput) {
  const { results } = stats
  const n = results.length
  ctx.clearRect(0, 0, W, H)
  if (!n) return

  const compact = W < 640
  const marginX = compact ? 20 : Math.round(W * 0.05)
  const top = 24
  const bottom = H - 30
  const plotW = W - marginX * 2
  const zeroY = top + (bottom - top) * (scale.up / (scale.up + scale.down))
  const unit = (bottom - top) / (scale.up + scale.down)
  const y = (value: number) => zeroY - value * unit
  const slot = plotW / n
  const barW = Math.max(0.6, slot - (slot > 2.4 ? 0.8 : 0))
  const split = results.findIndex((value) => value >= 0)
  const splitIndex = split === -1 ? n : split
  const splitX = marginX + splitIndex * slot

  const losersOn = ramp(p, STEPS[1] - 0.03, STEPS[1] + 0.06)
  const winnersOn = ramp(p, STEPS[3] - 0.03, STEPS[3] + 0.06)

  /* ── Bars ── */
  for (let i = 0; i < n; i++) {
    const value = results[i]
    const from = 0.01 + 0.13 * (i / n)
    const grow = ramp(p, from, from + 0.07)
    if (grow <= 0) continue
    const tip = clamp(y(value * grow), top - 14, bottom + 14)
    const x = marginX + i * slot + (slot - barW) / 2
    const colored = value < 0 ? losersOn : winnersOn
    const rectY = Math.min(zeroY, tip)
    const rectH = Math.max(0.75, Math.abs(tip - zeroY))
    if (colored < 1) {
      ctx.globalAlpha = 0.3 * (1 - colored)
      ctx.fillStyle = c.fg
      ctx.fillRect(x, rectY, barW, rectH)
    }
    if (colored > 0) {
      ctx.globalAlpha = colored
      ctx.fillStyle = value < 0 ? c.down : c.up
      ctx.fillRect(x, rectY, barW, rectH)
    }
  }

  /* ── Zero line ── */
  ctx.globalAlpha = 0.35 * ramp(p, 0, 0.06)
  ctx.strokeStyle = c.fg
  ctx.lineWidth = 1
  ctx.beginPath()
  ctx.moveTo(marginX, Math.round(zeroY) + 0.5)
  ctx.lineTo(W - marginX, Math.round(zeroY) + 0.5)
  ctx.stroke()

  const fontSize = compact ? 11 : 13
  ctx.font = `600 ${fontSize}px ${c.font}`
  ctx.textBaseline = 'middle'

  /* ── Where losers end and winners begin ── */
  if (losersOn > 0) {
    ctx.globalAlpha = 0.5 * losersOn
    ctx.setLineDash([3, 4])
    ctx.beginPath()
    ctx.moveTo(Math.round(splitX) + 0.5, top)
    ctx.lineTo(Math.round(splitX) + 0.5, bottom)
    ctx.stroke()
    ctx.setLineDash([])
    ctx.globalAlpha = losersOn
    ctx.fillStyle = c.down
    ctx.textAlign = 'right'
    ctx.fillText(`${stats.losing} losers`, splitX - 10, top + 6)
    ctx.fillStyle = winnersOn > 0.5 ? c.up : c.fg
    ctx.globalAlpha = losersOn * (winnersOn > 0.5 ? 1 : 0.6)
    ctx.textAlign = 'left'
    ctx.fillText(`${stats.winning} winners`, splitX + 10, bottom - 6)
  }

  /* ── The two averages ── */
  const averageLine = (value: number, fromX: number, toX: number, color: string, on: number, label: string, align: 'left' | 'right') => {
    if (on <= 0) return
    const py = Math.round(y(value)) + 0.5
    const end = fromX + (toX - fromX) * on
    ctx.globalAlpha = 0.95 * on
    ctx.strokeStyle = color
    ctx.lineWidth = 1.5
    ctx.setLineDash([6, 4])
    ctx.beginPath()
    ctx.moveTo(fromX, py)
    ctx.lineTo(end, py)
    ctx.stroke()
    ctx.setLineDash([])

    // The label sits next to the divider, where the bars are short and leave room
    const textW = ctx.measureText(label).width
    const boxW = textW + 16
    const boxX = align === 'right' ? fromX - 10 - boxW : fromX + 10
    const boxY = value < 0 ? py + 9 : py - 9 - (fontSize + 10)
    ctx.globalAlpha = on
    ctx.fillStyle = color
    ctx.beginPath()
    ctx.roundRect(boxX, boxY, boxW, fontSize + 10, (fontSize + 10) / 2)
    ctx.fill()
    ctx.fillStyle = c.bg
    ctx.textAlign = 'left'
    ctx.fillText(label, boxX + 8, boxY + (fontSize + 10) / 2 + 0.5)
  }
  averageLine(
    stats.averageLoss,
    splitX,
    marginX,
    c.down,
    ramp(p, STEPS[2] - 0.02, STEPS[2] + 0.08),
    `average ${signed(stats.averageLoss)}%`,
    'right',
  )
  averageLine(
    stats.averageWin,
    splitX,
    W - marginX,
    c.up,
    ramp(p, STEPS[3], STEPS[3] + 0.1),
    `average ${signed(stats.averageWin)}%`,
    'left',
  )

  /* ── The real extremes, beyond the scale ── */
  const edges = ramp(p, 0.14, 0.2)
  ctx.font = `500 ${fontSize - 1}px ${c.font}`
  ctx.fillStyle = c.fg
  ctx.globalAlpha = 0.55 * edges
  ctx.textAlign = 'left'
  ctx.fillText(`worst ${signed(stats.maxLoss)}%`, marginX, zeroY - 14)
  ctx.textAlign = 'right'
  ctx.fillText(`best ${signed(stats.maxGain)}%`, W - marginX, zeroY + 16)

  ctx.globalAlpha = 1
}

const HEADLINE = 'text-[clamp(2.3rem,5.6vw,5rem)] font-bold leading-[0.98] tracking-[-0.045em]'
const SUBLINE = 'mt-4 max-w-xl text-base leading-relaxed text-[var(--st-dim)] md:text-xl'

export function NumbersScene({ number, stats, loading }: { number: string; stats: StoryStats | null; loading: boolean }) {
  const stageRef = useRef<HTMLElement>(null)
  const boxRef = useRef<HTMLDivElement>(null)
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const progress = useStageProgress(stageRef)
  const { resolvedTheme } = useTheme()

  const scale = useMemo(() => (stats ? scaleOf(stats.results) : null), [stats])
  const sizeRef = useRef({ width: 0, height: 0 })
  const colorsRef = useRef<CanvasColors | null>(null)
  const frameRef = useRef(0)
  const drawRef = useRef<() => void>(() => undefined)

  drawRef.current = () => {
    const canvas = canvasRef.current
    const { width, height } = sizeRef.current
    if (!canvas || !stats || !scale || !width || !height) return
    if (!colorsRef.current && stageRef.current) colorsRef.current = readColors(stageRef.current)
    const ctx = canvas.getContext('2d')
    if (!ctx || !colorsRef.current) return
    const dpr = Math.min(window.devicePixelRatio || 1, 2)
    if (canvas.width !== Math.round(width * dpr) || canvas.height !== Math.round(height * dpr)) {
      canvas.width = Math.round(width * dpr)
      canvas.height = Math.round(height * dpr)
    }
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
    drawBars({ ctx, width, height, stats, scale, p: progress.get(), colors: colorsRef.current })
  }

  const schedule = useCallback(() => {
    if (frameRef.current) return
    frameRef.current = requestAnimationFrame(() => {
      frameRef.current = 0
      drawRef.current()
    })
  }, [])

  useMotionValueEvent(progress, 'change', schedule)
  useEffect(schedule, [schedule, stats])
  useEffect(
    () => () => {
      // Reset as well as cancel: a remount (React strict mode does one) must be able to schedule again
      cancelAnimationFrame(frameRef.current)
      frameRef.current = 0
    },
    [],
  )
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
  }, [schedule, stats])

  const step = useDerived(progress, (v) => {
    let index = 0
    STEPS.forEach((from, i) => {
      if (v >= from) index = i
    })
    return index
  })

  // Keeps its place while loading (the stage must exist from the first render for the
  // scroll tracking to attach to it); disappears if the numbers cannot be had
  if (!stats && !loading) return null

  return (
    <Stage ref={stageRef} id="numbers" screens={4.4} label="The numbers" className="bg-[var(--st-bg)]">
      <div className="absolute inset-x-5 top-20 md:inset-x-[5vw] md:top-24">
        <ChapterLabel number={number}>The numbers</ChapterLabel>
      </div>

      {stats && (
        <StepStack active={step} align="start" className="absolute inset-x-5 top-[7.5rem] h-[17rem] md:inset-x-[5vw] md:top-[9.5rem]">
          {[
            <div key="all">
              <h2 className={HEADLINE}>
                <CountUp value={stats.total} /> trades.
              </h2>
              <p className={SUBLINE}>
                Every bar is one closed trade{stats.since ? ` since ${stats.since}` : ''}, sorted from the worst to the best.
              </p>
            </div>,
            <div key="half">
              <p className={HEADLINE}>Half of them lose.</p>
              <p className={SUBLINE}>A batting average of {stats.battingAverage.toFixed(1)}%.</p>
            </div>,
            <div key="losers">
              <p className={HEADLINE}>Losers get cut.</p>
              <p className={SUBLINE}>
                {signed(stats.averageLoss)}% on average, gone after {Math.round(stats.daysLosers)} days.
              </p>
            </div>,
            <div key="winners">
              <p className={HEADLINE}>Winners get time.</p>
              <p className={SUBLINE}>
                {signed(stats.averageWin)}% on average, held for {Math.round(stats.daysWinners)} days.
              </p>
            </div>,
            <div key="edge">
              <p className={HEADLINE}>
                <CountUp value={stats.winLossRatio} decimals={2} active={step === 4} /> to 1.
              </p>
              <p className={SUBLINE}>
                The average win against the average loss. Profit factor {stats.profitFactor.toFixed(2)}.
              </p>
              <div className="mt-6 flex flex-wrap items-center gap-x-5 gap-y-3">
                <StoryLink href="/statistics" label="Statistics" source="home_story_numbers">
                  Explore the statistics
                </StoryLink>
                <p className="text-xs text-[var(--st-dim)]">Past performance is not indicative of future results.</p>
              </div>
            </div>,
          ]}
        </StepStack>
      )}

      <div ref={boxRef} className="absolute inset-x-0 bottom-0 top-[25rem] md:top-[24rem]">
        <canvas ref={canvasRef} aria-hidden="true" className="h-full w-full" />
      </div>
    </Stage>
  )
}
