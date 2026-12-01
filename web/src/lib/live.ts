// 실시간·예보 데이터 (scripts/fetch_live.py가 30분마다 만든 live.json)
import { fixedShowPlan, levelOf, nowKST, showPlanFor, type Level, type Scale, type ShowPlan, type SiteData } from './model'

export type WeatherHour = { tmp: number | null; pop: number | null; sky: number; pty: number }
export type MidDay = { popAm: number | null; popPm: number | null; wfAm: string; wfPm: string; taMin: number | null; taMax: number | null }
export type ParkEvent = {
  title: string
  place: string
  begin: string
  end: string
  time: string
  url: string
  poster?: string | null
  price?: string
  runtime?: string
  age?: string
  /** 날짜별 시작 시각 'HH:MM' (시간 글에서 읽음) */
  starts?: Record<string, string[]>
}

export type Live = {
  updatedAt: string
  events?: ParkEvent[] | null
  holidays?: { date: string; name: string }[] | null
  parking: { sum: number; gates: string[] } | null
  weather: { base: string; hours: Record<string, WeatherHour> } | null
  /** 기상청 중기예보: 4–10일 뒤 오전·오후 */
  mid?: { tmFc: string; days: Record<string, MidDay> } | null
  people: {
    time: string
    level: string
    message: string
    min: number
    max: number
    forecast: { time: string; level: string; min: number; max: number }[]
  } | null
}

/** 없거나 실패해도 사이트는 기준표 예보만으로 동작해야 하므로 null을 돌려준다 */
export async function loadLive(): Promise<Live | null> {
  try {
    const res = await fetch(`${import.meta.env.BASE_URL}data/live.json`, { cache: 'no-store' })
    return res.ok ? await res.json() : null
  } catch {
    return null
  }
}

function pad(n: number) {
  return String(n).padStart(2, '0')
}

export function weatherAt(live: Live | null, d: Date, hour: number): WeatherHour | null {
  if (!live?.weather) return null
  const key = `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(hour)}`
  return live.weather.hours[key] ?? null
}

export function weatherText(w: WeatherHour) {
  const sky = w.pty === 1 || w.pty === 4 ? '비' : w.pty === 2 ? '비나 눈' : w.pty === 3 ? '눈' : w.sky >= 4 ? '흐림' : w.sky === 3 ? '구름 많음' : '맑음'
  const tmp = w.tmp === null ? '' : `${Math.round(w.tmp)}°`
  return [tmp, sky].filter(Boolean).join(' ')
}

/** '2026-11-25T15:30' 또는 '2026-11-25 15:00' → '오후 3:30' */
export function clockText(s: string) {
  const m = s.match(/(\d{2}):(\d{2})/)
  if (!m) return s
  const h = Number(m[1])
  const ap = h < 12 ? '오전' : '오후'
  const h12 = h % 12 === 0 ? 12 : h % 12
  return `${ap} ${h12}:${m[2]}`
}

