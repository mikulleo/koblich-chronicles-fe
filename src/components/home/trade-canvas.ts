// components/home/trade-canvas.ts
//
// Draws the replayed trade of the home story onto a 2D canvas. Pure drawing: given a
// position on the replay clock it paints one frame, so scrolling can scrub through it.
//
// The replay clock (`cur`) counts fully drawn candles: at 41.0 candles 0–41 are
// complete, at 41.6 candle 42 is 60% formed. Nothing to the right of the clock is
// ever drawn — the chart knows as little about the future as the trade did.

import type { FeaturedTrade } from './use-story-data'

export interface CanvasColors {
  bg: string
  fg: string
  up: string
  down: string
  accent: string
  font: string
}

export interface CanvasLayout {
  /** Candles that fit across the plot */
  visible: number
  /** Where the current candle sits, as a fraction of the plot width */
  anchor: number
  /** Width of the price axis on the right */
  axis: number
  padTop: number
  padBottom: number
  /** Height of the volume strip */
  volume: number
  /** Candles the price scale looks back over (older ones may run off the plot) */
  focus: number
}

export interface PriceRanges {
  lo: Float64Array
  hi: Float64Array
}

export function readColors(element: HTMLElement): CanvasColors {
  const style = getComputedStyle(element)
  const value = (name: string) => style.getPropertyValue(name).trim()
  return {
    bg: value('--st-bg'),
    fg: value('--st-fg'),
    up: value('--st-up'),
    down: value('--st-down'),
    accent: value('--st-accent'),
    font: style.fontFamily,
  }
}

const clamp = (v: number, min = 0, max = 1) => Math.min(max, Math.max(min, v))
const lerp = (a: number, b: number, t: number) => a + (b - a) * t
const easeOut = (t: number) => 1 - (1 - t) ** 3

/** The stop level as a list of steps on the replay clock, first stop included */
function stopSteps(trade: FeaturedTrade) {
  const entry = trade.events[0]
  return [
    { at: entry.at, price: trade.initialStop },
    ...trade.events.filter((event) => event.kind === 'stop').map((event) => ({ at: event.at, price: event.price })),
  ]
}

/** How long (on the replay clock) a stop takes to slide to its new level */
const STOP_GLIDE = 0.45

function stopLevelAt(steps: { at: number; price: number }[], cur: number): number | null {
  let level: number | null = null
  for (let i = 0; i < steps.length; i++) {
    if (steps[i].at > cur) break
    const previous = i === 0 ? steps[0].price : steps[i - 1].price
    level = lerp(previous, steps[i].price, easeOut(clamp((cur - steps[i].at) / STOP_GLIDE)))
  }
  return level
}

/**
 * The price range shown at every candle, precomputed so the vertical scale moves
 * smoothly and never clips: it looks a few candles ahead (the scale starts opening
 * before a big candle arrives) and averages over the last few.
 */
export function buildRanges(trade: FeaturedTrade, layout: CanvasLayout): PriceRanges {
  const windowLeft = layout.focus
  const { candles, entryIndex } = trade
  const n = candles.length
  const rawLo = new Float64Array(n)
  const rawHi = new Float64Array(n)
  const steps = stopSteps(trade)

  for (let i = 0; i < n; i++) {
    let lo = Infinity
    let hi = -Infinity
    for (let j = Math.max(0, i - windowLeft); j <= i; j++) {
      if (candles[j].low < lo) lo = candles[j].low
      if (candles[j].high > hi) hi = candles[j].high
    }
    if (i >= entryIndex) {
      const stop = stopLevelAt(steps, i) ?? trade.initialStop
      lo = Math.min(lo, trade.entryPrice, stop, trade.initialStop)
      hi = Math.max(hi, trade.entryPrice)
    }
    rawLo[i] = lo
    rawHi[i] = hi
  }

  const AHEAD = 4
  const BACK = 3
  const aheadLo = new Float64Array(n)
  const aheadHi = new Float64Array(n)
  for (let i = 0; i < n; i++) {
    let lo = Infinity
    let hi = -Infinity
    for (let j = i; j <= Math.min(n - 1, i + AHEAD); j++) {
      lo = Math.min(lo, rawLo[j])
      hi = Math.max(hi, rawHi[j])
    }
    aheadLo[i] = lo
    aheadHi[i] = hi
  }
  const lo = new Float64Array(n)
  const hi = new Float64Array(n)
  for (let i = 0; i < n; i++) {
    let sumLo = 0
    let sumHi = 0
    let count = 0
    for (let j = Math.max(0, i - BACK); j <= i; j++) {
      sumLo += aheadLo[j]
      sumHi += aheadHi[j]
      count++
    }
    const l = sumLo / count
    const h = sumHi / count
    const pad = (h - l) * 0.07
    lo[i] = l - pad
    hi[i] = h + pad
  }
  return { lo, hi }
}

