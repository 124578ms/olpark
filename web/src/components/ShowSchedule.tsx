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
import { RANGE_DAYS, addDays } from '../lib/model'
import { Card } from './ui'

const SHOW_FIRST = 8
const RANK = ['small', 'mid', 'large']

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

/** 다가오는 공연 목록 + 달력 보기. 2주 안의 날짜는 누르면 그날 예보로 이동 */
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
  const [view, setView] = useState<'list' | 'calendar'>('list')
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
  const monthIdx = months.indexOf(effectiveMonth)
  const selectedEvents = eventsOnIso(events, selectedDay)
  const selectedInfo = mdInfo(lang, selectedDay)
  const todayInfo = mdInfo(lang, today)
  const selectedOffset = Math.round((selectedInfo.d.getTime() - todayInfo.d.getTime()) / 86400000)
  const selectedInRange = selectedDay >= today && selectedDay <= last
  const selectedHoliday = translateHoliday(lang, holidayMap[selectedDay] ?? null)

  return (
    <section aria-labelledby="schedule" className="pt-20 sm:pt-28">
      <div className="mb-6 flex flex-wrap items-end justify-between gap-4 sm:mb-8">
        <div className="flex flex-col gap-2">
          <h2 id="schedule" className="text-[22px] font-semibold leading-tight tracking-[-0.01em] sm:text-[26px]">
            {t.schedTitle}
          </h2>
          <p className="max-w-[60ch] text-[15px] leading-relaxed text-ink-2">{t.schedDesc}</p>
        </div>

        <div className="inline-flex rounded-xl border border-line bg-surface p-1" role="tablist" aria-label="Schedule view">
          {(
            [
              ['list', t.viewList],
              ['calendar', t.viewCalendar],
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
                className={`rounded-lg px-3.5 py-1.5 text-[13px] font-medium transition-colors ${
                  on ? 'bg-ink text-paper' : 'text-ink-2 hover:text-ink'
                }`}
              >
                {label}
              </button>
            )
          })}
        </div>
      </div>

      {view === 'list' ? (
        <Card className="px-4 py-2 sm:px-6">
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
                    <span className="truncate text-[15px] text-ink">{e.title}</span>
                    <span className="flex min-w-0 flex-wrap items-center gap-x-2 text-[13px] text-ink-2">
                      <span className="shrink-0">{translatePlace(lang, e.place)}</span>
                      {badge && (
                        <span
                          className={`shrink-0 rounded px-1.5 text-[11px] font-medium ${
                            scale === 'large' ? 'bg-sign text-white' : 'bg-sunk text-ink-2'
                          }`}
                        >
                          {badge}
                        </span>
                      )}
                      <span className="truncate text-ink-3">{timesText(lang, e, today)}</span>
                    </span>
                  </span>
                  {inRange && (
                    <span className="hidden shrink-0 self-center text-[13px] text-park sm:inline" aria-hidden>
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
              className="mb-2 mt-1 w-full rounded-lg border border-line py-2 text-[14px] text-ink-2 transition-colors hover:text-ink"
            >
              {open ? t.fold : t.showMore(list.length - SHOW_FIRST)}
            </button>
          )}
        </Card>
      ) : (
        <Card className="p-4 sm:p-6">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2">
              <button
                type="button"
                disabled={monthIdx <= 0}
                onClick={() => monthIdx > 0 && selectMonth(months[monthIdx - 1])}
                aria-label={t.prevMonth}
                className="flex h-8 w-8 items-center justify-center rounded-lg border border-line text-[14px] text-ink-2 transition-colors hover:border-line-strong hover:text-ink disabled:opacity-35"
              >
                ‹
              </button>
              <span className="num min-w-[104px] text-center text-[16px] font-semibold">
                {formatMonthTitle(lang, curY, curM)}
              </span>
              <button
                type="button"
                disabled={monthIdx >= months.length - 1}
                onClick={() => monthIdx < months.length - 1 && selectMonth(months[monthIdx + 1])}
                aria-label={t.nextMonth}
                className="flex h-8 w-8 items-center justify-center rounded-lg border border-line text-[14px] text-ink-2 transition-colors hover:border-line-strong hover:text-ink disabled:opacity-35"
              >
                ›
              </button>
            </div>
            <div className="flex flex-wrap items-center gap-3 text-[12px] text-ink-3">
              <span className="inline-flex items-center gap-1.5">
                <span className="h-2 w-2 rounded-full bg-sign" aria-hidden />
                {scaleBadge(lang, 'large')}
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="h-2 w-2 rounded-full bg-park" aria-hidden />
                {scaleBadge(lang, 'mid')}
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="h-2 w-2 rounded-full bg-ink-3/60" aria-hidden />
                &lt;3k
              </span>
            </div>
          </div>

          <div className="mt-4 grid grid-cols-7 gap-1 text-center text-[12px] text-ink-3">
            {wds.map((w, i) => (
              <div key={w} className={`py-1 font-medium ${i === 0 ? 'text-lv3' : ''}`}>
                {w}
              </div>
            ))}
          </div>

          <div className="grid grid-cols-7 gap-1 sm:gap-1.5">
            {Array.from({ length: firstDow }, (_, i) => (
              <div key={`empty-${i}`} aria-hidden />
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

              return (
                <button
                  key={iso}
                  type="button"
                  onClick={() => setSelectedDay(iso)}
                  aria-pressed={isSelected}
                  aria-label={`${curM}/${dayNum}${holName ? ` ${holName}` : ''}${dayEvs.length ? `, ${t.calShowsCount(dayEvs.length)}` : ''}`}
                  className={`flex min-h-[54px] flex-col items-start rounded-xl border p-1.5 text-left transition-colors sm:min-h-[84px] sm:p-2 ${
                    isSelected
                      ? 'border-ink bg-sunk'
                      : 'border-line bg-surface hover:border-line-strong'
                  } ${isPast ? 'opacity-45' : ''}`}
                >
                  <div className="flex w-full items-center justify-between gap-1">
                    <span className={`num text-[13px] font-semibold leading-none ${red ? 'text-lv3' : 'text-ink'}`}>
                      {dayNum}
                    </span>
                    {isToday && (
                      <span className="rounded bg-park px-1 py-px text-[9px] font-medium text-white">{t.calToday}</span>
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
                              sc === 'large' ? 'bg-sign' : sc === 'mid' ? 'bg-park' : 'bg-ink-3/70'
                            }`}
                          />
                        )
                      })}
                    </span>
                  )}

                  {dayEvs.length > 0 && (
                    <span className="mt-1.5 hidden w-full flex-col gap-0.5 sm:flex" aria-hidden>
                      {dayEvs.slice(0, 2).map((ev) => {
                        const sc = venueScale(ev.place)
                        return (
                          <span
                            key={ev.url}
                            className={`truncate rounded px-1 py-0.5 text-[10px] leading-tight ${
                              sc === 'large'
                                ? 'bg-sign text-white'
                                : sc === 'mid'
                                  ? 'bg-park/15 font-medium text-park'
                                  : 'bg-sunk text-ink-2'
                            }`}
                          >
                            {ev.title.replace(/^\[[^\]]+\]\s*/, '')}
                          </span>
                        )
                      })}
                      {dayEvs.length > 2 && (
                        <span className="px-0.5 text-[10px] text-ink-3">+{dayEvs.length - 2}</span>
                      )}
                    </span>
                  )}
                </button>
              )
            })}
          </div>

          <div className="mt-4 border-t border-line pt-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <p className="text-[15px] font-semibold text-ink">
                  {selectedInfo.text} ({selectedInfo.wd})
                </p>
                {selectedHoliday && (
                  <span className="rounded bg-lv3/15 px-2 py-0.5 text-[12px] font-medium text-lv3">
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
                  className="rounded-lg bg-park px-3 py-1.5 text-[13px] font-medium text-white transition-opacity hover:opacity-90"
                >
                  {t.goForecastBtn}
                </button>
              )}
            </div>

            {selectedEvents.length > 0 && (
              <ul className="mt-3 flex flex-col divide-y divide-line">
                {selectedEvents.map((ev) => {
                  const sc = venueScale(ev.place)
                  const badge = scaleBadge(lang, sc)
                  const dayTimes = ev.starts?.[selectedDay]
                  const timeLabel = dayTimes?.length
                    ? `${dayTimes.map((x) => formatTimeHM(lang, x)).join(', ')}${t.calStartSuffix}`
                    : ev.time
                  return (
                    <li key={ev.url} className="flex items-center justify-between gap-3 py-2.5">
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-[14px] font-medium text-ink">{ev.title}</p>
                        <p className="mt-0.5 flex flex-wrap items-center gap-x-2 text-[12px] text-ink-2">
                          <span>{translatePlace(lang, ev.place)}</span>
                          {badge && (
                            <span
                              className={`rounded px-1.5 text-[11px] font-medium ${
                                sc === 'large' ? 'bg-sign text-white' : 'bg-sunk text-ink-2'
                              }`}
                            >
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
                        className="shrink-0 rounded-md px-2 py-1 text-[12px] text-ink-3 transition-colors hover:bg-sunk hover:text-ink"
                      >
                        {t.detailLink}
                      </a>
                    </li>
                  )
                })}
              </ul>
            )}
          </div>
        </Card>
      )}

      <p className="mt-2 text-[12px] text-ink-3">{t.schedSource}</p>
    </section>
  )
}
