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
import { Card, WidgetHead } from './ui'

const SHOW_FIRST = 8
const RANK = ['small', 'mid', 'large']

const EVENT_PILL_STYLE: Record<Scale, string> = {
  large: 'bg-[#e8f5ee] text-[#1b6b4b] border-l-[3px] border-[#1b6b4b]',
  mid: 'bg-[#eff6ff] text-[#1d4ed8] border-l-[3px] border-[#3182f6]',
  small: 'bg-[#f3ecfd] text-[#6d28d9] border-l-[3px] border-[#8b5cf6]',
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

/** Row 3 좌측 위젯: 다가오는 공연 달력 & 목록 */
export function ShowSchedule({
  events,
  holidays,
  now,
  onPick,
  selectedEventUrl,
  onSelectEvent,
}: {
  events: ParkEvent[]
  holidays: { date: string; name: string }[] | null
  now: Date
  onPick: (offset: number) => void
  selectedEventUrl?: string | null
  onSelectEvent?: (ev: ParkEvent | null, dateIso?: string) => void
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
    onSelectEvent?.(null)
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
    <Card className="p-4 sm:p-6">
      <div id="schedule">
        <WidgetHead
          title={t.schedTitle}
          subtitle={t.schedDesc}
          right={
            <div className="inline-flex rounded-[10px] bg-[#f2f4f6] p-1" role="tablist" aria-label="Schedule view">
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
                    className={`rounded-[8px] px-3 py-1 text-[12.5px] font-semibold transition-colors ${
                      on ? 'bg-white text-ink shadow-xs' : 'text-ink-2 hover:text-ink'
                    }`}
                  >
                    {label}
                  </button>
                )
              })}
            </div>
          }
        />
      </div>

      {view === 'list' ? (
        <div className="mt-4">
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
              return (
                <li
                  key={e.url}
                  className={`flex items-center gap-2 border-t border-line first:border-t-0 ${
                    selectedEventUrl === e.url ? 'bg-[#e8f5ee]/45' : ''
                  }`}
                >
                  <button
                    type="button"
                    onClick={() => onSelectEvent?.(e, next)}
                    className="-ml-2 flex min-w-0 flex-1 items-start gap-3 rounded-[10px] px-2 py-2.5 text-left transition-colors hover:bg-[#f2f4f6]"
                  >
                    <>
                      <span className="flex w-[98px] shrink-0 flex-col whitespace-nowrap sm:w-[126px]">
                        <span className="num text-[14px] font-bold text-ink">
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
                        <span className="text-[11.5px] text-ink-3">
                          {ongoing ? t.nextDayLabel(nxt.text, nxt.wd) : e.begin === e.end ? t.oneDay : `${b.wd}–${en.wd}`}
                        </span>
                      </span>
                      <span className="flex min-w-0 flex-1 flex-col gap-0.5">
                        <span className="truncate text-[14px] font-semibold text-ink">{e.title}</span>
                        <span className="flex min-w-0 flex-wrap items-center gap-x-2 text-[12px] text-ink-2">
                          <span className="shrink-0">{translatePlace(lang, e.place)}</span>
                          {badge && (
                            <span className={`shrink-0 rounded px-1.5 py-px text-[11px] font-medium ${EVENT_PILL_STYLE[scale]}`}>
                              {badge}
                            </span>
                          )}
                          <span className="truncate text-ink-3">{timesText(lang, e, today)}</span>
                        </span>
                      </span>
                    </>
                  </button>
                  {inRange && (
                    <button
                      type="button"
                      onClick={() => onPick(offset)}
                      className="hidden shrink-0 rounded-[7px] px-2 py-1 text-[12px] font-semibold text-[#1b6b4b] transition-colors hover:bg-[#e8f5ee] sm:inline-flex"
                    >
                      {t.goForecast}
                    </button>
                  )}
                  <a
                    href={e.url}
                    target="_blank"
                    rel="noreferrer"
                    aria-label={`${e.title} ${t.detailLink}`}
                    className="shrink-0 rounded-[7px] px-2 py-1 text-[12px] text-ink-3 transition-colors hover:bg-[#f2f4f6] hover:text-ink"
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
              className="mt-2 w-full rounded-[10px] bg-[#f2f4f6] py-2 text-[13px] font-semibold text-ink-2 transition-colors hover:bg-[#e5e8eb] hover:text-ink"
            >
              {open ? t.fold : t.showMore(list.length - SHOW_FIRST)}
            </button>
          )}
        </div>
      ) : (
        <div className="mt-4 overflow-hidden rounded-[14px] border border-line bg-white">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-line bg-[#fafbfc] px-3.5 py-2.5">
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                disabled={monthIdx <= 0}
                onClick={() => monthIdx > 0 && selectMonth(months[monthIdx - 1])}
                aria-label={t.prevMonth}
                className="flex h-7 w-7 items-center justify-center rounded-[7px] bg-white text-[14px] text-ink-2 ring-1 ring-black/8 hover:bg-[#f2f4f6] disabled:opacity-35"
              >
                ‹
              </button>
              <span className="num min-w-[96px] text-center text-[14px] font-bold text-ink">
                {formatMonthTitle(lang, curY, curM)}
              </span>
              <button
                type="button"
                disabled={monthIdx >= months.length - 1}
                onClick={() => monthIdx < months.length - 1 && selectMonth(months[monthIdx + 1])}
                aria-label={t.nextMonth}
                className="flex h-7 w-7 items-center justify-center rounded-[7px] bg-white text-[14px] text-ink-2 ring-1 ring-black/8 hover:bg-[#f2f4f6] disabled:opacity-35"
              >
                ›
              </button>
            </div>

            <div className="flex flex-wrap items-center gap-3 text-[11.5px] font-medium text-ink-2">
              <span className="inline-flex items-center gap-1.5">
                <span className="h-2.5 w-1 rounded-full bg-[#1b6b4b]" aria-hidden />
                {scaleBadge(lang, 'large')}
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="h-2.5 w-1 rounded-full bg-[#3182f6]" aria-hidden />
                {scaleBadge(lang, 'mid')}
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="h-2.5 w-1 rounded-full bg-[#8b5cf6]" aria-hidden />
                &lt;3k
              </span>
            </div>
          </div>

          <div className="grid grid-cols-7 border-b border-line bg-[#fafbfc] text-center text-[11px] font-medium text-ink-3">
            {wds.map((w, i) => (
              <div key={w} className={`py-1.5 ${i === 0 ? 'text-[#f04452]' : ''}`}>
                {w}
              </div>
            ))}
          </div>

          <div className="grid grid-cols-7">
            {Array.from({ length: firstDow }, (_, i) => (
              <div key={`empty-${i}`} className="min-h-[48px] border-b border-r border-line bg-[#fafbfc]/70 sm:min-h-[76px]" aria-hidden />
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
                  onClick={() => {
                    setSelectedDay(iso)
                    onSelectEvent?.(dayEvs[0] ?? null, iso)
                  }}
                  aria-pressed={isSelected}
                  aria-label={`${curM}/${dayNum}${holName ? ` ${holName}` : ''}${dayEvs.length ? `, ${t.calShowsCount(dayEvs.length)}` : ''}`}
                  className={`relative flex min-h-[48px] flex-col items-start border-b border-line p-1.5 text-left transition-colors sm:min-h-[76px] sm:p-2 ${
                    colLast ? '' : 'border-r'
                  } ${isSelected ? 'bg-[#e8f5ee]/55 ring-1 ring-inset ring-[#1b6b4b]' : 'bg-white hover:bg-[#fafbfc]'} ${
                    isPast ? 'opacity-45' : ''
                  }`}
                >
                  <div className="flex w-full items-center justify-between gap-1">
                    <span
                      className={`num inline-flex items-center justify-center text-[12px] font-bold leading-none ${
                        isToday
                          ? 'h-5 min-w-5 rounded-[6px] bg-[#f04452] px-1 text-white'
                          : red
                            ? 'text-[#f04452]'
                            : 'text-ink'
                      }`}
                    >
                      {dayNum}
                    </span>
                    {isToday && <span className="hidden text-[10px] font-semibold text-[#f04452] sm:inline">{t.calToday}</span>}
                  </div>

                  {dayEvs.length > 0 && (
                    <span className="mt-auto flex flex-wrap gap-1 pt-1 sm:hidden" aria-hidden>
                      {dayEvs.slice(0, 4).map((ev) => {
                        const sc = venueScale(ev.place)
                        return (
                          <span
                            key={ev.url}
                            className={`h-1.5 w-1.5 rounded-full ${
                              sc === 'large' ? 'bg-[#1b6b4b]' : sc === 'mid' ? 'bg-[#3182f6]' : 'bg-[#8b5cf6]'
                            }`}
                          />
                        )
                      })}
                    </span>
                  )}

                  {dayEvs.length > 0 && (
                    <span className="mt-1 hidden w-full flex-col gap-0.5 sm:flex" aria-hidden>
                      {dayEvs.slice(0, 2).map((ev) => {
                        const sc = venueScale(ev.place)
                        return (
                          <span
                            key={ev.url}
                            className={`truncate rounded-[4px] px-1.5 py-0.5 text-[10px] font-medium leading-tight ${EVENT_PILL_STYLE[sc]}`}
                          >
                            {ev.title.replace(/^\[[^\]]+\]\s*/, '')}
                          </span>
                        )
                      })}
                      {dayEvs.length > 2 && <span className="px-0.5 text-[10px] font-medium text-ink-3">+{dayEvs.length - 2}</span>}
                    </span>
                  )}
                </button>
              )
            })}
            {Array.from({ length: trailingEmpty }, (_, i) => (
              <div
                key={`tail-${i}`}
                className={`min-h-[48px] border-b border-line bg-[#fafbfc]/70 sm:min-h-[76px] ${i < trailingEmpty - 1 ? 'border-r' : ''}`}
                aria-hidden
              />
            ))}
          </div>

          {/* 선택한 날짜 인스펙터 */}
          <div className="bg-[#fafbfc] p-3.5 sm:p-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex flex-wrap items-center gap-2">
                <p className="text-[14px] font-bold text-ink">
                  {selectedInfo.text} ({selectedInfo.wd})
                </p>
                {selectedHoliday && (
                  <span className="rounded-[5px] bg-[#fee2e2] px-2 py-0.5 text-[11px] font-semibold text-[#d92d3a]">
                    {selectedHoliday}
                  </span>
                )}
                <span className="text-[12px] text-ink-3">
                  {selectedEvents.length ? t.calShowsCount(selectedEvents.length) : t.calNoShow}
                </span>
              </div>
              {selectedInRange && (
                <button
                  type="button"
                  onClick={() => onPick(selectedOffset)}
                  className="rounded-[8px] bg-[#1b6b4b] px-3 py-1.5 text-[12px] font-semibold text-white transition-opacity hover:opacity-90"
                >
                  {t.goForecastBtn}
                </button>
              )}
            </div>

            {selectedEvents.length > 0 && (
              <ul className="mt-2.5 flex flex-col gap-1.5">
                {selectedEvents.map((ev) => {
                  const sc = venueScale(ev.place)
                  const badge = scaleBadge(lang, sc)
                  const dayTimes = ev.starts?.[selectedDay]
                  const timeLabel = dayTimes?.length
                    ? `${dayTimes.map((x) => formatTimeHM(lang, x)).join(', ')}${t.calStartSuffix}`
                    : ev.time
                  const activeEv = selectedEventUrl === ev.url
                  return (
                    <li
                      key={ev.url}
                      className={`flex items-center justify-between gap-2 rounded-[10px] border px-2.5 py-1.5 transition-colors ${
                        activeEv
                          ? 'border-[#1b6b4b] bg-[#e8f5ee]/40 ring-1 ring-[#1b6b4b]'
                          : 'border-line bg-white hover:border-[#1b6b4b]/40'
                      }`}
                    >
                      <button
                        type="button"
                        onClick={() => onSelectEvent?.(ev, selectedDay)}
                        aria-pressed={activeEv}
                        className="flex min-w-0 flex-1 items-center rounded-[7px] px-0.5 py-0.5 text-left"
                      >
                        <div
                          className="min-w-0 flex-1 border-l-[3px] pl-2.5"
                          style={{ borderColor: sc === 'large' ? '#1b6b4b' : sc === 'mid' ? '#3182f6' : '#8b5cf6' }}
                        >
                          <p className="truncate text-[13.5px] font-semibold text-ink">{ev.title}</p>
                          <p className="mt-0.5 flex flex-wrap items-center gap-x-2 text-[11.5px] text-ink-2">
                            <span>{translatePlace(lang, ev.place)}</span>
                            {badge && (
                              <span className={`rounded px-1.5 py-px text-[10.5px] font-medium ${EVENT_PILL_STYLE[sc]}`}>
                                {badge}
                              </span>
                            )}
                            {timeLabel && <span className="text-ink-3">{timeLabel}</span>}
                          </p>
                        </div>
                      </button>
                      <a
                        href={ev.url}
                        target="_blank"
                        rel="noreferrer"
                        className="shrink-0 rounded-[7px] px-2 py-1 text-[12px] font-medium text-ink-2 transition-colors hover:bg-[#f2f4f6] hover:text-ink"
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

      <p className="mt-2.5 text-[11.5px] text-ink-3">{t.schedSource}</p>
    </Card>
  )
}
