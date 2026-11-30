import { useEffect, useMemo, useRef, useState } from 'react'
import { DataMethod } from './components/DataMethod'
import { Forecast, ForecastSummary } from './components/Forecast'
import { Gates, type MapTab } from './components/Gates'
import { ShowImpact } from './components/ShowImpact'
import { ShowSchedule } from './components/ShowSchedule'
import { OlparkLogo } from './components/ui'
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

export default function App() {
  const { lang, setLang } = useLang()
  const t = T[lang]
  const [site, setSite] = useState<SiteData | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [dayOffset, setDayOffset] = useState(0)
  // null이면 자동: 그날 공연 일정이 있으면 켠다
  const [withShow, setWithShow] = useState<boolean | null>(null)
  const [hour, setHour] = useState<number | null>(null)
  const [live, setLive] = useState<Live | null>(null)
  const [useLiveCal, setUseLiveCal] = useState(true)
  const [venueId, setVenueId] = useState<VenueId>('all')
  const [mapTab, setMapTab] = useState<MapTab>('gates')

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

  const nav = [
    { href: '#answer', label: '예보·지도', short: '예보' },
    { href: '#schedule', label: '공연', short: '공연' },
    { href: '#method', label: '검증·데이터', short: '검증' },
  ]

  return (
    <div className="min-h-screen bg-paper text-ink">
      {/* 컴팩트 56px 상단 앱 바 */}
      <header className="sticky top-0 z-30 border-b border-line bg-white/95 backdrop-blur">
        <div className="mx-auto flex h-[56px] max-w-[1320px] items-center justify-between gap-2 px-3 sm:px-6 lg:px-8">
          <div className="flex min-w-0 items-center gap-2 sm:gap-4 lg:gap-6">
            <a
              href="#answer"
              className="inline-flex min-w-0 shrink-0 items-center gap-1.5 whitespace-nowrap text-[14px] font-bold tracking-[-0.02em] text-ink sm:gap-2 sm:text-[16px]"
            >
              <OlparkLogo day={now.getDate()} />
              <span className="sm:hidden">{t.brandShort}</span>
              <span className="hidden sm:inline">{t.brand}</span>
            </a>

            <nav aria-label="Section navigation" className="flex gap-0.5 whitespace-nowrap text-[12px] font-medium text-ink-2 sm:gap-2 sm:text-[14px]">
              {nav.map((n) => (
                <a key={n.href} href={n.href} className="rounded-[8px] px-1.5 py-1 transition-colors hover:bg-sunk hover:text-ink sm:px-2.5">
                  <span className="sm:hidden">{n.short}</span>
                  <span className="hidden sm:inline">{n.label}</span>
                </a>
              ))}
            </nav>
          </div>

          <div className="flex shrink-0 items-center gap-1.5 sm:gap-2">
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
          <>
            {/* Row 1: 풀폭 컴팩트 오늘의 답 + 실시간 요약 카드 */}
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

            {/* Row 2: 핵심 2열 대시보드 (좌 58% 예보 그래프 · 우 42% 지도 & 1탭 길안내) */}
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
                mapTab={mapTab}
                onMapTab={setMapTab}
                userLoc={userLoc}
                watching={watching}
                locError={locError}
                onToggleLocation={toggleLocation}
              />
            </div>

            {/* Row 3: 2열 공연 달력 + 공연 영향 */}
            <div className="mt-4 grid items-start gap-4 lg:grid-cols-[1.38fr_1fr]">
              {live?.events ? (
                <ShowSchedule
                  events={live.events}
                  holidays={live.holidays ?? null}
                  now={now}
                  onPick={(n) => {
                    setDayOffset(n)
                    setHour(null)
                    setWithShow(null)
                    document.getElementById('forecast-card')?.scrollIntoView({ behavior: 'smooth', block: 'start' })
                  }}
                />
              ) : (
                <div />
              )}

              <ShowImpact site={site} />
            </div>

            {/* Row 4: 접기/펼치기 데이터·검증 배너 */}
            <div className="mt-4">
              <DataMethod site={site} />
            </div>
          </>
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
