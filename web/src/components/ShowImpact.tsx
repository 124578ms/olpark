import { T, fmtNum, formatMd, useLang } from '../lib/i18n'
import { formatPct, type SiteData } from '../lib/model'
import { Card, NumberRoll, WidgetHead } from './ui'

/** Row 3 우측 위젯: 2025년 공연일 혼잡 영향 요약 */
export function ShowImpact({ site }: { site: SiteData }) {
  const { lang } = useLang()
  const t = T[lang]
  const fx = site.showEffect
  const top = fx.shows.filter((s) => s.uplift !== null).slice(0, 7)
  const max = Math.max(...top.map((s) => s.uplift ?? 0))
  if (fx.meanUplift === null || top.length === 0) return null

  return (
    <Card className="p-4 sm:p-6">
      <div id="shows">
        <WidgetHead title={t.showsTitle} subtitle={t.showsDesc(fmtNum(lang, fx.showCount))} />
      </div>

      {/* 딥그린 하이라이트 요약 카드 */}
      <div className="mt-4 rounded-[16px] bg-[#e8f5ee] p-4 sm:p-5">
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <div>
            <p className="text-[12.5px] font-semibold text-[#1b6b4b]">{t.showsCardLabel}</p>
            <p className="mt-1 text-[40px] font-bold leading-none tracking-[-0.03em] text-[#1b6b4b] sm:text-[46px]">
              <NumberRoll value={Math.round(fx.meanUplift * 100)} format={(n) => `+${n}%`} />
            </p>
          </div>
          <span className="rounded-[8px] bg-white/80 px-2.5 py-1 text-[12px] font-semibold text-[#1b6b4b]">
            {t.showsCardSub}
          </span>
        </div>
        <p className="mt-2.5 text-[12px] leading-relaxed text-[#1b6b4b]/85">{t.showsCardFoot(fmtNum(lang, fx.hours))}</p>
      </div>

      {/* TOP 공연 랭킹 */}
      <p className="mt-5 text-[14px] font-bold text-ink">{t.showsRankTitle}</p>
      <ol className="mt-2 flex flex-col">
        {top.map((s, idx) => (
          <li
            key={s.name + s.dates[0]}
            className="grid grid-cols-[1fr_60px] items-center gap-3 border-t border-line py-2.5 first:border-t-0"
          >
            <span className="min-w-0">
              <span className="flex min-w-0 items-baseline gap-1.5 text-[13.5px]" title={[s.name, ...s.with].join(' / ')}>
                <span className="truncate font-semibold text-ink">{s.name}</span>
                {s.with.length > 0 && <span className="shrink-0 text-[11.5px] text-ink-3">{t.showsAndOthers(s.with.length)}</span>}
              </span>
              <span className="mt-1.5 flex flex-wrap items-center gap-x-2.5 gap-y-1">
                <span className="h-1.5 min-w-[48px] flex-1 rounded-full bg-[#f2f4f6]">
                  <span
                    className="block h-full rounded-full"
                    style={{
                      width: `${((s.uplift ?? 0) / max) * 100}%`,
                      backgroundColor: idx < 2 ? '#1b6b4b' : '#34a874',
                    }}
                  />
                </span>
                <span className="num text-[11.5px] text-ink-3">
                  {s.dates.map((iso) => formatMd(lang, new Date(`${iso}T00:00:00`))).join(', ')} · {t.showsAud(fmtNum(lang, s.audience))}
                </span>
              </span>
            </span>
            <span className="num text-right text-[14px] font-bold text-ink">{formatPct(s.uplift ?? 0)}</span>
          </li>
        ))}
      </ol>
    </Card>
  )
}