function niceStep(range: number, targetLines: number): number {
  const rough = range / targetLines
  const power = 10 ** Math.floor(Math.log10(rough))
  const unit = rough / power
  return (unit < 1.5 ? 1 : unit < 3.5 ? 2.5 : unit < 7.5 ? 5 : 10) * power
}

function roundRect(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number) {
  ctx.beginPath()
  ctx.moveTo(x + r, y)
  ctx.arcTo(x + w, y, x + w, y + h, r)
  ctx.arcTo(x + w, y + h, x, y + h, r)
  ctx.arcTo(x, y + h, x, y, r)
  ctx.arcTo(x, y, x + w, y, r)
  ctx.closePath()
}

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec']

export interface DrawInput {
  ctx: CanvasRenderingContext2D
  width: number
  height: number
  trade: FeaturedTrade
  ranges: PriceRanges
  cur: number
  /** Index into trade.events of the event being told right now (-1: none) */
  active: number
  colors: CanvasColors
  layout: CanvasLayout
  /** Largest volume bar that still fits the strip */
  volumeCap: number
  /** Moves the current candle further right (fraction of the plot width) */
  anchorShift?: number
}

export function drawTrade({
  ctx,
  width: W,
  height: H,
  trade,
  ranges,
  cur: rawCur,
  active,
  colors: c,
  layout: L,
  volumeCap,
  anchorShift = 0,
}: DrawInput) {
  const { candles, entryIndex, events } = trade
  const n = candles.length
  const cur = clamp(rawCur, 0, n - 1)
  const full = Math.floor(cur)
  const frac = cur - full
  const next = Math.min(n - 1, full + 1)

  const plotW = W - L.axis
  const step = plotW / L.visible
  const anchorX = plotW * (L.anchor + anchorShift)
  const x = (i: number) => anchorX - (cur - i) * step
  const first = Math.max(0, Math.floor(cur - anchorX / step) - 1)

  const lo = lerp(ranges.lo[full], ranges.lo[next], frac)
  const hi = lerp(ranges.hi[full], ranges.hi[next], frac)
  const top = L.padTop
  const bottom = H - L.padBottom - L.volume
  const y = (price: number) => bottom - ((price - lo) / (hi - lo)) * (bottom - top)

  ctx.clearRect(0, 0, W, H)
  ctx.lineJoin = 'round'
  ctx.lineCap = 'round'
  const fontSize = W < 640 ? 10 : 11
  ctx.font = `500 ${fontSize}px ${c.font}`
  ctx.textBaseline = 'middle'

  /* ── Grid and price axis ── */
  const gridStep = niceStep(hi - lo, H < 420 ? 4 : 6)
  const decimals = gridStep < 1 ? 2 : gridStep < 10 ? 1 : 0
  ctx.lineWidth = 1
  ctx.textAlign = 'right'
  for (let price = Math.ceil(lo / gridStep) * gridStep; price < hi; price += gridStep) {
    const py = Math.round(y(price)) + 0.5
    if (py < top - 6 || py > bottom + 6) continue
    ctx.globalAlpha = 0.07
    ctx.strokeStyle = c.fg
    ctx.beginPath()
    ctx.moveTo(0, py)
    ctx.lineTo(plotW, py)
    ctx.stroke()
    ctx.globalAlpha = 0.42
    ctx.fillStyle = c.fg
    ctx.fillText(price.toFixed(decimals), W - 10, py)
  }

  /* ── Months along the bottom ── */
  ctx.textAlign = 'left'
  ctx.globalAlpha = 0.42
  ctx.fillStyle = c.fg
  for (let i = Math.max(1, first); i <= full; i++) {
    const month = candles[i].time.slice(5, 7)
    if (month !== candles[i - 1].time.slice(5, 7)) {
      const px = x(i) - step * 0.3
      if (px > 4 && px < plotW - 24) ctx.fillText(MONTHS[Number(month) - 1], px, H - L.padBottom / 2)
    }
  }

  /* ── The candle being formed, as far as it has got ── */
  const forming =
    frac > 0.02 && full + 1 < n
      ? (() => {
          const candle = candles[full + 1]
          const reach = clamp(frac * 1.6)
          const close = lerp(candle.open, candle.close, easeOut(frac))
          return {
            open: candle.open,
            close,
            high: Math.max(candle.open, close, lerp(candle.open, candle.high, reach)),
            low: Math.min(candle.open, close, lerp(candle.open, candle.low, reach)),
            volume: (candle.volume ?? 0) * frac,
          }
        })()
      : null
  const lastClose = forming ? forming.close : candles[full].close
  const lastX = forming ? x(full + 1) : x(full)

  /* ── Entry, stop and the zone between them ── */
  const entry = events[0]
  const entered = cur >= entry.at
  const entryX = x(entryIndex)
  const entryY = y(trade.entryPrice)
  const steps = stopSteps(trade)
  const stopNow = stopLevelAt(steps, cur)
  const lineIn = easeOut(clamp((cur - entry.at) / 0.6))
  const lineEnd = lerp(entryX, plotW, lineIn)

  // The stop as a staircase: [x, y] points from the entry candle to the right edge
  const stair: [number, number][] = []
  if (entered && stopNow !== null) {
    stair.push([entryX, y(steps[0].price)])
    for (let i = 1; i < steps.length; i++) {
      if (steps[i].at > cur) break
      const glideEnd = Math.min(cur, steps[i].at + STOP_GLIDE)
      const level = lerp(steps[i - 1].price, steps[i].price, easeOut(clamp((glideEnd - steps[i].at) / STOP_GLIDE)))
      stair.push([Math.max(entryX, x(steps[i].at)), y(steps[i - 1].price)])
      stair.push([Math.max(entryX, x(glideEnd)), y(level)])
    }
    stair.push([lineEnd, y(stopNow)])

    // Risk below the entry in red, locked-in gain above it in green
    const zone = (clipTop: number, clipBottom: number, color: string) => {
      ctx.save()
      ctx.beginPath()
      ctx.rect(entryX, clipTop, lineEnd - entryX, clipBottom - clipTop)
      ctx.clip()
      ctx.beginPath()
      ctx.moveTo(stair[0][0], stair[0][1])
      stair.forEach(([px, py]) => ctx.lineTo(px, py))
      ctx.lineTo(lineEnd, entryY)
      ctx.lineTo(entryX, entryY)
      ctx.closePath()
      ctx.globalAlpha = 0.11 * lineIn
      ctx.fillStyle = color
      ctx.fill()
      ctx.restore()
    }
    zone(entryY, H, c.down)
    zone(0, entryY, c.up)
  }

  /* ── Volume ── */
  const bodyW = Math.max(1.5, step * 0.62)
  const volumeBase = H - L.padBottom
  const volumeBar = (i: number, volume: number, up: boolean) => {
    const h = clamp(volume / volumeCap) * L.volume
    ctx.globalAlpha = i < entryIndex ? 0.14 : 0.3
    ctx.fillStyle = up ? c.up : c.down
    ctx.fillRect(x(i) - bodyW / 2, volumeBase - h, bodyW, h)
  }
  for (let i = first; i <= full; i++) volumeBar(i, candles[i].volume ?? 0, candles[i].close >= candles[i].open)
  if (forming) volumeBar(full + 1, forming.volume, forming.close >= forming.open)

  /* ── Moving averages ── */
  const average = (series: (number | null)[], color: string, alpha: number, lineWidth: number) => {
    ctx.save()
    ctx.beginPath()
    ctx.rect(0, top - 8, plotW, bottom - top + 16)
    ctx.clip()
    ctx.beginPath()
    let started = false
    for (let i = first; i <= full; i++) {
      const value = series[i]
      if (value === null) continue
      if (started) ctx.lineTo(x(i), y(value))
      else ctx.moveTo(x(i), y(value))
      started = true
    }
    const before = series[full]
    const after = series[next]
    if (forming && started && before !== null && after !== null) {
      ctx.lineTo(x(full + 1), y(lerp(before, after, frac)))
    }
    ctx.globalAlpha = alpha
    ctx.strokeStyle = color
    ctx.lineWidth = lineWidth
    ctx.stroke()
    ctx.restore()
  }
  average(trade.ema21, c.accent, 0.5, 1.4)
  average(trade.sma10, c.fg, 0.22, 1.1)

  /* ── Candles ── */
  const candle = (i: number, open: number, high: number, low: number, close: number) => {
    const px = x(i)
    const up = close >= open
    ctx.globalAlpha = i < entryIndex ? 0.5 : 1
    ctx.strokeStyle = ctx.fillStyle = up ? c.up : c.down
    ctx.lineWidth = Math.max(1, Math.min(1.6, step * 0.14))
    ctx.beginPath()
    ctx.moveTo(px, y(high))
    ctx.lineTo(px, y(low))
    ctx.stroke()
    const bodyTop = y(Math.max(open, close))
    const bodyH = Math.max(1, y(Math.min(open, close)) - bodyTop)
    roundRect(ctx, px - bodyW / 2, bodyTop, bodyW, bodyH, Math.min(1.5, bodyW / 3, bodyH / 2))
    ctx.fill()
  }
  // Candles older than the scale looks back may fall outside it: keep them off the volume strip
  ctx.save()
  ctx.beginPath()
  ctx.rect(0, 0, plotW, bottom + 4)
  ctx.clip()
  for (let i = first; i <= full; i++) candle(i, candles[i].open, candles[i].high, candles[i].low, candles[i].close)
  if (forming) candle(full + 1, forming.open, forming.high, forming.low, forming.close)
  ctx.restore()

  const pills: { y: number; text: string; fill: string; ink: string; alpha: number }[] = []

  if (entered && stopNow !== null) {
    /* ── Entry line ── */
    ctx.globalAlpha = 0.85
    ctx.strokeStyle = c.accent
    ctx.lineWidth = 1.25
    ctx.setLineDash([])
    ctx.beginPath()
    ctx.moveTo(entryX, entryY)
    ctx.lineTo(lineEnd, entryY)
    ctx.stroke()

    /* ── Stop staircase ── */
    const aboveEntry = stopNow >= trade.entryPrice
    ctx.strokeStyle = aboveEntry ? c.up : c.down
    ctx.globalAlpha = 0.95
    ctx.lineWidth = 1.5
    ctx.setLineDash([5, 4])
    ctx.beginPath()
    ctx.moveTo(stair[0][0], stair[0][1])
    stair.forEach(([px, py]) => ctx.lineTo(px, py))
    ctx.stroke()
    ctx.setLineDash([])

    pills.push({ y: entryY, text: `Entry ${trade.entryPrice.toFixed(2)}`, fill: c.accent, ink: c.bg, alpha: lineIn })
    pills.push({ y: y(stopNow), text: `Stop ${stopNow.toFixed(2)}`, fill: aboveEntry ? c.up : c.down, ink: c.bg, alpha: lineIn })
  }

  /* ── Event markers ── */
  events.forEach((event, i) => {
    if (event.at > cur) return
    const grow = easeOut(clamp((cur - event.at) / 0.35))
    const on = i === active
    const px = event.kind === 'stop' ? Math.max(entryX, x(event.at)) : x(event.index)
    const py = y(event.price)
    const color = event.kind === 'entry' ? c.accent : event.kind === 'stop' ? (event.price >= trade.entryPrice ? c.up : c.down) : c.fg

    if (on) {
      ctx.globalAlpha = 0.16 * grow
      ctx.fillStyle = color
      ctx.beginPath()
      ctx.arc(px, py, 15 * grow, 0, Math.PI * 2)
      ctx.fill()
    }
    ctx.globalAlpha = grow
    if (event.kind === 'stop') {
      // a small diamond sitting on the staircase
      const r = (on ? 5 : 3.5) * grow
      ctx.fillStyle = color
      ctx.beginPath()
      ctx.moveTo(px, py - r)
      ctx.lineTo(px + r, py)
      ctx.lineTo(px, py + r)
      ctx.lineTo(px - r, py)
      ctx.closePath()
      ctx.fill()
    } else {
      const r = (on ? 6 : 4.5) * grow
      ctx.beginPath()
      ctx.arc(px, py, r, 0, Math.PI * 2)
      ctx.fillStyle = event.kind === 'entry' || on ? color : c.bg
      ctx.fill()
      ctx.lineWidth = 1.75
      ctx.strokeStyle = color
      ctx.stroke()
    }
  })

  /* ── Last price ── */
  const lastY = y(lastClose)
  ctx.globalAlpha = 0.28
  ctx.strokeStyle = c.fg
  ctx.lineWidth = 1
  ctx.setLineDash([2, 4])
  ctx.beginPath()
  ctx.moveTo(lastX + bodyW, Math.round(lastY) + 0.5)
  ctx.lineTo(plotW, Math.round(lastY) + 0.5)
  ctx.stroke()
  ctx.setLineDash([])
  pills.push({ y: lastY, text: lastClose.toFixed(2), fill: c.fg, ink: c.bg, alpha: 1 })

  /* ── Axis labels, kept from sitting on top of each other ── */
  const pillH = fontSize + 9
  pills.sort((a, b) => a.y - b.y)
  for (let i = 1; i < pills.length; i++) {
    if (pills[i].y - pills[i - 1].y < pillH + 2) pills[i].y = pills[i - 1].y + pillH + 2
  }
  ctx.font = `600 ${fontSize}px ${c.font}`
  ctx.textAlign = 'right'
  pills.forEach((pill) => {
    const textW = ctx.measureText(pill.text).width
    const w = textW + 14
    const px = W - 4 - w
    ctx.globalAlpha = pill.alpha
    ctx.fillStyle = pill.fill
    roundRect(ctx, px, pill.y - pillH / 2, w, pillH, pillH / 2)
    ctx.fill()
    ctx.fillStyle = pill.ink
    ctx.fillText(pill.text, W - 11, pill.y + 0.5)
  })

  ctx.globalAlpha = 1
}

/** The candle the replay clock is on, and the price it has reached there */
export function priceAt(trade: FeaturedTrade, rawCur: number): { index: number; price: number } {
  const { candles } = trade
  const cur = clamp(rawCur, 0, candles.length - 1)
  const full = Math.floor(cur)
  const frac = cur - full
  if (frac > 0.02 && full + 1 < candles.length) {
    const candle = candles[full + 1]
    return { index: full + 1, price: lerp(candle.open, candle.close, easeOut(frac)) }
  }
  return { index: full, price: candles[full].close }
}

/** The volume a full-height bar stands for: generous, so only real spikes reach the top */
export function volumeCapOf(trade: FeaturedTrade): number {
  const volumes = trade.candles.map((candle) => candle.volume ?? 0).sort((a, b) => a - b)
  return (volumes[Math.floor(volumes.length * 0.97)] || 1) * 1.15
}
