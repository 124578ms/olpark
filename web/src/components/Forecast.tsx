import { Volume2 } from 'lucide-react'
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
  gateName,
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
import { Card, GateChip, LevelBadge, NumberRoll, WidgetHead } from './ui'

function headlineText(lang: Lang, offset: number, d: Date, ps: number, pe: number) {
  const subj = formatDaySubject(lang, offset, d)
  const rng = formatHourRange(lang, ps, pe)
  if (lang === 'en') return `${subj}, Olympic Park is busiest ${rng}`
  if (lang === 'ja') return `${subj}のオリンピック公園は ${rng} が最も混雑します`
  if (lang === 'zh') return `${subj}奥林匹克公园最拥挤的时段为 ${rng}`
  return `${subj} 올림픽공원은 ${rng}가 가장 붐벼요`
}

/** Row 1: 상단 컴팩트 요약 카드 (오늘의 답 · 한산한 시간 · 추천 문 · 실시간 현황 · 오늘 공연) */
export function ForecastSummary({
  site,
  date,
  dayOffset,
  values,
  hour,
  now,
  nowHour,
  gate,
  live,
  events,
  onSpeak,
}: {
  site: SiteData
  date: Date
  dayOffset: number
  values: number[]
  hour: number
  now: Date
  nowHour: number | null
  gate: GateLoad
  live: Live | null
  events: ParkEvent[]
  onSpeak?: (text: string) => void
}) {
  const { lang } = useLang()
  const t = T[lang]
  const [ps, pe] = peakWindow(values)
  const quiet = quietestHour(values, dayOffset === 0 && nowHour !== null ? nowHour + 1 : 9)
  const subject = formatDaySubject(lang, dayOffset, date)
  const showSubRow = (dayOffset === 0 && live && (live.parking || live.people)) || events.length > 0
  const headline = headlineText(lang, dayOffset, date, ps, pe)
  const selectedCars = values[hour]
  const selectedLv = levelLabel(lang, levelOf(site, selectedCars))
  const recGate = gateName(lang, gate.gate)
  const speakBtnLabel = { ko: '예보 듣기', en: 'Listen', ja: '予報を聴く', zh: '收听预报' }[lang]

  const buildForecastSpeech = () => {
    const livePart =
      dayOffset === 0 && live
        ? [
            live.parking ? `${t.liveParking} ${fmtNum(lang, live.parking.sum)}${t.carUnit}` : '',
            live.people ? `${t.livePeople} ${translatePeopleLevel(lang, live.people.level)}` : '',
          ]
            .filter(Boolean)
            .join(', ')
        : ''
    const showPart =
      events.length > 0
        ? {
            ko: `당일 예정 공연은 ${events.length}건으로, ${events.slice(0, 2).map((e) => e.title).join(', ')} 등이 있습니다.`,
            en: `${events.length} concert events scheduled, including ${events.slice(0, 2).map((e) => e.title).join(', ')}.`,
            ja: `当日の公演は${events.length}件で、${events.slice(0, 2).map((e) => e.title).join('、')}などが予定されています。`,
            zh: `当天共有${events.length}场演出，包括${events.slice(0, 2).map((e) => e.title).join('、')}。`,
          }[lang]
        : ''
    return {
      ko: [
        `${formatDateLabel(lang, date)}. ${headline}.`,
        `한산한 시간은 ${formatHour(lang, quiet)}, 선택한 ${formatHour(lang, hour)} 예상 주차는 약 ${fmtNum(lang, selectedCars)}대 ${selectedLv} 수준이며 추천 출입문은 ${recGate}입니다.`,
        livePart ? `현재 실시간 현황은 ${livePart}입니다.` : '',
        showPart,
      ]
        .filter(Boolean)
        .join(' '),
      en: [
        `${formatDateLabel(lang, date)}. ${headline}.`,
        `Quietest hour is ${formatHour(lang, quiet)}. At ${formatHour(lang, hour)}, expected parking is ${fmtNum(lang, selectedCars)} cars (${selectedLv}) and the recommended gate is ${recGate}.`,
        livePart ? `Live status: ${livePart}.` : '',
        showPart,
      ]
        .filter(Boolean)
        .join(' '),
      ja: [
        `${formatDateLabel(lang, date)}。${headline}。`,
        `空いている時間は${formatHour(lang, quiet)}、${formatHour(lang, hour)}の予想駐車は${fmtNum(lang, selectedCars)}台（${selectedLv}）、おすすめゲートは${recGate}です。`,
        livePart ? `現在の状況は${livePart}です。` : '',
        showPart,
      ]
        .filter(Boolean)
        .join(' '),
      zh: [
        `${formatDateLabel(lang, date)}。${headline}。`,
        `较空闲时段为${formatHour(lang, quiet)}，${formatHour(lang, hour)}预计停车约${fmtNum(lang, selectedCars)}辆（${selectedLv}），推荐入口为${recGate}。`,
        livePart ? `实时情况：${livePart}。` : '',
        showPart,
      ]
        .filter(Boolean)
        .join(' '),
    }[lang]
  }

  return (
    <Card className="p-4 sm:px-6 sm:py-5">
      <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            <span className="inline-flex items-center rounded-[6px] bg-[#e8f5ee] px-2 py-0.5 text-[12px] font-semibold text-[#1b6b4b]">
              {formatDateLabel(lang, date)}
            </span>
            {onSpeak && (
              <button
                type="button"
                data-speak-card=""
                onClick={() => onSpeak(buildForecastSpeech())}
                className="inline-flex items-center gap-1 rounded-full bg-[#f2f4f6] px-2.5 py-0.5 text-[11.5px] font-semibold text-[#1b6b4b] transition-colors hover:bg-[#e8f5ee]"
              >
                <Volume2 size={12} aria-hidden="true" />
                <span>{speakBtnLabel}</span>
              </button>
            )}
          </div>
          <h1
            id="answer"
            className="mt-1.5 text-balance text-[23px] font-bold leading-[1.22] tracking-[-0.03em] text-ink sm:text-[30px]"
          >
            {headline}
          </h1>
        </div>

        {/* 우측 2개 콤팩트 KPI 칩 */}
        <div className="flex flex-wrap items-stretch gap-2.5 lg:shrink-0">
          <div className="flex items-center gap-2.5 rounded-[12px] bg-[#f2f4f6] px-3.5 py-2">
            <span className="text-[12px] font-medium text-ink-3">{t.quietTime}</span>
            <strong className="num text-[15px] font-bold text-ink">{formatHour(lang, quiet)}</strong>
          </div>
          <div className="flex items-center gap-2.5 rounded-[12px] bg-[#f2f4f6] px-3.5 py-2">
            <span className="text-[12px] font-medium text-ink-3">{t.recGateAt(formatHour(lang, hour))}</span>
            <GateChip gate={gate.gate} size="sm" />
          </div>
        </div>
      </div>

      {showSubRow && (
        <div className="mt-3.5 flex flex-col gap-2.5 border-t border-line pt-3 lg:flex-row lg:items-center lg:justify-between">
          {dayOffset === 0 && live ? <LiveStrip live={live} now={now} /> : <span />}

          {events.length > 0 && (
            <ul className="flex flex-wrap items-center gap-1.5" aria-label={subject}>
              {events.slice(0, 3).map((e) => (
                <li key={e.url} className="max-w-full">
                  <a
                    href={e.url}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex max-w-full items-center gap-1.5 rounded-[8px] bg-[#e8f5ee] px-2.5 py-1 text-[12px] font-medium text-[#1b6b4b] transition-colors hover:bg-[#d7eee2]"
                  >
                    <span className="shrink-0 font-bold">{translatePlace(lang, e.place)}</span>
                    <span className="max-w-[180px] truncate">{e.title}</span>
                  </a>
                </li>
              ))}
              {events.length > 3 && <li className="text-[12px] text-ink-3">{t.moreShows(events.length - 3)}</li>}
            </ul>
          )}
        </div>
      )}
    </Card>
  )
}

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
  nowHour: number | null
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
  live: Live | null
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

/** Row 2 좌측 위젯 (58%): 2주 날짜 선택 · 토스 막대 차트 · 예상 주차 & 설명 */
export function Forecast(p: Props) {
  const { lang } = useLang()
  const t = T[lang]
  const sel = p.values[p.hour]
  const selLv = levelOf(p.site, sel)
  const w = weatherAt(p.live, p.date, p.hour)
  const pf = p.dayOffset === 0 ? peopleForecastAt(p.live, p.date, p.hour) : null
  const rainFx = p.rainHours.length > 0 ? p.site.rainEffect?.[[0, 6].includes(p.date.getDay()) ? 'weekend' : 'weekday'] : undefined
  const showLabel = p.showPlan?.start != null ? t.showRangeStart(formatHour(lang, p.showPlan.start)) : t.showRangeDefault
  const weatherLine = p.days[p.dayOffset]?.weather
    ? formatDayWeatherLine(lang, p.days[p.dayOffset].weather!)
    : p.dayOffset > 2
      ? t.noWeatherYet
      : undefined

  return (
    <Card className="p-4 sm:p-6">
      <div id="forecast-card">
        <WidgetHead
          title="시간대별 혼잡 예보"
          subtitle={weatherLine ?? '막대를 눌러 시간대별 예상 주차와 추천 출입문을 확인하세요'}
          right={
            <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5">
              {p.liveCal && <Toggle label={t.toggleLiveCal} checked={p.useLiveCal} onChange={p.onLiveCal} />}
              <Toggle label={p.events.length > 0 ? t.toggleShowOn : t.toggleShowSim} checked={p.withShow} onChange={p.onShow} />
            </div>
          }
        />
      </div>

      <div className="mt-4">
        <DayStrip days={p.days} selected={p.dayOffset} onDay={p.onDay} />
      </div>

      <div className="mt-3">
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

      {/* 선택 시각 예상 주차 큰 볼드 수치 + 날씨/범례 */}
      <div className="mt-4 flex flex-col gap-4 border-t border-line pt-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="text-[13px] font-medium text-ink-3">{t.expectedParkingAt(formatHour(lang, p.hour))}</p>
          <p className="mt-1 flex items-baseline gap-2.5">
            <span className="text-[32px] font-bold leading-none tracking-[-0.03em] text-ink sm:text-[36px]">
              <NumberRoll value={sel} format={(n) => fmtNum(lang, n)} />
              {t.carUnit && <span className="ml-1 text-[17px] font-semibold text-ink-2">{t.carUnit}</span>}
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
          {selLv === 3 && <p className="mt-1.5 text-[13px] font-semibold text-[#d92d3a]">{t.transitWarn}</p>}
        </div>

        <ul className="flex flex-wrap gap-x-3.5 gap-y-2 text-[12px] font-medium text-ink-2">
          {([0, 1, 2, 3] as const).map((lv) => (
            <li key={lv} className="inline-flex items-center gap-1.5">
              <span className="h-2.5 w-2.5 rounded-[3px]" style={{ background: LEVEL_COLOR[lv] }} aria-hidden />
              {levelLabel(lang, lv)}
            </li>
          ))}
          {p.rainHours.length > 0 && (
            <li className="inline-flex items-center gap-1.5 font-semibold text-rain">
              <Drop size={10} />
              {t.rainLegend}
            </li>
          )}
        </ul>
      </div>

      {(p.holiday || (rainFx && rainFx.factor < 1) || p.showPlan || (p.liveCal && p.useLiveCal)) && (
        <div className="mt-4 flex flex-col gap-1.5 rounded-[12px] bg-[#f2f4f6] px-3.5 py-3 text-[12px] leading-relaxed text-ink-2">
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
    </Card>
  )
}

function Toggle({ label, checked, onChange }: { label: string; checked: boolean; onChange: (v: boolean) => void }) {
  return (
    <label className="inline-flex cursor-pointer items-center gap-2 text-[13px] font-medium text-ink-2">
      <span>{label}</span>
      <span className="relative inline-flex">
        <input type="checkbox" className="peer sr-only" checked={checked} onChange={(e) => onChange(e.target.checked)} />
        <span className="h-5 w-9 rounded-full bg-black/15 transition-colors peer-checked:bg-[#1b6b4b]" />
        <span className="absolute left-0.5 top-0.5 h-4 w-4 rounded-full bg-white shadow-sm transition-transform duration-200 ease-[var(--ease-out-soft)] peer-checked:translate-x-4" />
      </span>
    </label>
  )
}

/** 물방울 아이콘 */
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
    <div role="tablist" aria-label="Date selector" className="-mx-1 flex snap-x gap-1.5 overflow-x-auto px-1 pb-1">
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
            className={`flex w-[56px] shrink-0 snap-start flex-col items-center rounded-[12px] px-1 pb-1.5 pt-2 transition-colors lg:w-auto lg:min-w-0 lg:flex-1 ${
              on
                ? 'bg-[#1b6b4b] text-white'
                : 'bg-[#f2f4f6] text-ink-2 hover:bg-[#e5e8eb] hover:text-ink'
            }`}
          >
            <span className={`text-[11px] font-medium ${i === 0 && !on ? 'text-[#1b6b4b]' : ''}`}>
              {formatDayShort(lang, i, d.date)}
            </span>
            <span
              className={`num mt-0.5 font-bold leading-tight ${
                monthChange ? 'text-[14px]' : 'text-[16px]'
              } ${red && !on ? 'text-[#f04452]' : ''}`}
            >
              {monthChange ? `${d.date.getMonth() + 1}/${d.date.getDate()}` : d.date.getDate()}
            </span>
            <span className="mt-1 flex h-3.5 items-center gap-1 text-[10px] leading-none">
              {wet ? (
                <span className={`inline-flex items-center gap-0.5 font-semibold ${on ? 'text-[#bfdbfe]' : 'text-rain'}`}>
                  <Drop size={8} />
                  {wx?.pop ?? ''}
                </span>
              ) : null}
              {d.show && <span className={`h-1.5 w-1.5 rounded-full ${on ? 'bg-white' : 'bg-[#1b6b4b]'}`} aria-hidden />}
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
