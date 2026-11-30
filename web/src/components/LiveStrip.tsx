import { T, fmtNum, formatClock, translatePeopleLevel, useLang } from '../lib/i18n'
import { isLiveStale, type Live } from '../lib/live'

/** 지금 상황: 실시간 주차 · 공원 안 인구 · 갱신 시각 */
export function LiveStrip({ live, now }: { live: Live; now: Date }) {
  const { lang } = useLang()
  const t = T[lang]
  const items: { label: string; value: string; note?: string }[] = []
  if (live.parking) {
    items.push({
      label: t.liveParking,
      value: t.carUnit ? `${fmtNum(lang, live.parking.sum)}${lang === 'en' ? ' ' : ''}${t.carUnit}` : fmtNum(lang, live.parking.sum),
    })
  }
  if (live.people) {
    items.push({
      label: t.livePeople,
      value: `${fmtNum(lang, live.people.min)}–${fmtNum(lang, live.people.max)}${t.peopleUnit}`,
      note: translatePeopleLevel(lang, live.people.level),
    })
  }
  if (items.length === 0) return null
  const stale = isLiveStale(live, now)
  const md = `${Number(live.updatedAt.slice(5, 7))}.${Number(live.updatedAt.slice(8, 10))} `

  return (
    <div className="mt-6 flex flex-wrap items-stretch gap-x-6 gap-y-4 rounded-xl border border-line bg-surface px-4 py-3 sm:px-5">
      {items.map((it, i) => (
        <div key={it.label} className={`flex flex-col gap-1 ${i > 0 ? 'sm:border-l sm:border-line sm:pl-6' : ''}`}>
          <span className="text-[13px] text-ink-3">{it.label}</span>
          <span className="flex items-baseline gap-2">
            <span className="num text-[20px] font-semibold tracking-[-0.01em]">{it.value}</span>
            {it.note && <span className="text-[13px] font-medium text-park">{it.note}</span>}
          </span>
        </div>
      ))}
      <p className="flex w-full items-end text-[12px] text-ink-3 sm:ml-auto sm:w-auto">
        {t.asOf(`${stale ? md : ''}${formatClock(lang, live.updatedAt)}`)}
      </p>
    </div>
  )
}
