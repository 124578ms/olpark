import { T, fmtNum, formatClock, translatePeopleLevel, useLang } from '../lib/i18n'
import { isLiveStale, type Live } from '../lib/live'

/** Notion Calendar 상단 메뉴바 위젯 스타일의 실시간 현황 바 */
export function LiveStrip({ live, now }: { live: Live; now: Date }) {
  const { lang } = useLang()
  const t = T[lang]
  if (!live.parking && !live.people) return null
  const stale = isLiveStale(live, now)
  const md = `${Number(live.updatedAt.slice(5, 7))}.${Number(live.updatedAt.slice(8, 10))} `

  return (
    <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 text-[12px] text-ink-2">
      <span className="inline-flex items-center gap-1.5 font-medium text-ink">
        <span className="h-2 w-2 rounded-full bg-[#0f7b6c]" aria-hidden />
        {live.parking && (
          <span>
            {t.liveParking}{' '}
            <strong className="num font-semibold">
              {t.carUnit ? `${fmtNum(lang, live.parking.sum)}${t.carUnit}` : fmtNum(lang, live.parking.sum)}
            </strong>
          </span>
        )}
      </span>
      {live.parking && live.people && (
        <span className="text-ink-3" aria-hidden>
          ·
        </span>
      )}
      {live.people && (
        <span className="inline-flex items-center gap-1.5">
          <span>
            {t.livePeople}{' '}
            <strong className="num font-medium text-ink">
              {fmtNum(lang, live.people.min)}–{fmtNum(lang, live.people.max)}
              {t.peopleUnit}
            </strong>
          </span>
          <span className="rounded bg-[#e3f5ec] px-1.5 py-px text-[11px] font-semibold text-[#0f7b6c]">
            {translatePeopleLevel(lang, live.people.level)}
          </span>
        </span>
      )}
      <span className="text-[11px] text-ink-3">
        {t.asOf(`${stale ? md : ''}${formatClock(lang, live.updatedAt)}`)}
      </span>
    </div>
  )
}
