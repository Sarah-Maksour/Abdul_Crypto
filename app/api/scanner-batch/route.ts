import { NextResponse } from 'next/server'
import { getMarketSnapshot, isFuturesSymbol } from '@/lib/market'

const recentBatchScans = new Map<string, number>()

type BatchSignal = {
  symbol: string
  name: string
  direction: 'up' | 'down' | 'watch'
  confidence: number
  entry: number | null
  target: number | null
  stop: number | null
  patterns: string[]
  volumeRatio: number
  candleTime: number
  confirmed: boolean
  available: boolean
  biasScore: number
  consensusScore: number
  trend: 'bullish' | 'bearish' | 'sideways'
  biasSign: number
}

export async function GET(request: Request) {
  const address = request.headers.get('x-real-ip') ?? request.headers.get('x-forwarded-for')?.split(',')[0]?.trim() ?? 'unknown'
  const now = Date.now()
  if (process.env.NODE_ENV !== 'development' && now - (recentBatchScans.get(address) ?? 0) < 2000) {
    return NextResponse.json({ error: 'جارٍ فحص دفعة العقود؛ انتظر لحظات.' }, { status: 429, headers: { 'Retry-After': '2' } })
  }
  recentBatchScans.set(address, now)
  if (recentBatchScans.size > 500) {
    for (const [key, timestamp] of recentBatchScans) {
      if (now - timestamp > 60000) recentBatchScans.delete(key)
    }
  }

  const params = new URL(request.url).searchParams
  const symbols = [...new Set((params.get('symbols') ?? '').split(',').map((symbol) => symbol.trim().toUpperCase()).filter(Boolean))].slice(0, 25)
  if (!symbols.length || symbols.some((symbol) => !isFuturesSymbol(symbol))) {
    return NextResponse.json({ error: 'رموز عقود غير صالحة لدفعة الفحص.' }, { status: 400 })
  }

  const results = await Promise.allSettled(symbols.map(async (symbol): Promise<BatchSignal> => {
    const market = await getMarketSnapshot(symbol, '1m')
    const { indicators } = market
    const last = market.price
    const biasScore = Math.min(5, Math.abs(indicators.bias))
    const directionSign = Math.sign(indicators.bias)
    const biasSign = directionSign
    const upward = directionSign >= 0
    const belowVwap = last < indicators.vwap
    const belowEma = last < indicators.ema21 && indicators.ema21 < indicators.ema50
    const weakRsi = indicators.rsi < 40
    const aboveVwap = last > indicators.vwap
    const aboveEma = last > indicators.ema21 && indicators.ema21 > indicators.ema50
    const strongRsi = indicators.rsi > 60
    const bearishVotes = [belowVwap, belowEma, weakRsi].filter(Boolean).length
    const bullishVotes = [aboveVwap, aboveEma, strongRsi].filter(Boolean).length
    const trend = bearishVotes >= 2 && indicators.adx >= 20
      ? 'bearish' as const
      : bullishVotes >= 2 && indicators.adx >= 20
        ? 'bullish' as const
        : 'sideways' as const
    const consensusScore = [
      upward ? (aboveVwap ? 1 : 0) : (belowVwap ? 1 : 0),
      upward ? (indicators.rsi > 60 ? 1 : 0) : (weakRsi ? 1 : 0),
      upward ? (aboveEma ? 1 : 0) : (belowEma ? 1 : 0),
      indicators.adx >= 25 ? 1 : 0,
      indicators.volumeRatio >= 1.2 ? 1 : 0,
    ].reduce((sum, item) => sum + item, 0)
    const candle = market.candles.at(-2) ?? market.candles.at(-1)!
    const confirmed = biasScore >= 3 && indicators.patternDirection !== 0 && indicators.volumeRatio >= 1.1
    const entry = market.price
    const risk = Math.max(indicators.atr * 1.15, entry * 0.0018)
    const confidence = Math.min(82, Math.round(43 + biasScore * 7 + (indicators.patternDirection ? 7 : 0) + (indicators.volumeRatio >= 1.4 ? 5 : 0)))

    return {
      symbol,
      name: market.name,
      direction: confirmed ? directionSign > 0 ? 'up' : 'down' : 'watch',
      confidence,
      entry: confirmed ? entry : null,
      target: confirmed ? Math.max(0, entry + directionSign * risk * 1.5) : null,
      stop: confirmed ? Math.max(0, entry - directionSign * risk) : null,
      patterns: indicators.patterns,
      volumeRatio: indicators.volumeRatio,
      candleTime: candle.time,
      confirmed,
      available: true,
      biasScore,
      consensusScore,
      trend,
      biasSign,
    }
  }))

  const signals = results.map((result, index): BatchSignal => result.status === 'fulfilled' ? result.value : {
    symbol: symbols[index],
    name: symbols[index].slice(0, -4),
    direction: 'watch',
    confidence: 0,
    entry: null,
    target: null,
    stop: null,
    patterns: ['تعذّر تحميل بيانات الشموع'],
    volumeRatio: 0,
    candleTime: 0,
    confirmed: false,
    available: false,
    biasScore: 0,
    consensusScore: 0,
    trend: 'sideways',
    biasSign: 0,
  })
  return NextResponse.json(signals, { headers: { 'Cache-Control': 'no-store' } })
}
