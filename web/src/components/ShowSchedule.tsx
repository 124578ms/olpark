import { useMemo, useState } from 'react'
import {
  T,
  formatMd,
  formatMonthTitle,
  formatTimeHM,
  scaleBadge,
  translateHoliday,
  translatePlace,
  useLang,
  weekdays,
  type Lang,
} from '../lib/i18n'
import { isoDate, venueScale, type ParkEvent } from '../lib/live'
import { RANGE_DAYS, addDays, type Scale } from '../lib/model'
import { BentoBox, BentoHeader, NotionSticker, SectionHead } from './ui'

const SHOW_FIRST = 8
const RANK = ['small', 'mid', 'large']

const EVENT_PILL_STYLE: Record<Scale, string> = {
  large: 'border-l-[3px] border-[#0075de] bg-[#e8f4fc] text-[#0b4f8a]',
  mid: 'border-l-[3px] border-[#00a896] bg-[#e6f7f5] text-[#0a5c54]',
  small: 'border-l-[3px] border-[#8b5cf6] bg-[#f3ecfd] text-[#553098]',
}

function mdInfo(lang: Lang, iso: string) {
  const d = new Date(`${iso}T00:00:00`)
  return { d, text: formatMd(lang, d), wd: weekdays(lang)[d.getDay()] }
}

function timesText(lang: Lang, e: ParkEvent, from: string) {
  const days = Object.entries(e.starts ?? {})
    .filter(([d]) => d >= from)
    .sort(([a], [b]) => a.localeCompare(b))
  if (days.length === 0) return e.time || ''
  const wds = weekdays(lang)
  if (days.length <= 4) {
    return days
      .map(([d, ts]) => {
        const dt = new Date(`${d}T00:00:00`)
        return `${wds[dt.getDay()]} ${ts.map((x) => formatTimeHM(lang, x)).join(', ')}`
      })
      .join(' · ')
  }
  const uniq = [...new Set(days.flatMap(([, ts]) => ts))].sort()
  const times = uniq.map((x) => formatTimeHM(lang, x)).join(', ')
  if (lang === 'en') return `${days.length} shows · ${times}`
  if (lang === 'ja') return `${days.length}回 · ${times} 開演`
  if (lang === 'zh') return `${days.length}场 · ${times} 开演`
  return `${days.length}회 · ${times} 시작`
}

function nextShowDay(e: ParkEvent, today: string): string | null {
  if (e.starts && Object.keys(e.starts).length > 0) {
    return Object.keys(e.starts).filter((d) => d >= today).sort()[0] ?? null
  }
  return e.end >= today ? (e.begin < today ? today : e.begin) : null
}

function eventsOnIso(events: ParkEvent[], iso: string): ParkEvent[] {
  return events
    .filter((e) => {
      if (e.starts && Object.keys(e.starts).length > 0) return iso in e.starts
      return e.begin <= iso && iso <= e.end
    })
    .sort((a, b) => RANK.indexOf(venueScale(b.place)) - RANK.indexOf(venueScale(a.place)))
}

function pad2(n: number) {
  return String(n).padStart(2, '0')
}

function monthRange(todayIso: string, list: { e: ParkEvent; next: string }[]): string[] {
  const startYm = todayIso.slice(0, 7)
  let endYm = startYm
  for (const { e } of list) {
    const ym = e.end.slice(0, 7)
    if (ym > endYm) endYm = ym
  }
  const out: string[] = []
  let [y, m] = startYm.split('-').map(Number)
  const [ey, em] = endYm.split('-').map(Number)
  while (y < ey || (y === ey && m <= em)) {
    out.push(`${y}-${pad2(m)}`)
    m++
    if (m > 12) {
      m = 1
      y++
    }
  }
  return out
}

function firstShowInMonth(events: ParkEvent[], ym: string, minDay: string): string {
  const days = new Set<string>()
  for (const e of events) {
    if (e.starts && Object.keys(e.starts).length > 0) {
      for (const d of Object.keys(e.starts)) if (d.startsWith(ym) && d >= minDay) days.add(d)
    } else if (e.begin.slice(0, 7) <= ym && ym <= e.end.slice(0, 7)) {
      const start = e.begin > `${ym}-01` ? e.begin : `${ym}-01`
      if (start >= minDay) days.add(start)
    }
  }
  const sorted = [...days].sort()
  return sorted[0] ?? (ym === minDay.slice(0, 7) ? minDay : `${ym}-01`)
}

