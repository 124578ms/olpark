import { motion } from 'motion/react'
import { useEffect, useMemo, useRef, useState } from 'react'
import { DataMethod } from './components/DataMethod'
import { Forecast, ForecastSummary } from './components/Forecast'
import { Gates } from './components/Gates'
import { ShowImpact } from './components/ShowImpact'
import { ShowSchedule } from './components/ShowSchedule'
import { GuideMenuScreen } from './components/GuideMenuScreen'
import { StartScreen } from './components/StartScreen'
import { OlparkLogo } from './components/ui'
import type { FacilityFilter } from './lib/facilities'
import type { UserLocation } from './lib/geo'
import { LANG_OPTIONS, T, useLang, type Lang } from './lib/i18n'
import {
  applyLiveCalibration,
  computeLiveCalibration,
  dayShowPlan,
  dayWeather,
  eventsOn,
  holidayOn,
  loadLive,
  popsOn,
  rainHoursOn,
  typicalShowPlan,
  type Live,
} from './lib/live'
import {
  RANGE_DAYS,
  addDays,
  forecast,
  gateLoads,
  holidayEffectOf,
  loadSite,
  nowKST,
  peakWindow,
  recommendGateForVenue,
  type SiteData,
  type VenueId,
} from './lib/model'

type AppView = 'home' | 'menu' | 'forecast' | 'shows' | 'care' | 'method'
type ActiveView = Exclude<AppView, 'home' | 'menu'>

export type TextScale = 0 | 1 | 2 | 3
export const TEXT_SCALE_LABELS = ['기본', '크게', '더 크게', '아주 크게'] as const

const TEXT_SCALE_KEY = 'olpark-text-scale'
const LEGACY_LARGE_KEY = 'olpark-large-text'

function loadInitialTextScale(): TextScale {
  if (typeof window === 'undefined') return 0
  try {
    const saved = window.localStorage.getItem(TEXT_SCALE_KEY)
    if (saved === '0' || saved === '1' || saved === '2' || saved === '3') return Number(saved) as TextScale
    if (window.localStorage.getItem(LEGACY_LARGE_KEY) === '1') return 1
  } catch {
    // ignore storage errors
  }
  return 0
}

