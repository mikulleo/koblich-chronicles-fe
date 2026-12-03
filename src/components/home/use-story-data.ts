// components/home/use-story-data.ts
'use client'

import { useEffect, useState } from 'react'
import apiClient from '@/lib/api/client'
import { cachedFetch } from '@/lib/prefetch-cache'
import { resolveChartImageUrl } from '@/lib/charts/chart-image-url'
import type { CandleData } from '@/lib/types/candlestick'
import type { StatsTrade, TradeStats } from '@/components/trades/trade-statistics'
import {
  FEATURED_RECENT_DAYS,
  FEATURED_TRADE_ID,
  HISTORY_BUFFER_DAYS,
  WALL_CHART_COUNT,
} from './story-config'

/* ------------------------------------------------------------------ */
/* Shapes the scenes work with                                          */
/* ------------------------------------------------------------------ */

export interface StoryImage {
  src: string
  width: number
  height: number
}

export interface StoryChart {
  id: number
  /** YYYY-MM-DD */
  date: string
  timeframe: string
  symbol: string
  notes: { setupEntry: string; trend: string; fundamentals: string; other: string }
  /** ~600px wide, for tiles */
  small: StoryImage | null
  /** ~1920px wide, for the framed chart */
  large: StoryImage | null
  /** Full-size file, for the chart viewer */
  original: string | null
  annotated: boolean
}

export type StoryEventKind = 'entry' | 'stop' | 'exit'

export interface StoryEvent {
  kind: StoryEventKind
  /** YYYY-MM-DD */
  date: string
  price: number
  note: string | null
  reason: string | null
  /** Exits: part of the whole position sold here (0–1) */
  sold: number
  /** Part of the position still held after this event (0–1) */
  held: number
  /** Candle the event happened on */
  index: number
  /**
   * Position on the replay clock. The clock counts fully drawn candles, so candle
   * `i` forms between `i - 1` and `i`, and an event on it fires somewhere in between.
   */
  at: number
  /** The exit that closes the trade */
  final: boolean
}

export interface FeaturedTrade {
  id: number
  symbol: string
  name: string
  sector: string | null
  /** ISO currency code of the listing, e.g. USD */
  currency: string
  tags: string[]
  entryDate: string
  entryPrice: number
  initialStop: number
  /** Distance from entry to the first stop, in % of the entry price */
  riskPercent: number
  rRatio: number
  profitLossPercent: number
  daysHeld: number
  candles: CandleData[]
  entryIndex: number
  /** Candle of the last exit */
  endIndex: number
  events: StoryEvent[]
  charts: StoryChart[]
  sma10: (number | null)[]
  ema21: (number | null)[]
}

export interface StoryStats {
  total: number
  winning: number
  losing: number
  battingAverage: number
  averageWin: number
  averageLoss: number
  winLossRatio: number
  profitFactor: number
  daysWinners: number
  daysLosers: number
  maxGain: number
  maxLoss: number
  /** Year of the first trade */
  since: number | null
  /** P/L % of every trade, sorted from the worst to the best */
  results: number[]
}

export interface StoryData {
  trade: FeaturedTrade | null
  stats: StoryStats | null
  wall: StoryChart[]
  chartsTotal: number | null
  /** False once every request has settled (successfully or not) */
  loading: boolean
}

/* ------------------------------------------------------------------ */
/* API shapes (only what is read here)                                  */
/* ------------------------------------------------------------------ */

interface ApiMedia {
  url?: string | null
  width?: number | null
  height?: number | null
  sizes?: Record<string, { url?: string | null; width?: number | null; height?: number | null } | undefined>
}

interface ApiTicker {
  symbol?: string
  providerSymbol?: string | null
  name?: string | null
  sector?: string | null
  currency?: string | null
  tags?: ({ name?: string } | number)[]
}

interface ApiChart {
  id: number
  timestamp?: string
  timeframe?: string
  image?: ApiMedia | number | null
  annotatedImage?: ApiMedia | number | null
  ticker?: ApiTicker | number | null
  notes?: Partial<StoryChart['notes']> | null
}