export function isoDate(d: Date) {
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`
}

/** 그날 열리는 공연 (기간에 걸친 공연 포함) */
/** 그날이 공휴일이면 이름 (한국천문연구원 특일정보) */
export function holidayOn(live: Live | null, d: Date): string | null {
  const day = isoDate(d)
  return live?.holidays?.find((h) => h.date === day)?.name ?? null
}

export function eventsOn(live: Live | null, d: Date): ParkEvent[] {
  const day = isoDate(d)
  return (live?.events ?? []).filter((e) => {
    // 시작 시각을 날짜별로 읽은 장기공연은 실제 공연일이 아닌 휴관일(예: 월·화)에 제외한다
    if (e.starts && Object.keys(e.starts).length > 0) return day in e.starts
    return e.begin <= day && day <= e.end
  })
}

/** 공연장 이름으로 규모를 어림한다 (KSPO DOME 약 1만 5천 석, 핸드볼경기장·올림픽홀 3천–5천 석, 그 밖은 소규모) */
export function venueScale(place: string): Scale {
  if (/KSPO|체조/i.test(place)) return 'large'
  if (/핸드볼|라이브 아레나|올림픽홀/.test(place)) return 'mid'
  return 'small'
}

const ORDER: Scale[] = ['small', 'mid', 'large']

/** 그날 가장 큰 공연의 규모와, 2025년 같은 규모 공연의 주차 상승률 */
export function showImpact(site: SiteData, events: ParkEvent[]): { scale: Scale; uplift: number } | null {
  if (events.length === 0) return null
  const scale = events.map((e) => venueScale(e.place)).reduce((a, b) => (ORDER.indexOf(b) > ORDER.indexOf(a) ? b : a))
  const uplift = site.showEffect.byScale[scale]?.uplift ?? site.showEffect.meanUplift ?? 0
  return { scale, uplift }
}

/** 비·눈 예보(강수형태가 있는)가 있는 시각 */
const RAINY = /비|눈|소나기/

/** 그날의 단기예보 시간값. 낮(6–21시)을 절반 이상 덮을 때만 쓴다(끝자락 몇 시간만 있으면 중기예보로) */
function shortHours(live: Live | null, d: Date): [number, WeatherHour][] {
  if (!live?.weather) return []
  const day = isoDate(d)
  const hs: [number, WeatherHour][] = Object.entries(live.weather.hours)
    .filter(([k]) => k.startsWith(day))
    .map(([k, w]) => [Number(k.slice(11, 13)), w])
  const daytime = hs.filter(([h]) => h >= 6 && h <= 21).length
  const today = isoDate(nowKST()) === day // 오늘은 지난 시간이 빠져 있어도 단기예보를 씀
  return today || daytime >= 8 ? hs : []
}

function range(a: number, b: number) {
  return Array.from({ length: b - a }, (_, i) => a + i)
}

/** 비·눈 예보 시각. 단기예보가 있으면 시간 단위, 없으면 중기예보 오전(6–11시)·오후(12–23시) 단위(coarse) */
export function rainHoursOn(live: Live | null, d: Date): { hours: number[]; coarse: boolean } {
  const short = shortHours(live, d)
  if (short.length) return { hours: short.filter(([, w]) => w.pty > 0).map(([h]) => h), coarse: false }
  const m = live?.mid?.days[isoDate(d)]
  if (!m) return { hours: [], coarse: false }
  return { hours: [...(RAINY.test(m.wfAm) ? range(6, 12) : []), ...(RAINY.test(m.wfPm) ? range(12, 24) : [])], coarse: true }
}

/** 시각별 강수확률(0–23시). 단기예보 시간값, 없으면 중기예보 오전·오후값 */
export function popsOn(live: Live | null, d: Date): (number | null)[] {
  const out: (number | null)[] = Array(24).fill(null)
  const short = shortHours(live, d)
  if (short.length) {
    for (const [h, w] of short) out[h] = w.pop
    return out
  }
  const m = live?.mid?.days[isoDate(d)]
  if (m) for (let h = 0; h < 24; h++) out[h] = h < 12 ? m.popAm : m.popPm
  return out
}

export type DayWeather = { pop: number | null; rain: boolean; tmin: number | null; tmax: number | null; sky: string }

/** 날짜 칩에 보여 줄 하루 날씨 요약 (낮 6–21시 기준) */
export function dayWeather(live: Live | null, d: Date): DayWeather | null {
  const short = shortHours(live, d).filter(([h]) => h >= 6 && h <= 21)
  if (short.length) {
    const ws = short.map(([, w]) => w)
    const tmps = ws.map((w) => w.tmp).filter((t): t is number => t !== null)
    const pops = ws.map((w) => w.pop).filter((t): t is number => t !== null)
    const rain = ws.some((w) => w.pty > 0)
    const cloudy = ws.filter((w) => w.sky >= 4).length > ws.length / 2
    return {
      pop: pops.length ? Math.max(...pops) : null,
      rain,
      tmin: tmps.length ? Math.round(Math.min(...tmps)) : null,
      tmax: tmps.length ? Math.round(Math.max(...tmps)) : null,
      sky: rain ? '비·눈' : cloudy ? '흐림' : '맑음',
    }
  }
  const m = live?.mid?.days[isoDate(d)]
  if (!m) return null
  const pops = [m.popAm, m.popPm].filter((t): t is number => t !== null)
  const rain = RAINY.test(m.wfAm) || RAINY.test(m.wfPm)
  return { pop: pops.length ? Math.max(...pops) : null, rain, tmin: m.taMin, tmax: m.taMax, sky: rain ? '비·눈' : /흐림/.test(m.wfPm) ? '흐림' : '맑음' }
}

/** 그날 공연으로 예보에 쓸 공연 계획: 가장 큰 공연장의 실제 시작 시각 → 2025년 시작 시각 기준 프로필 */
export function dayShowPlan(site: SiteData, events: ParkEvent[], d: Date): (ShowPlan & { event: ParkEvent | null }) | null {
  if (events.length === 0) return null
  const day = isoDate(d)
  const rank = (e: ParkEvent) => ORDER.indexOf(venueScale(e.place))
  const timed = events
    .map((e) => ({ e, ts: (e.starts?.[day] ?? []).map((t) => Number(t.slice(0, 2))).filter((h) => h >= 15) }))
    .filter((x) => x.ts.length > 0)
    .sort((a, b) => rank(b.e) - rank(a.e) || Math.min(...a.ts) - Math.min(...b.ts))
  if (timed.length) {
    const { e, ts } = timed[0]
    const plan = showPlanFor(site, d, venueScale(e.place), Math.min(...ts), 'schedule')
    if (plan) return { ...plan, event: e }
  }
  const anyTimed = events
    .map((e) => ({ e, ts: (e.starts?.[day] ?? []).map((t) => Number(t.slice(0, 2))) }))
    .filter((x) => x.ts.length > 0)
    .sort((a, b) => rank(b.e) - rank(a.e) || Math.min(...a.ts) - Math.min(...b.ts))
  if (anyTimed.length) {
    const { e, ts } = anyTimed[0]
    const s = Math.min(...ts)
    const weekend = d.getDay() === 0 || d.getDay() === 6
    return {
      factors: Array(24).fill(1),
      range: [s, Math.min(23, s + 2)],
      start: s,
      scale: venueScale(e.place),
      weekend,
      days: 0,
      source: 'daytime',
      event: e,
    }
  }
  const top = [...events].sort((a, b) => rank(b) - rank(a))[0]
  return { ...fixedShowPlan(site, venueScale(top.place)), event: top }
}

/** 일정 없이 '저녁 공연이 있는 날로 보기'를 켰을 때: 1만 명 이상 공연이 평소 시각(평일 19시, 주말 17시)에 시작한다고 가정 */
export function typicalShowPlan(site: SiteData, d: Date): ShowPlan {
  const weekend = d.getDay() === 0 || d.getDay() === 6
  return showPlanFor(site, d, 'large', weekend ? 17 : 19, 'typical') ?? fixedShowPlan(site, null)
}

export type LiveCalibration = {
  refHour: number
  updatedAt: string
  actual: number
  expected: number
  ratio: number
  clamped: number
  factors: number[]
}

function parseKstTimestamp(s: string): number {
  const m = s.match(/^(\d{4})-(\d{2})-(\d{2})[T ](\d{2}):(\d{2})/)
  if (!m) return NaN
  return Date.UTC(Number(m[1]), Number(m[2]) - 1, Number(m[3]), Number(m[4]), Number(m[5]))
}

export function isLiveStale(live: Live | null, now: Date): boolean {
  if (!live?.updatedAt) return true
  const updMs = parseKstTimestamp(live.updatedAt)
  const nowMs = Date.UTC(now.getFullYear(), now.getMonth(), now.getDate(), now.getHours(), now.getMinutes())
  return Number.isNaN(updMs) || nowMs - updMs > 120 * 60000 || live.updatedAt.slice(0, 10) !== isoDate(now)
}

/** 관측 출입문의 2025년 시간대별 비중으로 전체 주차 대수를 환산해 기존 혼잡 등급을 적용한다. */
export function liveParkingLevel(site: SiteData | null, live: Live | null): Level | null {
  if (!site || !live?.parking || !Number.isFinite(live.parking.sum) || live.parking.sum < 0) return null
  const hour = Number(live.updatedAt.slice(11, 13))
  if (!Number.isInteger(hour) || hour < 0 || hour > 23 || live.parking.gates.length === 0) return null
  let share = 0
  for (const gate of new Set(live.parking.gates)) {
    const index = site.gates.indexOf(gate)
    const value = index < 0 ? undefined : site.gateShare[hour]?.[index]
    if (value === undefined || !Number.isFinite(value) || value < 0) return null
    share += value
  }
  if (share <= 0 || share > 1.001) return null
  return levelOf(site, live.parking.sum / share)
}

/** 오늘 실시간 주차(동2·남2·북2문)와 기준 예상의 차이를 향후 3시간 예보에 감쇠 반영 */
export function computeLiveCalibration(site: SiteData, live: Live | null, now: Date, baseValues: number[]): LiveCalibration | null {
  if (!live?.parking || isLiveStale(live, now)) return null
  const refHour = Number(live.updatedAt.slice(11, 13))
  if (Number.isNaN(refHour) || refHour < 0 || refHour > 23) return null
  const threeShare = live.parking.gates.reduce((sum, g) => {
    const idx = site.gates.indexOf(g)
    return sum + (idx >= 0 ? site.gateShare[refHour]?.[idx] ?? 0 : 0)
  }, 0)
  const expected = Math.round((baseValues[refHour] ?? 0) * threeShare)
  if (expected < 200) return null
  const ratio = live.parking.sum / expected
  const clamped = Math.min(1.35, Math.max(0.75, ratio))
  const factors = Array(24).fill(1)
  const weights = [1.0, 0.7, 0.45, 0.25]
  weights.forEach((w, delta) => {
    const h = refHour + delta
    if (h < 24) factors[h] = 1 + (clamped - 1) * w
  })
  return { refHour, updatedAt: live.updatedAt, actual: live.parking.sum, expected, ratio, clamped, factors }
}

export function applyLiveCalibration(baseValues: number[], cal: LiveCalibration | null): number[] {
  if (!cal) return baseValues
  return baseValues.map((v, h) => Math.round(v * (cal.factors[h] ?? 1)))
}

export function peopleForecastAt(live: Live | null, d: Date, hour: number) {
  const key = `${isoDate(d)} ${pad(hour)}:00`
  return live?.people?.forecast?.find((f) => f.time === key) ?? null
}