export default function App() {
  const { lang, setLang } = useLang()
  const t = T[lang]
  const [site, setSite] = useState<SiteData | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [view, setView] = useState<AppView>('home')
  const [textScale, setTextScale] = useState<TextScale>(loadInitialTextScale)
  const [dayOffset, setDayOffset] = useState(0)
  // null이면 자동: 그날 공연 일정이 있으면 켠다
  const [withShow, setWithShow] = useState<boolean | null>(null)
  const [hour, setHour] = useState<number | null>(null)
  const [live, setLive] = useState<Live | null>(null)
  const [useLiveCal, setUseLiveCal] = useState(true)
  const [venueId, setVenueId] = useState<VenueId>('all')
  const [careFilter, setCareFilter] = useState<FacilityFilter>('all')

  // 단계별 글자 크기 DOM & localStorage 동기화
  useEffect(() => {
    document.documentElement.dataset.textScale = String(textScale)
    try {
      window.localStorage.setItem(TEXT_SCALE_KEY, String(textScale))
    } catch {
      // ignore storage errors
    }
  }, [textScale])

  // 실시간 GPS 상태 (상단 바 · 지도 위젯 공통 공유)
  const [watching, setWatching] = useState(false)
  const [userLoc, setUserLoc] = useState<UserLocation | null>(null)
  const [locError, setLocError] = useState<string | null>(null)
  const watchIdRef = useRef<number | null>(null)

  const stopWatch = () => {
    if (watchIdRef.current !== null && typeof navigator !== 'undefined' && navigator.geolocation) {
      navigator.geolocation.clearWatch(watchIdRef.current)
      watchIdRef.current = null
    }
    setWatching(false)
  }

  const toggleLocation = () => {
    if (watching) {
      stopWatch()
      setUserLoc(null)
      setLocError(null)
      return
    }
    if (typeof navigator === 'undefined' || !navigator.geolocation) {
      setLocError(t.locUnsupported)
      return
    }
    setLocError(null)
    setWatching(true)
    watchIdRef.current = navigator.geolocation.watchPosition(
      (pos) => {
        setLocError(null)
        setUserLoc({
          lat: pos.coords.latitude,
          lng: pos.coords.longitude,
          accuracy: pos.coords.accuracy,
        })
      },
      (err) => {
        setLocError(err.code === 1 ? t.locErr1 : err.code === 2 ? t.locErr2 : err.code === 3 ? t.locErr3 : t.locErrOther)
        stopWatch()
      },
      { enableHighAccuracy: true, timeout: 10000, maximumAge: 5000 },
    )
  }

  useEffect(() => () => stopWatch(), [])

  useEffect(() => {
    loadSite().then(setSite, (e: Error) => setError(e.message))
    loadLive().then(setLive)
  }, [])

  const now = useMemo(() => nowKST(), [])
  const date = useMemo(() => addDays(now, dayOffset), [now, dayOffset])
  const dayEvents = useMemo(() => eventsOn(live, date), [live, date])
  const showOn = withShow ?? dayEvents.length > 0
  // 일정이 있으면 가장 큰 공연장의 실제 시작 시각 기준, 직접 켠 경우는 평소 공연 시각 가정
  const showPlan = useMemo(() => {
    if (!site || !showOn) return null
    return dayShowPlan(site, dayEvents, date) ?? { ...typicalShowPlan(site, date), event: null }
  }, [site, showOn, dayEvents, date])
  const rain = useMemo(() => rainHoursOn(live, date), [live, date])
  const rainHours = rain.hours
  const pops = useMemo(() => popsOn(live, date), [live, date])
  // 날짜 칩: 공연·공휴일·날씨 요약
  const days = useMemo(
    () =>
      Array.from({ length: RANGE_DAYS }, (_, i) => {
        const d = addDays(now, i)
        return { date: d, show: eventsOn(live, d).length > 0, holiday: holidayOn(live, d), weather: dayWeather(live, d) }
      }),
    [live, now],
  )
  const holiday = useMemo(() => holidayOn(live, date), [live, date])
  const holidayFx = site ? holidayEffectOf(site, holiday) : null
  const hf = holidayFx?.factor ?? 1
  const baseValues = useMemo(
    () => (site ? forecast(site, date, showPlan, rainHours, hf) : []),
    [site, date, showPlan, rainHours, hf],
  )
  const liveCal = useMemo(
    () => (site && dayOffset === 0 ? computeLiveCalibration(site, live, now, baseValues) : null),
    [site, dayOffset, live, now, baseValues],
  )
  const values = useMemo(
    () => (dayOffset === 0 && useLiveCal && liveCal ? applyLiveCalibration(baseValues, liveCal) : baseValues),
    [dayOffset, useLiveCal, liveCal, baseValues],
  )

  // 선택 시간이 없으면 가장 붐비는 시각을 보여 준다
  const activeHour = hour ?? (values.length ? peakWindow(values)[0] : 12)
  const loads = useMemo(() => (site ? gateLoads(site, activeHour) : []), [site, activeHour])
  const bestGate = useMemo(() => (loads.length ? recommendGateForVenue(loads, venueId) : null), [loads, venueId])

  const enterView = (next: ActiveView, nextCare?: FacilityFilter) => {
    if (next === 'care' && nextCare !== undefined) setCareFilter(nextCare)
    setView(next)
    if (typeof window !== 'undefined') window.scrollTo({ top: 0, behavior: 'smooth' })
  }

  if (view === 'home') {
    return (
      <StartScreen
        textScale={textScale}
        onTextScale={setTextScale}
        onEnterMenu={() => {
          setView('menu')
          if (typeof window !== 'undefined') window.scrollTo({ top: 0, behavior: 'smooth' })
        }}
      />
    )
  }

  if (view === 'menu') {
    return (
      <GuideMenuScreen
        now={now}
        live={live}
        validationDays={site?.validation?.days ?? null}
        withinOnePct={site?.validation ? Math.round(site.validation.full.withinOneLevel * 100) : null}
        textScale={textScale}
        onTextScale={setTextScale}
        onBackHome={() => {
          setView('home')
          if (typeof window !== 'undefined') window.scrollTo({ top: 0, behavior: 'smooth' })
        }}
        onEnter={enterView}
      />
    )
  }

  const tabs: { id: ActiveView; label: string; short: string }[] = [
    { id: 'forecast', label: '예보·출입문', short: '예보' },
    { id: 'shows', label: '공연 일정', short: '공연' },
    { id: 'care', label: '화장실·응급', short: '편의' },
    { id: 'method', label: '데이터·검증', short: '검증' },
  ]

  return (
    <div className="min-h-screen bg-paper text-ink">
      {/* 컴팩트 56px 상단 앱 바: 안내 선택 복귀 로고 + 4개 집중 뷰 탭 + 가+ + 언어 + 내 위치 */}
      <header className="sticky top-0 z-30 border-b border-line bg-white/95 backdrop-blur">
        <div className="mx-auto flex h-[56px] max-w-[1320px] items-center justify-between gap-2 px-3 sm:px-6 lg:px-8">
          <div className="flex min-w-0 items-center gap-2 sm:gap-4 lg:gap-6">
            <button
              type="button"
              onClick={() => setView('menu')}
              aria-label="안내 선택 화면으로"
              title="안내 선택 화면으로"
              className="inline-flex min-w-0 shrink-0 items-center gap-2 rounded-[8px] px-1 py-0.5 text-[15px] font-bold tracking-[-0.02em] text-ink transition-colors hover:bg-sunk sm:text-[16px]"
            >
              <OlparkLogo day={now.getDate()} />
              <span className="hidden md:inline">{t.brand}</span>
            </button>

            <nav aria-label="기능 화면 전환" role="tablist" className="flex gap-0.5 whitespace-nowrap text-[12px] font-medium text-ink-2 sm:gap-1 sm:text-[13.5px]">
              {tabs.map((tab) => {
                const active = view === tab.id
                return (
                  <button
                    key={tab.id}
                    type="button"
                    role="tab"
                    aria-selected={active}
                    onClick={() => enterView(tab.id)}
                    className={`rounded-[8px] px-2 py-1 transition-colors sm:px-3 sm:py-1.5 ${
                      active ? 'bg-[#e8f5ee] font-bold text-[#1b6b4b]' : 'hover:bg-sunk hover:text-ink'
                    }`}
                  >
                    <span className="sm:hidden">{tab.short}</span>
                    <span className="hidden sm:inline">{tab.label}</span>
                  </button>
                )
              })}
            </nav>
          </div>

          <div className="flex shrink-0 items-center gap-1 sm:gap-2">
            {/* 데스크톱: 가- · 단계명 · 가+ 스테퍼 */}
            <div
              className="hidden items-center overflow-hidden rounded-[8px] border border-line-strong bg-[#f2f4f6] sm:inline-flex"
              role="group"
              aria-label="글자 크기 조절"
            >
              <button
                type="button"
                disabled={textScale === 0}
                onClick={() => setTextScale((s) => Math.max(0, s - 1) as TextScale)}
                aria-label="글자 작게"
                className="px-2 py-1 text-[11.5px] font-bold text-ink transition-colors hover:bg-[#e5e8eb] disabled:opacity-35"
              >
                가-
              </button>
              <button
                type="button"
                onClick={() => setTextScale(0)}
                title="기본 크기로 재설정"
                className={`px-2 py-1 text-[11.5px] font-semibold transition-colors ${
                  textScale > 0 ? 'bg-[#1b6b4b] text-white' : 'bg-white text-ink-2'
                }`}
              >
                {TEXT_SCALE_LABELS[textScale]}
              </button>
              <button
                type="button"
                disabled={textScale === 3}
                onClick={() => setTextScale((s) => Math.min(3, s + 1) as TextScale)}
                aria-label="글자 크게"
                className="px-2 py-1 text-[11.5px] font-bold text-ink transition-colors hover:bg-[#e5e8eb] disabled:opacity-35"
              >
                가+
              </button>
            </div>

            {/* 모바일: 1탭 단계 순환 버튼 */}
            <button
              type="button"
              onClick={() => setTextScale((s) => ((s + 1) % 4) as TextScale)}
              aria-label={`글자 크기 변경 (현재 ${TEXT_SCALE_LABELS[textScale]})`}
              className={`inline-flex items-center rounded-[8px] px-2 py-1 text-[11.5px] font-bold transition-colors sm:hidden ${
                textScale > 0 ? 'bg-[#1b6b4b] text-white' : 'bg-[#f2f4f6] text-ink-2 hover:bg-[#e5e8eb]'
              }`}
            >
              {textScale === 0 ? '가+' : `가${textScale}`}
            </button>

            <select
              aria-label="Language"
              value={lang}
              onChange={(e) => setLang(e.target.value as Lang)}
              className="rounded-[8px] border border-line-strong bg-white px-1 py-1 text-[11px] font-medium text-ink-2 hover:bg-sunk sm:px-2 sm:py-1.5 sm:text-[12px]"
            >
              {LANG_OPTIONS.map((o) => (
                <option key={o.id} value={o.id}>
                  {o.short}
                </option>
              ))}
            </select>

            <button
              type="button"
              onClick={toggleLocation}
              aria-pressed={watching}
              className={`inline-flex items-center gap-1 whitespace-nowrap rounded-[10px] px-2 py-1 text-[11.5px] font-semibold transition-colors sm:gap-1.5 sm:px-3.5 sm:py-1.5 sm:text-[13px] ${
                watching
                  ? 'bg-[#3182f6] text-white'
                  : 'bg-[#e8f5ee] text-[#1b6b4b] hover:bg-[#d7eee2]'
              }`}
            >
              <span
                className={`h-2 w-2 rounded-full ${watching ? 'animate-pulse bg-white' : 'bg-[#1b6b4b]'}`}
                aria-hidden
              />
              <span className="sm:hidden">{watching ? (userLoc ? '추적 중' : '찾는 중') : '내 위치'}</span>
              <span className="hidden sm:inline">{watching ? (userLoc ? t.locTracking : t.locFinding) : t.locWatch}</span>
            </button>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-[1320px] px-3.5 py-4 pb-16 sm:px-6 sm:py-6 lg:px-8">
        {error && <p className="pt-16 text-center text-ink-2">{error}</p>}
        {!site && !error && <p className="pt-16 text-center text-ink-3">{t.loading}</p>}
        {site && loads.length > 0 && bestGate && (
          <motion.div
            key={view}
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.22, ease: [0.22, 1, 0.36, 1] }}
          >
            {view === 'forecast' && (
              <>
                <ForecastSummary
                  date={date}
                  dayOffset={dayOffset}
                  values={values}
                  hour={activeHour}
                  now={now}
                  nowHour={now.getHours()}
                  gate={bestGate}
                  live={live}
                  events={dayEvents}
                />

                <div className="mt-4 grid items-start gap-4 lg:grid-cols-[1.38fr_1fr]">
                  <Forecast
                    site={site}
                    date={date}
                    dayOffset={dayOffset}
                    onDay={(n) => {
                      setDayOffset(n)
                      setHour(null)
                      setWithShow(null)
                    }}
                    withShow={showOn}
                    onShow={setWithShow}
                    events={dayEvents}
                    showPlan={showPlan}
                    rainHours={rainHours}
                    rainCoarse={rain.coarse}
                    pops={pops}
                    days={days}
                    holiday={holiday}
                    holidayFx={holidayFx}
                    values={values}
                    hour={activeHour}
                    onHour={setHour}
                    nowHour={now.getHours()}
                    live={live}
                    liveCal={liveCal}
                    useLiveCal={useLiveCal}
                    onLiveCal={setUseLiveCal}
                  />

                  <Gates
                    loads={loads}
                    hour={activeHour}
                    best={bestGate}
                    rows={site.source.rows}
                    venueId={venueId}
                    onVenue={setVenueId}
                    events={dayEvents}
                    mapTab="gates"
                    onMapTab={(tab) => {
                      if (tab !== 'gates') enterView('care', tab)
                    }}
                    userLoc={userLoc}
                    watching={watching}
                    locError={locError}
                    onToggleLocation={toggleLocation}
                    layout="compact"
                  />
                </div>
              </>
            )}

            {view === 'shows' && (
              <div className="grid items-start gap-4 lg:grid-cols-[1.38fr_1fr]">
                {live?.events ? (
                  <ShowSchedule
                    events={live.events}
                    holidays={live.holidays ?? null}
                    now={now}
                    onPick={(n) => {
                      setDayOffset(n)
                      setHour(null)
                      setWithShow(null)
                      enterView('forecast')
                    }}
                  />
                ) : (
                  <div />
                )}
                <ShowImpact site={site} />
              </div>
            )}

            {view === 'care' && (
              <Gates
                loads={loads}
                hour={activeHour}
                best={bestGate}
                rows={site.source.rows}
                venueId={venueId}
                onVenue={setVenueId}
                events={dayEvents}
                mapTab={careFilter}
                onMapTab={(tab) => {
                  if (tab === 'gates') enterView('forecast')
                  else setCareFilter(tab)
                }}
                userLoc={userLoc}
                watching={watching}
                locError={locError}
                onToggleLocation={toggleLocation}
                layout="wide"
              />
            )}

            {view === 'method' && <DataMethod site={site} defaultExpanded={true} />}
          </motion.div>
        )}
      </main>

      <footer className="mx-auto max-w-[1320px] px-4 pb-12 text-[12px] text-ink-3 sm:px-6 lg:px-8">
        <div className="flex flex-col gap-1 border-t border-line pt-6">
          <p className="font-semibold text-ink-2">{t.brand}</p>
          <p className="leading-relaxed">{t.footerSource}</p>
          <p>{t.footerComp}</p>
        </div>
      </footer>
    </div>
  )
}