/** Notion Calendar 월간 그리드 + 목록 전환 공연 일정 섹션 */
export function ShowSchedule({
  events,
  holidays,
  now,
  onPick,
}: {
  events: ParkEvent[]
  holidays: { date: string; name: string }[] | null
  now: Date
  onPick: (offset: number) => void
}) {
  const { lang } = useLang()
  const t = T[lang]
  const wds = weekdays(lang)
  const [view, setView] = useState<'list' | 'calendar'>('calendar')
  const [open, setOpen] = useState(false)
  const today = isoDate(now)
  const last = isoDate(addDays(now, RANGE_DAYS - 1))

  const list = useMemo(
    () =>
      events
        .map((e) => ({ e, next: nextShowDay(e, today) }))
        .filter((x): x is { e: ParkEvent; next: string } => x.next !== null)
        .sort(
          (a, b) =>
            a.next.localeCompare(b.next) ||
            RANK.indexOf(venueScale(b.e.place)) - RANK.indexOf(venueScale(a.e.place)),
        ),
    [events, today],
  )

  const months = useMemo(() => monthRange(today, list), [today, list])
  const initialMonth = list[0]?.next.slice(0, 7) ?? months[0]
  const [activeMonth, setActiveMonth] = useState<string>(initialMonth)
  const effectiveMonth = months.includes(activeMonth) ? activeMonth : months[0]
  const [selectedDay, setSelectedDay] = useState<string>(() => firstShowInMonth(events, initialMonth, today))

  const holidayMap = useMemo(
    () => Object.fromEntries((holidays ?? []).map((h) => [h.date, h.name])),
    [holidays],
  )

  if (list.length === 0) return null
  const shown = open ? list : list.slice(0, SHOW_FIRST)

  const selectMonth = (ym: string) => {
    setActiveMonth(ym)
    setSelectedDay(firstShowInMonth(events, ym, today))
  }

  const [curY, curM] = effectiveMonth.split('-').map(Number)
  const firstDow = new Date(curY, curM - 1, 1).getDay()
  const daysInMonth = new Date(curY, curM, 0).getDate()
  const trailingEmpty = (7 - ((firstDow + daysInMonth) % 7)) % 7
  const monthIdx = months.indexOf(effectiveMonth)
  const selectedEvents = eventsOnIso(events, selectedDay)
  const selectedInfo = mdInfo(lang, selectedDay)
  const todayInfo = mdInfo(lang, today)
  const selectedOffset = Math.round((selectedInfo.d.getTime() - todayInfo.d.getTime()) / 86400000)
  const selectedInRange = selectedDay >= today && selectedDay <= last
  const selectedHoliday = translateHoliday(lang, holidayMap[selectedDay] ?? null)

  return (
    <section aria-labelledby="schedule" className="pt-24 sm:pt-32">
      <SectionHead
        id="schedule"
        title={t.schedTitle}
        leftSticker={
          <NotionSticker tone="yellow">
            <svg viewBox="0 0 24 24" className="h-7 w-7" fill="none" stroke="currentColor" strokeWidth="1.6">
              <rect x="3" y="5" width="18" height="16" rx="2" />
              <path d="M8 3v4M16 3v4M3 10h18M8 14h3v3H8z" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
          </NotionSticker>
        }
        rightSticker={
          <NotionSticker tone="purple">
            <svg viewBox="0 0 24 24" className="h-7 w-7" fill="none" stroke="currentColor" strokeWidth="1.6">
              <path d="M9 18V5l12-2v13" strokeLinecap="round" strokeLinejoin="round" />
              <circle cx="6" cy="18" r="3" />
              <circle cx="18" cy="16" r="3" />
            </svg>
          </NotionSticker>
        }
      >
        {t.schedDesc}
      </SectionHead>

      <BentoBox>
        <div className="mb-4 flex flex-wrap items-start justify-between gap-4">
          <BentoHeader
            icon={
              <svg viewBox="0 0 20 20" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="1.8">
                <rect x="2.5" y="4" width="15" height="13.5" rx="2" />
                <path d="M6.5 2v3.5M13.5 2v3.5M2.5 8.5h15" strokeLinecap="round" />
              </svg>
            }
            title="모든 공연 일정을 한눈에 확인하기"
            desc="달력에서 공연 규모를 색상 막대로 살펴보거나, 목록에서 2주 안의 예보로 바로 이동하세요."
          />

          <div
            className="inline-flex rounded-[10px] border border-black/10 bg-white p-1 shadow-xs"
            role="tablist"
            aria-label="Schedule view"
          >
            {(
              [
                ['calendar', t.viewCalendar],
                ['list', t.viewList],
              ] as const
            ).map(([id, label]) => {
              const on = view === id
              return (
                <button
                  key={id}
                  type="button"
                  role="tab"
                  aria-selected={on}
                  onClick={() => setView(id)}
                  className={`rounded-[7px] px-3.5 py-1.5 text-[13px] font-medium transition-colors ${
                    on ? 'bg-[#191918] text-white' : 'text-ink-2 hover:bg-sunk hover:text-ink'
                  }`}
                >
                  {label}
                </button>
              )
            })}
          </div>
        </div>

        {view === 'list' ? (
          <div className="notion-window overflow-hidden rounded-[12px] bg-white px-4 py-2 sm:px-6">
            <ul className="flex flex-col">
              {shown.map(({ e, next }) => {
                const b = mdInfo(lang, e.begin)
                const en = mdInfo(lang, e.end)
                const nxt = mdInfo(lang, next)
                const ongoing = e.begin < today
                const scale = venueScale(e.place)
                const badge = scaleBadge(lang, scale)
                const offset = Math.round((nxt.d.getTime() - todayInfo.d.getTime()) / 86400000)
                const inRange = next <= last
                const body = (
                  <>
                    <span className="flex w-[104px] shrink-0 flex-col whitespace-nowrap sm:w-[136px]">
                      <span className="num text-[15px] font-semibold text-ink">
                        {e.begin === e.end ? (
                          <>
                            {b.text} <span className="font-normal text-ink-3">({b.wd})</span>
                          </>
                        ) : (
                          <>
                            {ongoing ? '~' : `${b.text}–`}
                            {en.text}
                          </>
                        )}
                      </span>
                      <span className="text-[12px] text-ink-3">
                        {ongoing ? t.nextDayLabel(nxt.text, nxt.wd) : e.begin === e.end ? t.oneDay : `${b.wd}–${en.wd}`}
                      </span>
                    </span>
                    <span className="flex min-w-0 flex-1 flex-col gap-0.5">
                      <span className="truncate text-[15px] font-medium text-ink">{e.title}</span>
                      <span className="flex min-w-0 flex-wrap items-center gap-x-2 text-[13px] text-ink-2">
                        <span className="shrink-0">{translatePlace(lang, e.place)}</span>
                        {badge && (
                          <span className={`shrink-0 rounded px-1.5 py-px text-[11px] font-medium ${EVENT_PILL_STYLE[scale]}`}>
                            {badge}
                          </span>
                        )}
                        <span className="truncate text-ink-3">{timesText(lang, e, today)}</span>
                      </span>
                    </span>
                    {inRange && (
                      <span className="hidden shrink-0 self-center text-[13px] font-medium text-[#0075de] sm:inline" aria-hidden>
                        {t.goForecast}
                      </span>
                    )}
                  </>
                )
                return (
                  <li key={e.url} className="flex items-center gap-2 border-t border-line first:border-t-0">
                    {inRange ? (
                      <button
                        type="button"
                        onClick={() => onPick(offset)}
                        className="-ml-2 flex min-w-0 flex-1 items-start gap-3 rounded-lg px-2 py-3 text-left transition-colors hover:bg-sunk"
                      >
                        {body}
                      </button>
                    ) : (
                      <div className="flex min-w-0 flex-1 items-start gap-3 py-3">{body}</div>
                    )}
                    <a
                      href={e.url}
                      target="_blank"
                      rel="noreferrer"
                      aria-label={`${e.title} ${t.detailLink}`}
                      className="shrink-0 rounded-md px-2 py-1 text-[12px] text-ink-3 transition-colors hover:bg-sunk hover:text-ink"
                    >
                      {t.detailLink}
                    </a>
                  </li>
                )
              })}
            </ul>
            {list.length > SHOW_FIRST && (
              <button
                type="button"
                onClick={() => setOpen(!open)}
                className="mb-3 mt-1 w-full rounded-[8px] border border-line bg-[#fbfbfa] py-2 text-[13px] font-medium text-ink-2 transition-colors hover:bg-sunk hover:text-ink"
              >
                {open ? t.fold : t.showMore(list.length - SHOW_FIRST)}
              </button>
            )}
          </div>
        ) : (
          <div className="notion-window overflow-hidden rounded-[12px] bg-white">
            {/* 상단 Notion Calendar 월간 바 */}
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-line bg-[#fbfbfa] px-4 py-3">
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  disabled={monthIdx <= 0}
                  onClick={() => monthIdx > 0 && selectMonth(months[monthIdx - 1])}
                  aria-label={t.prevMonth}
                  className="flex h-7 w-7 items-center justify-center rounded-[6px] border border-black/10 bg-white text-[14px] text-ink-2 transition-colors hover:bg-sunk hover:text-ink disabled:opacity-35"
                >
                  ‹
                </button>
                <span className="num min-w-[100px] text-center text-[15px] font-bold tracking-[-0.01em] text-ink">
                  {formatMonthTitle(lang, curY, curM)}
                </span>
                <button
                  type="button"
                  disabled={monthIdx >= months.length - 1}
                  onClick={() => monthIdx < months.length - 1 && selectMonth(months[monthIdx + 1])}
                  aria-label={t.nextMonth}
                  className="flex h-7 w-7 items-center justify-center rounded-[6px] border border-black/10 bg-white text-[14px] text-ink-2 transition-colors hover:bg-sunk hover:text-ink disabled:opacity-35"
                >
                  ›
                </button>
              </div>

              <div className="flex flex-wrap items-center gap-3 text-[12px] text-ink-2">
                <span className="inline-flex items-center gap-1.5">
                  <span className="h-2.5 w-1 rounded-full bg-[#0075de]" aria-hidden />
                  {scaleBadge(lang, 'large')}
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <span className="h-2.5 w-1 rounded-full bg-[#00a896]" aria-hidden />
                  {scaleBadge(lang, 'mid')}
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <span className="h-2.5 w-1 rounded-full bg-[#8b5cf6]" aria-hidden />
                  &lt;3k
                </span>
              </div>
            </div>

            {/* 요일 헤더 */}
            <div className="grid grid-cols-7 border-b border-line bg-[#fbfbfa] text-center text-[11px] font-medium text-ink-3">
              {wds.map((w, i) => (
                <div key={w} className={`py-2 ${i === 0 ? 'text-[#eb5757]' : ''}`}>
                  {w}
                </div>
              ))}
            </div>

            {/* 7열 심리스 달력 그리드 */}
            <div className="grid grid-cols-7">
              {Array.from({ length: firstDow }, (_, i) => (
                <div key={`empty-${i}`} className="min-h-[54px] border-b border-r border-line bg-[#fbfbfa]/60 sm:min-h-[92px]" aria-hidden />
              ))}
              {Array.from({ length: daysInMonth }, (_, idx) => {
                const dayNum = idx + 1
                const iso = `${effectiveMonth}-${pad2(dayNum)}`
                const dow = (firstDow + idx) % 7
                const dayEvs = eventsOnIso(events, iso)
                const isSelected = iso === selectedDay
                const isToday = iso === today
                const isPast = iso < today
                const holName = translateHoliday(lang, holidayMap[iso] ?? null)
                const red = dow === 0 || Boolean(holName)
                const colLast = (firstDow + idx) % 7 === 6

                return (
                  <button
                    key={iso}
                    type="button"
                    onClick={() => setSelectedDay(iso)}
                    aria-pressed={isSelected}
                    aria-label={`${curM}/${dayNum}${holName ? ` ${holName}` : ''}${dayEvs.length ? `, ${t.calShowsCount(dayEvs.length)}` : ''}`}
                    className={`relative flex min-h-[54px] flex-col items-start border-b border-line p-1.5 text-left transition-colors sm:min-h-[92px] sm:p-2 ${
                      colLast ? '' : 'border-r'
                    } ${isSelected ? 'bg-[#f6f5f4] ring-1 ring-inset ring-[#191918]' : 'bg-white hover:bg-[#fbfbfa]'} ${
                      isPast ? 'opacity-45' : ''
                    }`}
                  >
                    <div className="flex w-full items-center justify-between gap-1">
                      <span
                        className={`num inline-flex items-center justify-center text-[12px] font-semibold leading-none ${
                          isToday
                            ? 'h-5 min-w-5 rounded-[5px] bg-[#eb5757] px-1 text-white'
                            : red
                              ? 'text-[#eb5757]'
                              : 'text-ink'
                        }`}
                      >
                        {dayNum}
                      </span>
                      {isToday && (
                        <span className="hidden text-[10px] font-semibold text-[#eb5757] sm:inline">{t.calToday}</span>
                      )}
                    </div>

                    {dayEvs.length > 0 && (
                      <span className="mt-auto flex flex-wrap gap-1 pt-1 sm:hidden" aria-hidden>
                        {dayEvs.slice(0, 4).map((ev) => {
                          const sc = venueScale(ev.place)
                          return (
                            <span
                              key={ev.url}
                              className={`h-1.5 w-1.5 rounded-full ${
                                sc === 'large' ? 'bg-[#0075de]' : sc === 'mid' ? 'bg-[#00a896]' : 'bg-[#8b5cf6]'
                              }`}
                            />
                          )
                        })}
                      </span>
                    )}

                    {dayEvs.length > 0 && (
                      <span className="mt-1.5 hidden w-full flex-col gap-1 sm:flex" aria-hidden>
                        {dayEvs.slice(0, 2).map((ev) => {
                          const sc = venueScale(ev.place)
                          return (
                            <span
                              key={ev.url}
                              className={`truncate rounded-[4px] px-1.5 py-0.5 text-[10.5px] font-medium leading-tight ${EVENT_PILL_STYLE[sc]}`}
                            >
                              {ev.title.replace(/^\[[^\]]+\]\s*/, '')}
                            </span>
                          )
                        })}
                        {dayEvs.length > 2 && (
                          <span className="px-0.5 text-[10px] font-medium text-ink-3">+{dayEvs.length - 2}</span>
                        )}
                      </span>
                    )}
                  </button>
                )
              })}
              {Array.from({ length: trailingEmpty }, (_, i) => (
                <div
                  key={`tail-${i}`}
                  className={`min-h-[54px] border-b border-line bg-[#fbfbfa]/60 sm:min-h-[92px] ${i < trailingEmpty - 1 ? 'border-r' : ''}`}
                  aria-hidden
                />
              ))}
            </div>

            {/* 선택한 날짜 인스펙터 */}
            <div className="bg-[#fbfbfa] p-4 sm:p-5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex flex-wrap items-center gap-2">
                  <p className="text-[15px] font-bold text-ink">
                    {selectedInfo.text} ({selectedInfo.wd})
                  </p>
                  {selectedHoliday && (
                    <span className="rounded-[5px] bg-[#fdeceb] px-2 py-0.5 text-[11px] font-semibold text-[#d44040]">
                      {selectedHoliday}
                    </span>
                  )}
                  <span className="text-[13px] text-ink-3">
                    {selectedEvents.length ? t.calShowsCount(selectedEvents.length) : t.calNoShow}
                  </span>
                </div>
                {selectedInRange && (
                  <button
                    type="button"
                    onClick={() => onPick(selectedOffset)}
                    className="rounded-[8px] bg-[#191918] px-3.5 py-1.5 text-[13px] font-medium text-white transition-colors hover:bg-[#31302e]"
                  >
                    {t.goForecastBtn}
                  </button>
                )}
              </div>

              {selectedEvents.length > 0 && (
                <ul className="mt-3 flex flex-col gap-2">
                  {selectedEvents.map((ev) => {
                    const sc = venueScale(ev.place)
                    const badge = scaleBadge(lang, sc)
                    const dayTimes = ev.starts?.[selectedDay]
                    const timeLabel = dayTimes?.length
                      ? `${dayTimes.map((x) => formatTimeHM(lang, x)).join(', ')}${t.calStartSuffix}`
                      : ev.time
                    return (
                      <li
                        key={ev.url}
                        className="flex items-center justify-between gap-3 rounded-[8px] border border-line bg-white px-3 py-2.5"
                      >
                        <div className="min-w-0 flex-1 border-l-[3px] pl-2.5" style={{ borderColor: sc === 'large' ? '#0075de' : sc === 'mid' ? '#00a896' : '#8b5cf6' }}>
                          <p className="truncate text-[14px] font-medium text-ink">{ev.title}</p>
                          <p className="mt-0.5 flex flex-wrap items-center gap-x-2 text-[12px] text-ink-2">
                            <span>{translatePlace(lang, ev.place)}</span>
                            {badge && (
                              <span className={`rounded px-1.5 py-px text-[11px] font-medium ${EVENT_PILL_STYLE[sc]}`}>
                                {badge}
                              </span>
                            )}
                            {timeLabel && <span className="text-ink-3">{timeLabel}</span>}
                          </p>
                        </div>
                        <a
                          href={ev.url}
                          target="_blank"
                          rel="noreferrer"
                          className="shrink-0 rounded-[6px] px-2 py-1 text-[12px] font-medium text-ink-2 transition-colors hover:bg-sunk hover:text-ink"
                        >
                          {t.detailLink}
                        </a>
                      </li>
                    )
                  })}
                </ul>
              )}
            </div>
          </div>
        )}
      </BentoBox>

      <p className="mt-3 text-center text-[12px] text-ink-3">{t.schedSource}</p>
    </section>
  )
}