interface ApiTrade {
  id: number
  ticker?: ApiTicker | number | null
  type?: string
  status?: string
  didNotTrade?: boolean
  entryDate: string
  entryPrice: number
  shares: number
  initialStopLoss: number
  rRatio?: number | null
  profitLossPercent?: number | null
  daysHeld?: number | null
  relatedCharts?: (ApiChart | number)[]
  modifiedStops?: { price: number; date: string; notes?: string | null }[]
  exits?: { price: number; shares: number; date: string; reason?: string | null; notes?: string | null }[]
}

/* ------------------------------------------------------------------ */
/* Helpers                                                              */
/* ------------------------------------------------------------------ */

const ymd = (iso: string) => iso.slice(0, 10)

function pickImage(media: ApiMedia | number | null | undefined, sizes: string[]): StoryImage | null {
  if (!media || typeof media !== 'object') return null
  for (const key of sizes) {
    const size = media.sizes?.[key]
    const src = resolveChartImageUrl(size?.url)
    if (src && size?.width && size?.height) return { src, width: size.width, height: size.height }
  }
  const src = resolveChartImageUrl(media.url)
  if (src && media.width && media.height) return { src, width: media.width, height: media.height }
  return null
}

function toStoryChart(chart: ApiChart | number, fallbackSymbol = ''): StoryChart | null {
  if (!chart || typeof chart !== 'object') return null
  const annotated = Boolean(chart.annotatedImage && typeof chart.annotatedImage === 'object')
  const media = annotated ? chart.annotatedImage : chart.image
  const small = pickImage(media, ['small', 'medium', 'card'])
  const large = pickImage(media, ['xlarge', 'large', 'full'])
  if (!small && !large) return null
  const ticker = chart.ticker && typeof chart.ticker === 'object' ? chart.ticker : null
  return {
    id: chart.id,
    date: chart.timestamp ? ymd(chart.timestamp) : '',
    timeframe: chart.timeframe ?? '',
    symbol: ticker?.symbol ?? fallbackSymbol,
    notes: {
      setupEntry: chart.notes?.setupEntry?.trim() ?? '',
      trend: chart.notes?.trend?.trim() ?? '',
      fundamentals: chart.notes?.fundamentals?.trim() ?? '',
      other: chart.notes?.other?.trim() ?? '',
    },
    small,
    large,
    original: media && typeof media === 'object' ? resolveChartImageUrl(media.url) : null,
    annotated,
  }
}

function movingAverages(candles: CandleData[]) {
  const sma10: (number | null)[] = []
  const ema21: (number | null)[] = []
  let sum = 0
  let ema: number | null = null
  const k = 2 / (21 + 1)
  candles.forEach((candle, i) => {
    sum += candle.close
    if (i >= 10) sum -= candles[i - 10].close
    sma10.push(i >= 9 ? sum / 10 : null)

    if (i === 20) {
      ema = candles.slice(0, 21).reduce((total, c) => total + c.close, 0) / 21
    } else if (ema !== null) {
      ema = candle.close * k + ema * (1 - k)
    }
    ema21.push(ema)
  })
  return { sma10, ema21 }
}

/** Closed trades worth telling, best first. Recent ones go in front of older ones. */
function pickCandidates(trades: ApiTrade[]): number[] {
  const recentFrom = Date.now() - FEATURED_RECENT_DAYS * 24 * 60 * 60 * 1000
  const usable = trades.filter(
    (trade) =>
      !trade.didNotTrade &&
      trade.type === 'long' &&
      trade.status === 'closed' &&
      (trade.relatedCharts?.length ?? 0) >= 3 &&
      (trade.exits?.length ?? 0) >= 2 &&
      (trade.daysHeld ?? 0) >= 8 &&
      (trade.daysHeld ?? 0) <= 60 &&
      (trade.rRatio ?? 0) >= 2,
  )
  const byResult = (a: ApiTrade, b: ApiTrade) => (b.rRatio ?? 0) - (a.rRatio ?? 0)
  const recent = usable.filter((trade) => new Date(trade.entryDate).getTime() >= recentFrom).sort(byResult)
  const older = usable.filter((trade) => new Date(trade.entryDate).getTime() < recentFrom).sort(byResult)
  return [...recent, ...older].slice(0, 3).map((trade) => trade.id)
}

