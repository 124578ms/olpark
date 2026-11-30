import {
  T,
  fmtNum,
  formatClock,
  formatDateLabel,
  formatDayShort,
  formatDaySubject,
  formatDayWeatherLine,
  formatHour,
  formatHourRange,
  formatWeatherHour,
  levelLabel,
  scaleText,
  translateHoliday,
  translatePeopleLevel,
  translatePlace,
  useLang,
  type Lang,
} from '../lib/i18n'
import { peopleForecastAt, weatherAt, type DayWeather, type Live, type LiveCalibration, type ParkEvent } from '../lib/live'
import { LEVEL_COLOR, formatPct, levelOf, peakWindow, quietestHour, type GateLoad, type ShowPlan, type SiteData } from '../lib/model'
import { ForecastChart } from './ForecastChart'
import { LiveStrip } from './LiveStrip'
import { GateChip, LevelBadge, NotionCalendarLogo, NotionSticker, NumberRoll } from './ui'

type Props = {
  site: SiteData
  date: Date
  dayOffset: number
  onDay: (n: number) => void
  withShow: boolean
  onShow: (v: boolean) => void
  values: number[]
  hour: number
  onHour: (h: number) => void
  now: Date
  nowHour: number | null
  gate: GateLoad
  live: Live | null
  liveCal: LiveCalibration | null
  useLiveCal: boolean
  onLiveCal: (v: boolean) => void
  events: ParkEvent[]
  showPlan: (ShowPlan & { event: ParkEvent | null }) | null
  rainHours: number[]
  rainCoarse: boolean
  pops: (number | null)[]
  days: { date: Date; show: boolean; holiday: string | null; weather: DayWeather | null }[]
  holiday: string | null
  holidayFx: { kind: 'major' | 'other'; factor: number; days: number } | null
  onOpenCare?: () => void
}

function headlineText(lang: Lang, offset: number, d: Date, ps: number, pe: number) {
  const subj = formatDaySubject(lang, offset, d)
  const rng = formatHourRange(lang, ps, pe)
  if (lang === 'en') return `${subj}, Olympic Park is busiest ${rng}`
  if (lang === 'ja') return `${subj}のオリンピック公園は ${rng} が最も混雑します`
  if (lang === 'zh') return `${subj}奥林匹克公园最拥挤的时段为 ${rng}`
  return `${subj} 올림픽공원은 ${rng}가 가장 붐벼요`
}

function rainRangeText(lang: Lang, hours: number[]) {
  const hs = [...hours].sort((a, b) => a - b)
  const parts: string[] = []
  for (let i = 0; i < hs.length; i++) {
    let j = i
    while (j + 1 < hs.length && hs[j + 1] === hs[j] + 1) j++
    parts.push(i === j ? formatHour(lang, hs[i]) : `${formatHour(lang, hs[i])}–${formatHour(lang, hs[j])}`)
    i = j
  }
  const joined = parts.slice(0, 3).join(', ')
  if (parts.length <= 3) return joined
  return lang === 'en' ? `${joined}, etc.` : lang === 'ja' ? `${joined}など` : lang === 'zh' ? `${joined}等` : `${joined} 등`
}

