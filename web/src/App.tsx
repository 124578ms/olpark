import { useEffect, useMemo, useState } from 'react'
import { DataMethod } from './components/DataMethod'
import { Forecast } from './components/Forecast'
import { Gates } from './components/Gates'
import { ShowImpact } from './components/ShowImpact'
import { ShowSchedule } from './components/ShowSchedule'
import { NotionCalendarLogo } from './components/ui'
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
  const [gatesMode, setGatesMode] = useState<'gates' | 'care'>('gates')

  const openCareGuide = () => {
    setGatesMode('care')
    document.getElementById('gates')?.scrollIntoView({ behavior: 'smooth', block: 'start' })
  }

  const nav = useMemo(
    () => [
      { href: '#answer', label: t.navForecast },
      { href: '#schedule', label: t.navSchedule, short: t.navScheduleShort },
      { href: '#gates', label: t.navGates, short: t.navGatesShort },
      { href: '#shows', label: t.navShows, short: t.navShowsShort },
      { href: '#method', label: t.navMethod },
    ],
    [t],
  )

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

  return (
    <div className="min-h-screen bg-paper text-ink">
      {/* Notion Calendar 스타일 상단 네비게이션 */}
      <header className="sticky top-0 z-30 border-b border-line bg-white/95 backdrop-blur">
        <div className="mx-auto flex h-[58px] max-w-[1380px] items-center justify-between gap-2 px-3 sm:px-6 lg:px-8">
          <div className="flex min-w-0 items-center gap-4 lg:gap-6">
            <a
              href="#answer"
              className="inline-flex min-w-0 shrink-0 items-center gap-1.5 whitespace-nowrap text-[14px] font-bold tracking-[-0.02em] text-ink sm:gap-2 sm:text-[16px]"
            >
              <NotionCalendarLogo day={now.getDate()} size="sm" />
              <span className="sm:hidden">{t.brandShort}</span>
              <span className="hidden sm:inline">{t.brand}</span>
            </a>

            <nav aria-label="Section navigation" className="hidden gap-1 whitespace-nowrap text-[14px] font-medium text-ink sm:flex">
              {nav.map((n) => (
                <a key={n.href} href={n.href} className="rounded-[6px] px-2.5 py-1.5 transition-colors hover:bg-sunk">
                  {n.label}
                </a>
              ))}
            </nav>
          </div>

          <div className="flex items-center gap-1.5 sm:gap-2.5">
            <nav aria-label="Mobile section navigation" className="flex gap-1.5 whitespace-nowrap text-[12px] font-medium text-ink-2 sm:hidden">
              {nav.map((n) => (
                <a key={n.href} href={n.href} className="rounded px-1 py-0.5 hover:bg-sunk hover:text-ink">
                  {'short' in n && n.short ? n.short : n.label}
                </a>
              ))}
            </nav>

            <select
              aria-label="Language"
              value={lang}
              onChange={(e) => setLang(e.target.value as Lang)}
              className="rounded-[8px] border border-black/12 bg-white px-1.5 py-1 text-[11px] font-medium text-ink hover:bg-sunk sm:px-2 sm:py-1.5 sm:text-[12px]"
            >
              {LANG_OPTIONS.map((o) => (
                <option key={o.id} value={o.id}>
                  {o.short}
                </option>
              ))}
            </select>

            <button
              type="button"
              onClick={openCareGuide}
              className="hidden items-center gap-1.5 rounded-[8px] bg-[#191918] px-3.5 py-1.5 text-[13px] font-medium text-white transition-colors hover:bg-[#31302e] md:inline-flex"
            >
              편의·응급 길안내
            </button>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-[1320px] px-4 pb-28 sm:px-6 lg:px-8">
        {error && <p className="pt-16 text-center text-ink-2">{error}</p>}
        {!site && !error && <p className="pt-16 text-center text-ink-3">{t.loading}</p>}
        {site && loads.length > 0 && bestGate && (
          <>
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
              now={now}
              nowHour={now.getHours()}
              gate={bestGate}
              live={live}
              liveCal={liveCal}
              useLiveCal={useLiveCal}
              onLiveCal={setUseLiveCal}
              onOpenCare={openCareGuide}
            />
            {live?.events && (
              <ShowSchedule
                events={live.events}
                holidays={live.holidays ?? null}
                now={now}
                onPick={(n) => {
                  setDayOffset(n)
                  setHour(null)
                  setWithShow(null)
                  document.getElementById('forecast-window')?.scrollIntoView({ behavior: 'smooth', block: 'center' })
                }}
              />
            )}
            <Gates
              loads={loads}
              hour={activeHour}
              best={bestGate}
              rows={site.source.rows}
              venueId={venueId}
              onVenue={setVenueId}
              events={dayEvents}
              mode={gatesMode}
              onMode={setGatesMode}
            />
            <ShowImpact site={site} />
            <DataMethod site={site} />
          </>
        )}
      </main>

      <footer className="border-t border-line bg-white">
        <div className="mx-auto flex max-w-[1320px] flex-col gap-3 px-4 py-10 text-[13px] text-ink-3 sm:px-6 lg:px-8">
          <div className="flex items-center gap-2 text-[14px] font-bold text-ink">
            <NotionCalendarLogo day={now.getDate()} size="sm" />
            <span>{t.brand}</span>
          </div>
          <p className="leading-relaxed">{t.footerSource}</p>
          <p>{t.footerComp}</p>
        </div>
      </footer>
    </div>
  )
}