async function loadCandles(symbol: string, startDate: string, endDate: string): Promise<CandleData[] | null> {
  const params = new URLSearchParams({
    symbol,
    startDate,
    endDate,
    buffer: String(HISTORY_BUFFER_DAYS),
  })
  const response = await fetch(`/api/stock-data?${params}`)
  if (!response.ok) return null
  const json = (await response.json()) as { data?: CandleData[]; splits?: unknown[]; error?: string }
  // A split inside the window would put the logged prices on a different scale than
  // the candles. The Gym replay re-adjusts for that; here another trade is used.
  if (json.error || !json.data?.length || (json.splits?.length ?? 0) > 0) return null
  return json.data
}

async function loadTrade(id: number): Promise<FeaturedTrade | null> {
  const { data: trade } = await apiClient.get<ApiTrade>(`/trades/${id}`, { params: { depth: 2 } })
  const ticker = trade.ticker && typeof trade.ticker === 'object' ? trade.ticker : null
  const exits = [...(trade.exits ?? [])].sort((a, b) => a.date.localeCompare(b.date))
  if (!ticker?.symbol || !exits.length || !trade.shares) return null

  const candles = await loadCandles(
    ticker.providerSymbol || ticker.symbol,
    ymd(trade.entryDate),
    ymd(exits[exits.length - 1].date),
  )
  if (!candles) return null

  const indexOf = (date: string) => {
    const index = candles.findIndex((candle) => candle.time >= date)
    return index === -1 ? candles.length - 1 : index
  }
  const entryIndex = indexOf(ymd(trade.entryDate))
  // Needs a base in front of the entry to make sense as a picture
  if (entryIndex < 30) return null

  // Everything that happened, in order
  type Raw = Omit<StoryEvent, 'at' | 'held' | 'final' | 'index'> & { when: string }
  const raw: Raw[] = [
    { kind: 'entry', when: trade.entryDate, date: ymd(trade.entryDate), price: trade.entryPrice, note: null, reason: null, sold: 0 },
    ...(trade.modifiedStops ?? []).map(
      (stop): Raw => ({
        kind: 'stop',
        when: stop.date,
        date: ymd(stop.date),
        price: stop.price,
        note: stop.notes?.trim() || null,
        reason: null,
        sold: 0,
      }),
    ),
    ...exits.map(
      (exit): Raw => ({
        kind: 'exit',
        when: exit.date,
        date: ymd(exit.date),
        price: exit.price,
        note: exit.notes?.trim() || null,
        reason: exit.reason ?? null,
        sold: exit.shares / trade.shares,
      }),
    ),
  ]
  // The entry always comes first, whatever the clocks say
  raw.sort((a, b) => (a.kind === 'entry' ? -1 : b.kind === 'entry' ? 1 : a.when.localeCompare(b.when)))

  const indexed = raw.map((event) => ({ ...event, index: Math.max(entryIndex, indexOf(event.date)) }))
  const perCandle = new Map<number, number>()
  indexed.forEach((event) => perCandle.set(event.index, (perCandle.get(event.index) ?? 0) + 1))
  const seen = new Map<number, number>()
  let held = 1
  const lastExit = indexed.map((event) => event.kind).lastIndexOf('exit')
  const events: StoryEvent[] = indexed.map((event, i) => {
    const order = seen.get(event.index) ?? 0
    seen.set(event.index, order + 1)
    held = Math.max(0, held - event.sold)
    return {
      kind: event.kind,
      date: event.date,
      price: event.price,
      note: event.note,
      reason: event.reason,
      sold: event.sold,
      index: event.index,
      held,
      at: event.index - 1 + (order + 1) / ((perCandle.get(event.index) ?? 1) + 1),
      final: i === lastExit,
    }
  })

  const charts = (trade.relatedCharts ?? [])
    .map((chart) => toStoryChart(chart, ticker.symbol))
    .filter((chart): chart is StoryChart => chart !== null)
    .sort((a, b) => a.date.localeCompare(b.date))

  return {
    id: trade.id,
    symbol: ticker.symbol,
    name: ticker.name ?? '',
    sector: ticker.sector ?? null,
    currency: ticker.currency || 'USD',
    tags: (ticker.tags ?? [])
      .map((tag) => (typeof tag === 'object' ? tag.name : undefined))
      .filter((name): name is string => Boolean(name)),
    entryDate: ymd(trade.entryDate),
    entryPrice: trade.entryPrice,
    initialStop: trade.initialStopLoss,
    riskPercent: (Math.abs(trade.entryPrice - trade.initialStopLoss) / trade.entryPrice) * 100,
    rRatio: trade.rRatio ?? 0,
    profitLossPercent: trade.profitLossPercent ?? 0,
    daysHeld: trade.daysHeld ?? 0,
    candles,
    entryIndex,
    endIndex: Math.max(...events.map((event) => event.index)),
    events,
    charts,
    ...movingAverages(candles),
  }
}