function HeroStickers() {
  return (
    <div className="pointer-events-none absolute inset-0 hidden lg:block" aria-hidden>
      {/* 왼쪽 3개 파스텔 이벤트 스티커 */}
      <NotionSticker tone="blue" className="absolute left-8 top-6">
        <svg viewBox="0 0 24 24" className="h-7 w-7" fill="none" stroke="currentColor" strokeWidth="1.6">
          <rect x="3" y="4" width="18" height="14" rx="2" />
          <path d="M8 21h8M12 18v3M8 10h.01M16 10h.01M9 13.5c1.5 1 4.5 1 6 0" strokeLinecap="round" />
        </svg>
      </NotionSticker>
      <NotionSticker tone="yellow" className="absolute left-28 top-36">
        <svg viewBox="0 0 24 24" className="h-7 w-7" fill="none" stroke="currentColor" strokeWidth="1.6">
          <circle cx="12" cy="12" r="9" />
          <path d="M3.6 9h16.8M3.6 15h16.8M12 3a13 13 0 0 0 0 18M12 3a13 13 0 0 1 0 18" />
        </svg>
      </NotionSticker>
      <NotionSticker tone="red" className="absolute left-4 top-64">
        <svg viewBox="0 0 24 24" className="h-7 w-7" fill="none" stroke="currentColor" strokeWidth="1.6">
          <circle cx="12" cy="13" r="8" />
          <path d="M12 9v4l2.5 2M9 3h6" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      </NotionSticker>

      {/* 오른쪽 3개 파스텔 이벤트 스티커 */}
      <NotionSticker tone="purple" className="absolute right-28 top-16">
        <svg viewBox="0 0 24 24" className="h-7 w-7" fill="none" stroke="currentColor" strokeWidth="1.6">
          <path d="M5 7l2 2 3-3M5 13l2 2 3-3M13 8h6M13 14h6M13 19h6M5 19h2" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      </NotionSticker>
      <NotionSticker tone="teal" className="absolute right-4 top-8">
        <svg viewBox="0 0 24 24" className="h-7 w-7" fill="none" stroke="currentColor" strokeWidth="1.6">
          <circle cx="6.5" cy="15.5" r="3.5" />
          <circle cx="17.5" cy="15.5" r="3.5" />
          <path d="M10 15.5h3l-2-6h3.5M14.5 9.5l3 6" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      </NotionSticker>
      <NotionSticker tone="orange" className="absolute right-12 top-60">
        <svg viewBox="0 0 24 24" className="h-7 w-7" fill="none" stroke="currentColor" strokeWidth="1.6">
          <path d="M12 21s-6.5-4.3-6.5-9.5a3.8 3.8 0 0 1 6.5-2.6A3.8 3.8 0 0 1 18.5 11.5C18.5 16.7 12 21 12 21Z" />
          <path d="M12 10v4M10 12h4" strokeLinecap="round" />
        </svg>
      </NotionSticker>
    </div>
  )
}

