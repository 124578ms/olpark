import { motion } from 'motion/react'
import { useEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import { DataMethod } from './components/DataMethod'
import { Forecast, ForecastSummary } from './components/Forecast'
import { Gates } from './components/Gates'
import { FacilityFinder } from './components/FacilityFinder'
import { ShowImpact } from './components/ShowImpact'
import { ShowPosterCard } from './components/ShowPosterCard'
import { ShowSchedule } from './components/ShowSchedule'
import { GuideMenuScreen } from './components/GuideMenuScreen'
import { StartScreen } from './components/StartScreen'
import { TextSizeControl } from './components/TextSizeControl'
import { LanguageMenu } from './components/LanguageMenu'
import { PageTransition } from './components/PageTransition'
import { VoiceGuideButton } from './components/VoiceGuideButton'
import { OlparkLogo } from './components/ui'
import type { FacilityFilter } from './lib/facilities'
import type { UserLocation } from './lib/geo'
import { T, gateName, useLang } from './lib/i18n'
import { speakText, stopSpeech } from './lib/speech'
import { SIM_COPY } from './lib/simulationCopy'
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
  type ParkEvent,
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

function viewFromUrl(): AppView {
  if (typeof window === 'undefined') return 'home'
  const hash = window.location.hash.slice(1)
  if (hash === 'menu' || hash === 'forecast' || hash === 'shows' || hash === 'care' || hash === 'method') return hash
  return 'home'
}

export type TextScale = 0 | 1 | 2 | 3
const TEXT_SCALE_KEY = 'olpark-text-scale'
const LEGACY_LARGE_KEY = 'olpark-large-text'
const VOICE_GUIDE_KEY = 'olpark-voice-guide'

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

function loadInitialVoice(): boolean {
  if (typeof window === 'undefined') return false
  try {
    return window.localStorage.getItem(VOICE_GUIDE_KEY) === '1'
  } catch {
    return false
  }
}

export default function App() {
  const { lang } = useLang()
  const t = T[lang]
  const simulationHeader = { ko: '가상 테스트 중', en: 'Simulation', ja: '仮想テスト中', zh: '虚拟测试中' }[lang]
  const [site, setSite] = useState<SiteData | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [view, setView] = useState<AppView>(viewFromUrl)
  const [textScale, setTextScale] = useState<TextScale>(loadInitialTextScale)
  const [voiceEnabled, setVoiceEnabled] = useState<boolean>(loadInitialVoice)
  const [speaking, setSpeaking] = useState(false)
  const [dayOffset, setDayOffset] = useState(0)
  // null이면 자동: 그날 공연 일정이 있으면 켠다
  const [withShow, setWithShow] = useState<boolean | null>(null)
  const [hour, setHour] = useState<number | null>(null)
  const [live, setLive] = useState<Live | null>(null)
  const [useLiveCal, setUseLiveCal] = useState(true)
  const [venueId, setVenueId] = useState<VenueId>('all')
  const [careFilter, setCareFilter] = useState<FacilityFilter>('all')
  const [selectedShow, setSelectedShow] = useState<{ event: ParkEvent; dateIso?: string } | null>(null)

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
  const [virtualLocationActive, setVirtualLocationActive] = useState(false)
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
          heading: typeof pos.coords.heading === 'number' && Number.isFinite(pos.coords.heading) ? pos.coords.heading : null,
          speed: typeof pos.coords.speed === 'number' && Number.isFinite(pos.coords.speed) ? pos.coords.speed : null,
        })
      },
      (err) => {
        setLocError(err.code === 1 ? t.locErr1 : err.code === 2 ? t.locErr2 : err.code === 3 ? t.locErr3 : t.locErrOther)
        // A timeout or temporary loss of signal can recover on the next watch update.
        if (err.code === 1) stopWatch()
      },
      { enableHighAccuracy: true, timeout: 10000, maximumAge: 5000 },
    )
  }

  useEffect(() => () => stopWatch(), [])

  useEffect(() => {
    loadSite().then(setSite, (e: Error) => setError(e.message))
    loadLive().then(setLive)
  }, [])

  useEffect(() => {
    const restoreView = () => {
      setView(viewFromUrl())
      window.scrollTo({ top: 0, behavior: 'instant' })
    }
    window.addEventListener('popstate', restoreView)
    window.addEventListener('hashchange', restoreView)
    return () => {
      window.removeEventListener('popstate', restoreView)
      window.removeEventListener('hashchange', restoreView)
    }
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

  const navigate = (next: AppView) => {
    if (next !== 'shows') setSelectedShow(null)
    if (typeof window !== 'undefined') {
      const hash = next === 'home' ? '' : `#${next}`
      if (window.location.hash !== hash) {
        window.history.pushState(null, '', `${window.location.pathname}${window.location.search}${hash}`)
      }
      window.scrollTo({ top: 0, behavior: 'instant' })
    }
    setView(next)
  }

  const enterView = (next: ActiveView, nextCare?: FacilityFilter) => {
    if (next === 'care' && nextCare !== undefined) setCareFilter(nextCare)
    navigate(next)
  }

  const speakNow = (text: string) => {
    speakText(text, lang, {
      onStart: () => setSpeaking(true),
      onEnd: () => setSpeaking(false),
    })
  }

  const buildScreenSpeech = () => {
    const pkHour = values.length ? peakWindow(values)[0] : 12
    const gate = bestGate ? gateName(lang, bestGate.gate) : ''
    if (view === 'home') {
      return {
        ko: `${t.brand}입니다. 모두의 올림픽 공원, 안내는 한곳에서. 공원 안내보기 버튼을 눌러 혼잡 예보, 공연 일정, 화장실과 응급시설 길찾기를 이용할 수 있습니다.`,
        en: `Welcome to ${t.brand}. Olympic Park for Everyone, every guide in one place. Press Explore Park Guide for crowd forecast, concert schedule, and accessible facility navigation.`,
        ja: `${t.brand}です。みんなのオリンピック公園、案内をひとつの場所で。公園案内を見るボタンを押すと混雑予報や施設案内をご利用いただけます。`,
        zh: `欢迎使用${t.brand}。奥林匹克公园一站式指引。点击查看公园指南即可使用拥挤预报、演出日历和无障碍设施导航。`,
      }[lang]
    }
    if (view === 'menu') {
      return {
        ko: `${t.brand} 안내 선택 화면입니다. 혼잡 예보, 공연일정달력, 편의 및 응급시설 길찾기를 선택할 수 있으며, 응급 신고는 119로 바로 연결됩니다.`,
        en: `${t.brand} main menu. Choose Crowd Forecast, Concert Calendar, or Facilities and First Aid directions. Emergency call 119 is available below.`,
        ja: `${t.brand}案内メニューです。混雑予報、公演カレンダー、施設・応急案内を選べます。緊急時は119へ発信できます。`,
        zh: `${t.brand}主菜单。可选择拥挤预报、演出日历或便利与急救设施导航，页面底部提供119紧急直拨。`,
      }[lang]
    }
    if (view === 'forecast') {
      return {
        ko: `혼잡 예보 화면입니다. 가장 붐비는 시간은 ${pkHour}시이며, 추천 출입문은 ${gate}입니다.`,
        en: `Crowd forecast. Peak hour is around ${pkHour} o'clock, and the recommended gate is ${gate}.`,
        ja: `混雑予報画面です。最も混雑する時間は${pkHour}時で、おすすめゲートは${gate}です。`,
        zh: `拥挤预报页面。高峰时段约为${pkHour}点，推荐入口为${gate}。`,
      }[lang]
    }
    if (view === 'shows') {
      if (selectedShow) {
        return {
          ko: `${selectedShow.event.title}. 장소는 ${selectedShow.event.place}입니다.`,
          en: `${selectedShow.event.title} at ${selectedShow.event.place}.`,
          ja: `${selectedShow.event.title}。会場は${selectedShow.event.place}です。`,
          zh: `${selectedShow.event.title}，地点为${selectedShow.event.place}。`,
        }[lang]
      }
      const cnt = live?.events?.length ?? 0
      return {
        ko: `공연 일정 화면입니다. 예정된 공연 ${cnt}건이 있으며, 공연을 누르면 공식 포스터와 상세 정보를 볼 수 있습니다.`,
        en: `Concert schedule with ${cnt} upcoming events. Select any event to view its poster and details.`,
        ja: `公演スケジュール画面です。${cnt}件の公演があり、選択すると公式ポスターを表示します。`,
        zh: `演出日历页面，共有${cnt}场演出，点击任意演出可查看官方海报和详情。`,
      }[lang]
    }
    if (view === 'care') {
      return {
        ko: `공원 시설 길찾기 화면입니다. 화장실, 수유실, 휠체어 대여, 응급시설을 선택하고 보행로 길안내를 받을 수 있습니다.`,
        en: `Park facility navigation. Choose restrooms, nursing rooms, wheelchairs, or medical aid for walking directions.`,
        ja: `施設案内画面です。トイレ、授乳室、車いす貸出、医務室を選んで道案内を利用できます。`,
        zh: `公园设施导航页面。可选择卫生间、母婴室、轮椅租借或医务室进行步行导航。`,
      }[lang]
    }
    return {
      ko: `데이터 출처와 최근 ${site?.validation?.days ?? 247}일 실측 검증 결과 화면입니다.`,
      en: `Data sources and historical forecast validation over ${site?.validation?.days ?? 247} days.`,
      ja: `データ出典と過去${site?.validation?.days ?? 247}日間の検証結果です。`,
      zh: `数据来源及过去${site?.validation?.days ?? 247}天预测验证结果。`,
    }[lang]
  }

  const toggleVoice = () => {
    const next = !voiceEnabled
    setVoiceEnabled(next)
    try {
      window.localStorage.setItem(VOICE_GUIDE_KEY, next ? '1' : '0')
    } catch {
      // ignore storage errors
    }
    if (!next) {
      stopSpeech()
      setSpeaking(false)
      return
    }
    speakNow(buildScreenSpeech())
  }

  useEffect(() => {
    if (!voiceEnabled) return
    speakNow(buildScreenSpeech())
  }, [view, lang])

  useEffect(() => () => stopSpeech(), [])

  let screen: ReactNode
  if (view === 'home') {
    screen = (
      <StartScreen
        textScale={textScale}
        onTextScale={setTextScale}
        voiceEnabled={voiceEnabled}
        speaking={speaking}
        onToggleVoice={toggleVoice}
        onEnterMenu={() => navigate('menu')}
      />
    )
  } else if (view === 'menu') {
    screen = (
      <GuideMenuScreen
        live={live}
        site={site}
        textScale={textScale}
        onTextScale={setTextScale}
        voiceEnabled={voiceEnabled}
        speaking={speaking}
        onToggleVoice={toggleVoice}
        onBackHome={() => navigate('home')}
        onViewStatus={() => {
          setDayOffset(0)
          setHour(null)
          setWithShow(null)
          enterView('forecast')
        }}
        onEnter={enterView}
      />
    )
  } else {
  const tabMap: Record<'ko' | 'en' | 'ja' | 'zh', { id: ActiveView; label: string; short: string }[]> = {
    ko: [
      { id: 'forecast', label: '예보·출입문', short: '예보' },
      { id: 'shows', label: '공연 일정', short: '공연' },
      { id: 'care', label: '화장실·응급', short: '편의' },
      { id: 'method', label: '데이터·검증', short: '검증' },
    ],
    en: [
      { id: 'forecast', label: 'Forecast & Gates', short: 'Forecast' },
      { id: 'shows', label: 'Concerts', short: 'Shows' },
      { id: 'care', label: 'Facilities & Aid', short: 'Care' },
      { id: 'method', label: 'Data & Accuracy', short: 'Method' },
    ],
    ja: [
      { id: 'forecast', label: '予報・ゲート', short: '予報' },
      { id: 'shows', label: '公演予定', short: '公演' },
      { id: 'care', label: '施設・応急', short: '施設' },
      { id: 'method', label: 'データ検証', short: '検証' },
    ],
    zh: [
      { id: 'forecast', label: '预报与入口', short: '预报' },
      { id: 'shows', label: '演出日历', short: '演出' },
      { id: 'care', label: '设施与急救', short: '设施' },
      { id: 'method', label: '数据验证', short: '验证' },
    ],
  }
  const tabs = tabMap[lang]

  const homeLabel = { ko: '첫 화면으로', en: 'Home', ja: 'ホームへ', zh: '返回首页' }[lang]
  const tabNavLabel = { ko: '기능 화면 전환', en: 'Section navigation', ja: '機能画面の切り替え', zh: '功能页面切换' }[lang]
  const navLocText = {
    ko: { tracking: '추적 중', finding: '찾는 중', watch: '내 위치' },
    en: { tracking: 'Tracking', finding: 'Locating', watch: 'GPS' },
    ja: { tracking: '追跡中', finding: '検索中', watch: '現在地' },
    zh: { tracking: '追踪中', finding: '定位中', watch: '我的位置' },
  }[lang]

  screen = (
    <div className="min-h-screen bg-paper text-ink">
      {/* 상단 앱 바: 첫 화면 홈 복귀 로고 + 4개 집중 뷰 탭 + 음성 안내 + 글자 크기 + 언어 + 내 위치 */}
      <header className="sticky top-0 z-30 border-b border-line bg-white/95 backdrop-blur">
        <div className="flex min-h-[56px] flex-wrap items-center justify-between gap-2 px-3 py-2 sm:px-6 lg:px-8">
          <div className="flex shrink-0 items-center gap-2 sm:gap-4 lg:gap-6">
            <button
              type="button"
              onClick={() => navigate('home')}
              aria-label={homeLabel}
              title={homeLabel}
              className="inline-flex min-w-0 shrink-0 items-center gap-2 rounded-[8px] px-1.5 py-1 text-[15px] font-bold tracking-[-0.02em] text-ink transition-colors hover:bg-sunk sm:text-[16px]"
            >
              <OlparkLogo day={now.getDate()} />
              <span className="hidden sm:inline">{t.brand}</span>
            </button>

            <nav aria-label={tabNavLabel} role="tablist" className="flex gap-0.5 whitespace-nowrap text-[12px] font-medium text-ink-2 sm:gap-1 sm:text-[13.5px]">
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

          <div className="ml-auto flex shrink-0 flex-wrap items-center justify-end gap-1 sm:gap-2">
            <div className="order-1">
              <VoiceGuideButton enabled={voiceEnabled} speaking={speaking} onToggle={toggleVoice} compact />
            </div>

            <div className="order-2">
              <TextSizeControl value={textScale} onChange={setTextScale} />
            </div>

            <div className="order-3">
              <LanguageMenu />
            </div>

            <button
              type="button"
              onClick={toggleLocation}
              disabled={virtualLocationActive}
              title={virtualLocationActive ? SIM_COPY[lang].badge : undefined}
              aria-pressed={watching}
              className={`order-4 inline-flex items-center gap-1 whitespace-nowrap rounded-[10px] px-2 py-1 text-[11.5px] font-semibold transition-colors sm:gap-1.5 sm:px-3.5 sm:py-1.5 sm:text-[13px] ${
                virtualLocationActive ? 'bg-[#fff2d8] text-[#875313]' : watching
                  ? 'bg-[#3182f6] text-white'
                  : 'bg-[#e8f5ee] text-[#1b6b4b] hover:bg-[#d7eee2]'
              }`}
            >
              <span
                className={`h-2 w-2 rounded-full ${virtualLocationActive ? 'bg-[#b7791f]' : watching ? 'animate-pulse bg-white' : 'bg-[#1b6b4b]'}`}
                aria-hidden
              />
              <span className="sm:hidden">{virtualLocationActive ? simulationHeader : watching ? (userLoc ? navLocText.tracking : navLocText.finding) : navLocText.watch}</span>
              <span className="hidden sm:inline">{virtualLocationActive ? simulationHeader : watching ? (userLoc ? t.locTracking : t.locFinding) : t.locWatch}</span>
            </button>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-[1320px] px-3.5 py-4 pb-16 sm:px-6 sm:py-6 lg:px-8">
        {view === 'care' && <motion.div key="care" initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.22, ease: [0.22, 1, 0.36, 1] }}>
          <FacilityFinder
            careFilter={careFilter}
            onFilter={setCareFilter}
            userLoc={userLoc}
            watching={watching}
            locError={locError}
            onToggleLocation={toggleLocation}
            onSimulationChange={setVirtualLocationActive}
            voiceEnabled={voiceEnabled}
            onToggleVoice={toggleVoice}
            onSpeak={speakNow}
          />
        </motion.div>}
        {view !== 'care' && error && <p className="pt-16 text-center text-ink-2">{error}</p>}
        {view !== 'care' && !site && !error && <p className="pt-16 text-center text-ink-3">{t.loading}</p>}
        {view !== 'care' && site && loads.length > 0 && bestGate && (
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
                    userLoc={userLoc}
                    watching={watching}
                    locError={locError}
                    onToggleLocation={toggleLocation}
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
                    selectedEventUrl={selectedShow?.event.url ?? null}
                    onSelectEvent={(event, dateIso) => {
                      setSelectedShow(event ? { event, dateIso } : null)
                      if (voiceEnabled && event) {
                        speakNow(`${event.title}. ${event.place}`)
                      }
                    }}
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
                {selectedShow ? (
                  <ShowPosterCard
                    event={selectedShow.event}
                    dateIso={selectedShow.dateIso}
                    now={now}
                    onGoForecast={(n) => {
                      setDayOffset(n)
                      setHour(null)
                      setWithShow(null)
                      enterView('forecast')
                    }}
                    onClose={() => setSelectedShow(null)}
                  />
                ) : (
                  <ShowImpact site={site} />
                )}
              </div>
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

  return <PageTransition screen={view === 'home' ? 'home' : view === 'menu' ? 'menu' : 'details'}>{screen}</PageTransition>
}