async function loadFeaturedTrade(): Promise<FeaturedTrade | null> {
  let candidates: number[]
  if (FEATURED_TRADE_ID !== null) {
    candidates = [FEATURED_TRADE_ID]
  } else {
    const { data } = await apiClient.get<{ docs: ApiTrade[] }>('/trades', {
      params: { 'where[status][equals]': 'closed', sort: '-entryDate', limit: 100, depth: 0 },
    })
    candidates = pickCandidates(data.docs ?? [])
  }
  for (const id of candidates) {
    try {
      const trade = await loadTrade(id)
      if (trade) return trade
    } catch {
      // try the next one
    }
  }
  return null
}

async function loadStats(): Promise<StoryStats | null> {
  const data = await cachedFetch<{ stats: TradeStats; trades: StatsTrade[] }>(
    '/trades/stats',
    new URLSearchParams({ depth: '0' }),
  )
  const { stats, trades } = data
  if (!stats?.totalTrades) return null
  const results = (trades ?? [])
    .map((trade) => trade.profitLossPercent)
    .filter((value): value is number => typeof value === 'number' && Number.isFinite(value))
    .sort((a, b) => a - b)
  const first = (trades ?? [])
    .map((trade) => trade.entryDate)
    .filter((date): date is string => Boolean(date))
    .sort()[0]
  return {
    total: stats.totalTrades,
    winning: stats.winningTrades,
    losing: stats.losingTrades,
    battingAverage: stats.battingAverage,
    averageWin: stats.averageWinPercent,
    averageLoss: stats.averageLossPercent,
    winLossRatio: stats.winLossRatio,
    profitFactor: stats.profitFactor,
    daysWinners: stats.averageDaysHeldWinners,
    daysLosers: stats.averageDaysHeldLosers,
    maxGain: stats.maxGainPercent,
    maxLoss: stats.maxLossPercent,
    since: first ? new Date(first).getFullYear() : null,
    results,
  }
}

async function loadWall(): Promise<{ wall: StoryChart[]; total: number | null }> {
  const { data } = await apiClient.get<{ docs: ApiChart[]; totalDocs?: number }>('/charts', {
    params: { sort: '-timestamp', limit: WALL_CHART_COUNT, depth: 1 },
  })
  const wall = (data.docs ?? [])
    .map((chart) => toStoryChart(chart))
    .filter((chart): chart is StoryChart => chart !== null && chart.small !== null)
  return { wall, total: data.totalDocs ?? null }
}

/* ------------------------------------------------------------------ */
/* The hook                                                             */
/* ------------------------------------------------------------------ */

/**
 * Everything the home story shows, loaded once. Each part arrives on its own and a
 * failed part simply stays empty — every scene has a way to live without its data.
 */
export function useStoryData(): StoryData {
  const [trade, setTrade] = useState<FeaturedTrade | null>(null)
  const [stats, setStats] = useState<StoryStats | null>(null)
  const [wall, setWall] = useState<{ wall: StoryChart[]; total: number | null }>({ wall: [], total: null })
  const [pending, setPending] = useState(3)

  useEffect(() => {
    let active = true
    const settle = () => active && setPending((count) => count - 1)

    loadFeaturedTrade()
      .then((value) => active && setTrade(value))
      .catch(() => undefined)
      .finally(settle)
    loadStats()
      .then((value) => active && setStats(value))
      .catch(() => undefined)
      .finally(settle)
    loadWall()
      .then((value) => active && setWall(value))
      .catch(() => undefined)
      .finally(settle)

    return () => {
      active = false
    }
  }, [])

  return { trade, stats, wall: wall.wall, chartsTotal: wall.total, loading: pending > 0 }
}