export function Forecast(p: Props) {
  const { lang } = useLang()
  const t = T[lang]
  const [ps, pe] = peakWindow(p.values)
  const quiet = quietestHour(p.values, p.dayOffset === 0 && p.nowHour !== null ? p.nowHour + 1 : 9)
  const subject = formatDaySubject(lang, p.dayOffset, p.date)
  const sel = p.values[p.hour]
  const selLv = levelOf(p.site, sel)
  const w = weatherAt(p.live, p.date, p.hour)
  const pf = p.dayOffset === 0 ? peopleForecastAt(p.live, p.date, p.hour) : null
  const rainFx = p.rainHours.length > 0 ? p.site.rainEffect?.[[0, 6].includes(p.date.getDay()) ? 'weekend' : 'weekday'] : undefined
  const showLabel = p.showPlan?.start != null ? t.showRangeStart(formatHour(lang, p.showPlan.start)) : t.showRangeDefault

  return (
    <section aria-labelledby="answer" className="pt-8 sm:pt-14">
      {/* Notion Calendar 중앙 히어로 + 플로팅 이벤트 스티커 */}
      <div className="relative pb-6 pt-2 text-center sm:pb-10 sm:pt-6">
        <HeroStickers />

        <div className="relative mx-auto flex max-w-[680px] flex-col items-center">
          <NotionCalendarLogo day={p.date.getDate()} size="lg" />

          <p className="mt-3.5 text-[14px] font-semibold tracking-[-0.01em] text-ink-2">
            {t.brand} · {formatDateLabel(lang, p.date)}
          </p>

          <h1
            id="answer"
            className="mt-3 max-w-[16ch] text-balance text-[34px] font-bold leading-[1.1] tracking-[-0.035em] text-ink sm:text-[52px] lg:text-[56px]"
          >
            {headlineText(lang, p.dayOffset, p.date, ps, pe)}
          </h1>

          {/* 오늘 공연 일정 Notion 이벤트 블록 칩 */}
          {p.events.length > 0 && (
            <ul className="mt-4 flex flex-wrap items-center justify-center gap-2" aria-label={subject}>
              {p.events.slice(0, 3).map((e) => (
                <li key={e.url} className="max-w-full">
                  <a
                    href={e.url}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex max-w-full items-center gap-1.5 rounded-[6px] border-l-[3px] border-[#0075de] bg-[#e8f4fc] px-2.5 py-1 text-[12px] font-medium text-[#0b4f8a] transition-opacity hover:opacity-85"
                  >
                    <span className="shrink-0 font-semibold">{translatePlace(lang, e.place)}</span>
                    <span className="truncate">{e.title}</span>
                  </a>
                </li>
              ))}
              {p.events.length > 3 && <li className="text-[12px] text-ink-3">{t.moreShows(p.events.length - 3)}</li>}
            </ul>
          )}

          {/* 한산한 시간 · 추천 출입문 요약 */}
          <div className="mt-5 flex flex-wrap items-center justify-center gap-x-4 gap-y-2 text-[15px] text-ink-2">
            <span>
              {t.quietTime} <strong className="font-semibold text-ink">{formatHour(lang, quiet)}</strong>
            </span>
            <span className="hidden h-4 w-px bg-line-strong sm:block" aria-hidden />
            <span className="inline-flex items-center gap-2">
              {t.recGateAt(formatHour(lang, p.hour))} <GateChip gate={p.gate.gate} size="sm" />
            </span>
          </div>

          {/* Notion Calendar 2버튼 CTA 행 */}
          <div className="mt-6 flex flex-wrap items-center justify-center gap-2.5">
            <a
              href="#forecast-window"
              className="inline-flex items-center justify-center rounded-[8px] bg-[#191918] px-4 py-2 text-[15px] font-medium text-white transition-colors hover:bg-[#31302e]"
            >
              시간대별 예보 보기
            </a>
            <button
              type="button"
              onClick={p.onOpenCare}
              className="inline-flex items-center justify-center rounded-[8px] border border-black/14 bg-white px-4 py-2 text-[15px] font-medium text-[#191918] transition-colors hover:bg-sunk"
            >
              화장실·수유·응급 길 안내
            </button>
          </div>
        </div>
      </div>

      {/* Notion Calendar 스타일 #f6f5f4 쇼케이스 프레임 + 순백 앱 창 */}
      <div id="forecast-window" className="mt-4 rounded-[20px] bg-sunk p-2.5 sm:p-5">
        <div className="notion-window overflow-hidden rounded-[14px] bg-white">
          {/* 상단 앱 창 툴바: 좌측 실시간 현황 · 우측 예보 스위치 */}
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-line bg-[#fbfbfa] px-4 py-2.5 sm:px-5">
            <div className="flex flex-wrap items-center gap-3">
              <div className="hidden items-center gap-1.5 sm:flex" aria-hidden>
                <span className="h-2.5 w-2.5 rounded-full bg-black/12" />
                <span className="h-2.5 w-2.5 rounded-full bg-black/12" />
                <span className="h-2.5 w-2.5 rounded-full bg-black/12" />
              </div>
              {p.dayOffset === 0 && p.live ? (
                <LiveStrip live={p.live} now={p.now} />
              ) : (
                <span className="text-[13px] font-medium text-ink-2">{formatDateLabel(lang, p.date)}</span>
              )}
            </div>

            <div className="flex flex-wrap items-center gap-x-5 gap-y-2">
              {p.liveCal && <Toggle label={t.toggleLiveCal} checked={p.useLiveCal} onChange={p.onLiveCal} />}
              <Toggle label={p.events.length > 0 ? t.toggleShowOn : t.toggleShowSim} checked={p.withShow} onChange={p.onShow} />
            </div>
          </div>

          <div className="p-4 sm:p-6">
            <DayStrip days={p.days} selected={p.dayOffset} onDay={p.onDay} />

            <div className="mt-3 flex flex-wrap items-center justify-between gap-2">
              <p className="text-[13px] text-ink-2">
                {p.days[p.dayOffset]?.weather
                  ? formatDayWeatherLine(lang, p.days[p.dayOffset].weather!)
                  : p.dayOffset > 2
                    ? t.noWeatherYet
                    : ''}
              </p>
            </div>

            <div className="mt-4">
              <ForecastChart
                site={p.site}
                values={p.values}
                hour={p.hour}
                onHour={p.onHour}
                nowHour={p.dayOffset === 0 ? p.nowHour : null}
                withShow={p.withShow}
                animKey={`${p.dayOffset}-${p.withShow}-${lang}`}
                showRange={p.showPlan?.range ?? null}
                showLabel={showLabel}
                rainHours={p.rainHours}
                pops={p.pops}
              />
            </div>
          </div>

          {/* 하단 인스펙터 바 */}
          <div className="border-t border-line bg-[#fbfbfa] px-4 py-4 sm:px-6">
            <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
              <div>
                <p className="text-[13px] font-medium text-ink-3">{t.expectedParkingAt(formatHour(lang, p.hour))}</p>
                <p className="mt-1 flex items-baseline gap-3">
                  <span className="text-[32px] font-bold leading-none tracking-[-0.03em] text-ink">
                    <NumberRoll value={sel} format={(n) => fmtNum(lang, n)} />
                    {t.carUnit && <span className="ml-1 text-[17px] font-medium text-ink-2">{t.carUnit}</span>}
                  </span>
                  <LevelBadge level={selLv} />
                </p>
                {!w && p.pops[p.hour] !== null && (
                  <p className="mt-2 text-[13px] text-ink-2">{t.midPopNote(p.hour < 12, p.pops[p.hour]!)}</p>
                )}
                {w && (
                  <p className="mt-2 text-[13px] text-ink-2">
                    {t.weatherPrefix}
                    {formatWeatherHour(lang, w)}
                    {w.pop !== null && w.pop > 0 && t.popRate(w.pop)}
                  </p>
                )}
                {pf && (
                  <p className="mt-1 text-[13px] text-ink-2">
                    {t.seoulPopForecast(translatePeopleLevel(lang, pf.level), fmtNum(lang, pf.min), fmtNum(lang, pf.max))}
                  </p>
                )}
                {selLv === 3 && <p className="mt-1.5 text-[13px] font-medium text-lv3">{t.transitWarn}</p>}
              </div>

              <ul className="flex flex-wrap gap-x-4 gap-y-2 text-[13px] text-ink-2">
                {([0, 1, 2, 3] as const).map((lv) => (
                  <li key={lv} className="inline-flex items-center gap-1.5">
                    <span className="h-2.5 w-2.5 rounded-[3px]" style={{ background: LEVEL_COLOR[lv] }} aria-hidden />
                    {levelLabel(lang, lv)}
                  </li>
                ))}
                {p.rainHours.length > 0 && (
                  <li className="inline-flex items-center gap-1.5 font-medium text-rain">
                    <Drop size={10} />
                    {t.rainLegend}
                  </li>
                )}
              </ul>
            </div>

            {(p.holiday || (rainFx && rainFx.factor < 1) || p.showPlan || (p.liveCal && p.useLiveCal)) && (
              <div className="mt-3.5 flex flex-col gap-1.5 border-t border-line pt-3 text-[12px] leading-relaxed text-ink-3">
                {p.holiday && p.holidayFx && <p>{holidayNote(lang, p.holiday, p.holidayFx)}</p>}
                {rainFx && rainFx.factor < 1 && (
                  <p>{rainNote(lang, p.rainCoarse, p.rainHours, [0, 6].includes(p.date.getDay()), rainFx.factor)}</p>
                )}
                {p.showPlan && (
                  <p>
                    {showNote(lang, p.showPlan)}
                    {p.events.length > 1 ? multiShowNote(lang, p.events.length - 1) : ''}
                  </p>
                )}
                {p.liveCal && p.useLiveCal && <p>{liveCalNote(lang, p.liveCal)}</p>}
              </div>
            )}
          </div>
        </div>
      </div>
    </section>
  )
}

function Toggle({ label, checked, onChange }: { label: string; checked: boolean; onChange: (v: boolean) => void }) {
  return (
    <label className="inline-flex cursor-pointer items-center gap-2 text-[13px] font-medium text-ink-2">
      <span>{label}</span>
      <span className="relative inline-flex">
        <input type="checkbox" className="peer sr-only" checked={checked} onChange={(e) => onChange(e.target.checked)} />
        <span className="h-5 w-9 rounded-full bg-black/15 transition-colors peer-checked:bg-[#0075de]" />
        <span className="absolute left-0.5 top-0.5 h-4 w-4 rounded-full bg-white shadow-sm transition-transform duration-200 ease-[var(--ease-out-soft)] peer-checked:translate-x-4" />
      </span>
    </label>
  )
}

/** 물방울 아이콘 (그래프와 날짜 칩에서 같은 모양) */
export function Drop({ size = 10, className = '' }: { size?: number; className?: string }) {
  return (
    <svg width={size} height={size * 1.3} viewBox="-5 -7 10 13" className={className} aria-hidden>
      <path d="M0 -6.5 C 2.6 -3 4.6 -0.4 4.6 1.6 A 4.6 4.6 0 0 1 -4.6 1.6 C -4.6 -0.4 -2.6 -3 0 -6.5 Z" fill="currentColor" />
    </svg>
  )
}

function DayStrip({
  days,
  selected,
  onDay,
}: {
  days: Props['days']
  selected: number
  onDay: (i: number) => void
}) {
  const { lang } = useLang()
  return (
    <div role="tablist" aria-label="Date selector" className="-mx-1 flex snap-x gap-1.5 overflow-x-auto px-1 pb-2">
      {days.map((d, i) => {
        const on = selected === i
        const red = d.holiday || d.date.getDay() === 0
        const wx = d.weather
        const wet = wx && (wx.rain || (wx.pop ?? 0) >= 60)
        const monthChange = (i > 0 && d.date.getMonth() !== days[i - 1].date.getMonth()) || d.date.getDate() === 1
        const holName = translateHoliday(lang, d.holiday)
        return (
          <button
            key={i}
            role="tab"
            aria-selected={on}
            aria-label={`${d.date.getMonth() + 1}/${d.date.getDate()}${holName ? ` ${holName}` : ''}${d.show ? ', show' : ''}${wet ? ', rain' : ''}`}
            onClick={() => onDay(i)}
            className={`flex w-[58px] shrink-0 snap-start flex-col items-center rounded-[10px] border px-1 pb-1.5 pt-2 transition-colors lg:w-auto lg:min-w-0 lg:flex-1 ${
              on
                ? 'border-[#191918] bg-[#191918] text-white'
                : 'border-line bg-white text-ink-2 hover:border-line-strong hover:bg-sunk hover:text-ink'
            }`}
          >
            <span className={`text-[11px] font-medium ${i === 0 && !on ? 'text-[#eb5757]' : ''}`}>
              {formatDayShort(lang, i, d.date)}
            </span>
            <span
              className={`num mt-0.5 inline-flex items-center justify-center font-bold leading-tight ${
                monthChange ? 'text-[14px]' : 'text-[17px]'
              } ${
                i === 0 && !on
                  ? 'rounded-[6px] bg-[#eb5757] px-1.5 py-px text-white'
                  : red && !on
                    ? 'text-[#eb5757]'
                    : ''
              }`}
            >
              {monthChange ? `${d.date.getMonth() + 1}/${d.date.getDate()}` : d.date.getDate()}
            </span>
            <span className="mt-1 flex h-4 items-center gap-1 text-[11px] leading-none">
              {wet ? (
                <span className={`inline-flex items-center gap-0.5 font-medium ${on ? 'text-[#8ec8ff]' : 'text-rain'}`}>
                  <Drop size={9} />
                  {wx?.pop ?? ''}
                </span>
              ) : null}
              {d.show && <span className={`h-1.5 w-1.5 rounded-full ${on ? 'bg-[#68b5ff]' : 'bg-[#0075de]'}`} aria-hidden />}
            </span>
          </button>
        )
      })}
    </div>
  )
}

function pct(r: number) {
  return `${Math.round(Math.abs(r) * 100)}%`
}

function holidayNote(lang: Lang, name: string, fx: { kind: 'major' | 'other'; factor: number; days: number }) {
  const drop = Math.round((1 - fx.factor) * 100)
  const hName = translateHoliday(lang, name) ?? name
  if (lang === 'en') {
    const kind = fx.kind === 'major' ? 'Seollal/Chuseok holidays' : 'public holidays'
    return `${hName}: in 2025, ${kind} saw ${drop}% less parking than normal weekdays (${fx.days}-day median), so the full day is scaled down.`
  }
  if (lang === 'ja') {
    const kind = fx.kind === 'major' ? '旧正月・秋夕' : '祝日'
    return `${hName}です。2025年の${kind}は通常より駐車が${drop}%少なかったため（${fx.days}日中央値）、終日その分を下げています。`
  }
  if (lang === 'zh') {
    const kind = fx.kind === 'major' ? '春节/中秋' : '法定节假日'
    return `今天是${hName}。2025年${kind}停车量较平时少 ${drop}%（${fx.days}天中位数），已对全天预报相应下调。`
  }
  return `${hName}이에요. 2025년 ${fx.kind === 'major' ? '설날·추석' : '공휴일'}은 같은 요일 평소보다 주차가 ${drop}% 적어서(${fx.days}일 중앙값) 하루 전체를 그만큼 낮췄어요`
}

function rainNote(lang: Lang, coarse: boolean, hours: number[], weekend: boolean, factor: number) {
  const drop = Math.round((1 - factor) * 100)
  if (lang === 'en') {
    const when = coarse
      ? `${[hours.includes(6) && 'AM', hours.includes(12) && 'PM'].filter(Boolean).join(' & ')} rain/snow (mid-term forecast)`
      : `Rain/snow expected ${rainRangeText(lang, hours)}`
    return `${when}. In 2025, rainy ${weekend ? 'weekend' : 'weekday'} hours had ${drop}% less parking than dry days.`
  }
  if (lang === 'ja') {
    const when = coarse
      ? `${[hours.includes(6) && '午前', hours.includes(12) && '午後'].filter(Boolean).join('と')}に雨・雪予報(中期予報)`
      : `${rainRangeText(lang, hours)}に雨・雪予報`
    return `${when}です。2025年の${weekend ? '週末' : '平日'}の降雨時は晴天時より駐車が${drop}%少なかったため下方補正しました。`
  }
  if (lang === 'zh') {
    const when = coarse
      ? `${[hours.includes(6) && '上午', hours.includes(12) && '下午'].filter(Boolean).join('和')}预计雨雪（中期预报）`
      : `${rainRangeText(lang, hours)}预计有雨雪`
    return `${when}。2025年${weekend ? '周末' : '工作日'}降雨时段停车较晴天少 ${drop}%，已相应下调。`
  }
  const when = coarse
    ? `${[hours.includes(6) && '오전', hours.includes(12) && '오후'].filter(Boolean).join('과 ')}에 비나 눈 예보(중기예보)가 있어요.`
    : `${rainRangeText(lang, hours)}에 비나 눈 예보가 있어요.`
  return `${when} 2025년 ${weekend ? '주말' : '평일'} 비 온 시간은 마른 날보다 주차가 ${drop}% 적어서 그만큼 낮췄어요`
}

function showNote(lang: Lang, plan: ShowPlan & { event: ParkEvent | null }) {
  const who = scaleText(lang, plan.scale)
  if (plan.source === 'daytime' && plan.event) {
    const place = translatePlace(lang, plan.event.place)
    const start = formatHour(lang, plan.range[0])
    if (lang === 'en') return `Daytime show at ${place} starts at ${start}. 2025 daytime/smaller shows had minimal impact on overall occupancy.`
    if (lang === 'ja') return `${place}の昼公演が${start}に開演します。2025年の昼・小規模公演は通常時と大差ないため基準表を適用しています。`
    if (lang === 'zh') return `${place}日场演出于${start}开演。2025年日场及中小规模演出对整体停车影响较小，沿用基准表。`
    return `${place} 낮 공연이 ${start}에 시작해요. 2025년 낮·소규모 공연은 오후·저녁 기준표와 큰 차이가 없어 기준표를 그대로 썼어요`
  }
  if (plan.source === 'fixed') {
    const up = plan.factors[plan.range[0]] - 1
    if (lang === 'en') return `In 2025, ${who} shows saw ${formatPct(up)} higher parking (median), applied to 16:00–20:00 since start time could not be parsed.`
    if (lang === 'ja') return `2025年の${who}公演は通常より${formatPct(up)}多かったため（中央値）、開演時刻不明分として16–20時に反映しています。`
    if (lang === 'zh') return `2025年${who}演出时段停车较平时高 ${formatPct(up)}（中位数），因未能解析开演时间，已应用于16–20点。`
    return `2025년 ${who} 공연은 공연 시간대 주차가 같은 요일·시각보다 ${formatPct(up)} 많았어요(중앙값). 시작 시각을 읽지 못해 그 비율을 16–20시에 반영했어요`
  }

  const s = plan.range[0]
  let kMax = 0
  for (let k = -3; k <= 5; k++) if (s + k < 24 && plan.factors[s + k] > plan.factors[s + kMax]) kMax = k
  const fMax = plan.factors[s + kMax]
  const fMin = Math.min(...[0, 1, 2].filter((k) => s + k < 24).map((k) => plan.factors[s + k]))

  if (lang === 'en') {
    const place = plan.event ? translatePlace(lang, plan.event.place) : 'Olympic Park'
    const intro =
      plan.source === 'schedule' && plan.event
        ? `${place} show starts at ${formatHour(lang, s)}.`
        : `Simulating a ${plan.weekend ? 'weekend' : 'weekday'} ${who} show starting at ${formatHour(lang, s)}.`
    if (fMax < 1.05) return `${intro} Similar 2025 shows (${plan.days}d) barely changed baseline occupancy.`
    const when = kMax === 0 ? 'at start' : kMax > 0 ? `${kMax}h after start` : `${-kMax}h before start`
    const dip = fMin < 0.95 ? ` dipped ${pct(1 - fMin)} during the show and` : ''
    return `${intro} 2025 ${plan.weekend ? 'weekend' : 'weekday'} ${who} shows (${plan.days}d)${dip} peaked +${pct(fMax - 1)} ${when} (median).`
  }
  if (lang === 'ja') {
    const place = plan.event ? translatePlace(lang, plan.event.place) : ''
    const intro =
      plan.source === 'schedule' && plan.event
        ? `${place}公演が${formatHour(lang, s)}に開演します。`
        : `${plan.weekend ? '週末' : '平日'}${formatHour(lang, s)}に${who}公演があると仮定しました。`
    if (fMax < 1.05) return `${intro} 2025年の同規模公演(${plan.days}日)は通常とほぼ変わりませんでした。`
    const when = kMax === 0 ? '開演時刻に' : kMax > 0 ? `開演${kMax}時間後に` : `開演${-kMax}時間前に`
    const dip = fMin < 0.95 ? `公演中は普段より${pct(1 - fMin)}少なく、` : ''
    return `${intro} 2025年${plan.weekend ? '週末' : '平日'}${who}公演(${plan.days}日)は${dip}${when}普段より${pct(fMax - 1)}多くなりました（中央値）。`
  }
  if (lang === 'zh') {
    const place = plan.event ? translatePlace(lang, plan.event.place) : ''
    const intro =
      plan.source === 'schedule' && plan.event
        ? `${place}演出将于${formatHour(lang, s)}开演。`
        : `假设${plan.weekend ? '周末' : '工作日'}${formatHour(lang, s)}有${who}演出。`
    if (fMax < 1.05) return `${intro} 2025年同类演出(${plan.days}天)停车量与平时接近。`
    const when = kMax === 0 ? '开演时' : kMax > 0 ? `开演${kMax}小时后` : `开演前${-kMax}小时`
    const dip = fMin < 0.95 ? `演出期间比平时少${pct(1 - fMin)}，` : ''
    return `${intro} 2025年${plan.weekend ? '周末' : '工作日'}${who}演出(${plan.days}天)${dip}${when}较平时多${pct(fMax - 1)}（中位数）。`
  }

  const intro =
    plan.source === 'schedule' && plan.event
      ? `${plan.event.place.replace('올림픽공원 ', '')} 공연이 ${formatHour('ko', s)}에 시작해요.`
      : `${plan.weekend ? '주말' : '평일'} ${formatHour('ko', s)}에 ${who} 공연이 있다고 가정했어요.`
  const when = kMax === 0 ? '공연 시작 시각에' : kMax > 0 ? `시작 ${kMax}시간 뒤` : `시작 ${-kMax}시간 전`
  const base = `2025년 ${plan.weekend ? '주말' : '평일'} ${who} 공연일(${plan.days}일)은`
  if (fMax < 1.05) return `${intro} ${base} 주차가 평소와 거의 같아서 예보도 거의 바뀌지 않아요`
  const dip = fMin < 0.95 ? ` 공연 중에는 평소보다 ${pct(1 - fMin)} 적다가` : ''
  return `${intro} ${base}${dip} ${when} 평소보다 ${pct(fMax - 1)} 많았어요(중앙값). 시작 시각 기준 시간대별 비율을 반영했어요`
}

function multiShowNote(lang: Lang, extra: number) {
  if (lang === 'en') return ` ${extra} other show(s) also run today, so traffic may be heavier.`
  if (lang === 'ja') return ` 同日にほか${extra}件の公演も重なるため、さらに混雑する可能性があります。`
  if (lang === 'zh') return ` 当天另有${extra}场演出同时举行，可能会更加拥挤。`
  return ` 같은 날 다른 공연 ${extra}건도 함께 열려 더 붐빌 수 있어요`
}

function liveCalNote(lang: Lang, cal: LiveCalibration) {
  const diff = cal.ratio - 1
  const absPct = Math.round(Math.abs(diff) * 100)
  const clk = formatClock(lang, cal.updatedAt)
  const actual = fmtNum(lang, cal.actual)
  const expected = fmtNum(lang, cal.expected)
  if (lang === 'en') {
    if (absPct <= 2) return `At ${clk}, live E2/S2/N2 parking (${actual} cars) closely matches baseline (${expected}, ${formatPct(diff)}).`
    return `At ${clk}, live E2/S2/N2 parking (${actual}) is ${absPct}% ${diff >= 0 ? 'higher' : 'lower'} than expected (${expected}); next 3h decayed accordingly.`
  }
  if (lang === 'ja') {
    if (absPct <= 2) return `${clk}時点の実測駐車(${actual}台)は基準予想(${expected}台)とほぼ一致(${formatPct(diff)})しています。`
    return `${clk}時点の実測駐車(${actual}台)が基準予想(${expected}台)より${absPct}%${diff >= 0 ? '多く' : '少なく'}、今後3時間に減衰反映しました。`
  }
  if (lang === 'zh') {
    if (absPct <= 2) return `${clk}实时停车（${actual}辆）与基准预期（${expected}辆）基本一致（差值 ${formatPct(diff)}）。`
    return `${clk}实时停车（${actual}辆）比基准预期（${expected}辆）${diff >= 0 ? '多' : '少'} ${absPct}%，已衰减修正未来3小时预报。`
  }
  const dir = diff >= 0 ? '많아' : '적어'
  const head = `${clk} 동2·남2·북2문 실시간 주차(${actual}대)가 기준 예상(${expected}대)보다`
  if (absPct <= 2) return `${head} 거의 같아(차이 ${formatPct(diff)}) 현재 흐름대로 향후 3시간 예보에 반영했어요`
  return `${head} ${absPct}% ${dir} 향후 3시간 예보에 서서히 반영했어요`
}
