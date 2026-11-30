import { useEffect, useMemo, useState } from 'react'
import { DataMethod } from './components/DataMethod'
import { Forecast } from './components/Forecast'
import { Gates } from './components/Gates'
import { ShowImpact } from './components/ShowImpact'
import { ShowSchedule } from './components/ShowSchedule'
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
    <div className="min-h-screen">
      <header className="sticky top-0 z-10 border-b border-line bg-paper/90 backdrop-blur">
        <div className="mx-auto flex h-14 max-w-[1080px] items-center justify-between gap-2 px-4 sm:px-8">
          <a href="#answer" className="inline-flex min-w-0 shrink-0 items-center gap-2 whitespace-nowrap text-[15px] font-semibold tracking-[-0.01em] sm:text-[16px]">
            <img src={`${import.meta.env.BASE_URL}favicon.svg`} alt="" width={22} height={22} />
            <span className="sm:hidden">{t.brandShort}</span>
            <span className="hidden sm:inline">{t.brand}</span>
          </a>

          <div className="flex items-center gap-2 sm:gap-5">
            <nav aria-label="Section navigation" className="flex gap-2 whitespace-nowrap text-[12px] text-ink-2 sm:gap-5 sm:text-[14px]">
              {nav.map((n) => (
                <a key={n.href} href={n.href} className="transition-colors hover:text-ink">
                  {'short' in n && n.short ? (
                    <>
                      <span className="sm:hidden">{n.short}</span>
                      <span className="hidden sm:inline">{n.label}</span>
                    </>
                  ) : (
                    n.label
                  )}
                </a>
              ))}
            </nav>

            {/* 데스크톱: 4개 국어 버튼 */}
            <div className="hidden items-center rounded-lg border border-line bg-surface p-0.5 md:inline-flex" role="group" aria-label="Language">
              {LANG_OPTIONS.map((o) => {
                const active = lang === o.id
                return (
                  <button
                    key={o.id}
                    type="button"
                    onClick={() => setLang(o.id)}
                    aria-pressed={active}
                    className={`rounded-md px-2 py-1 text-[11px] font-medium transition-colors ${
                      active ? 'bg-ink text-paper' : 'text-ink-2 hover:text-ink'
                    }`}
                  >
                    {o.label}
                  </button>
                )
              })}
            </div>

            {/* 모바일: 컴팩트 언어 선택 */}
            <select
              aria-label="Language"
              value={lang}
              onChange={(e) => setLang(e.target.value as Lang)}
              className="rounded-md border border-line bg-surface px-1.5 py-1 text-[11px] font-medium text-ink md:hidden"
            >
              {LANG_OPTIONS.map((o) => (
                <option key={o.id} value={o.id}>
                  {o.short}
                </option>
              ))}
            </select>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-[1080px] px-4 pb-24 sm:px-8">
        {error && <p className="pt-16 text-ink-2">{error}</p>}
        {!site && !error && <p className="pt-16 text-ink-3">{t.loading}</p>}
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
                  document.getElementById('answer')?.scrollIntoView({ behavior: 'smooth', block: 'center' })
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
            />
            <ShowImpact site={site} />
            <DataMethod site={site} />
          </>
        )}
      </main>

      <footer className="border-t border-line">
        <div className="mx-auto flex max-w-[1080px] flex-col gap-2 px-4 py-8 text-[13px] text-ink-3 sm:px-8">
          <p>{t.footerSource}</p>
          <p>{t.footerComp}</p>
        </div>
      </footer>
    </div>
  )
}
