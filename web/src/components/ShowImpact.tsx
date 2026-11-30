import { T, fmtNum, formatMd, useLang } from '../lib/i18n'
import { formatPct, type SiteData } from '../lib/model'
import { Card, NumberRoll, SectionHead } from './ui'

export function ShowImpact({ site }: { site: SiteData }) {
  const { lang } = useLang()
  const t = T[lang]
  const fx = site.showEffect
  const top = fx.shows.filter((s) => s.uplift !== null).slice(0, 8)
  const max = Math.max(...top.map((s) => s.uplift ?? 0))
  if (fx.meanUplift === null || top.length === 0) return null

  return (
    <section aria-labelledby="shows" className="pt-20 sm:pt-28">
      <SectionHead id="shows" title={t.showsTitle}>
        {t.showsDesc(fmtNum(lang, fx.showCount))}
      </SectionHead>

      <div className="grid items-start gap-4 lg:grid-cols-[1fr_1.6fr]">
        <Card className="flex flex-col gap-8 p-6 lg:sticky lg:top-20">
          <div>
            <p className="text-[14px] text-ink-3">{t.showsCardLabel}</p>
            <p className="mt-2 text-[56px] font-semibold leading-none tracking-[-0.03em] text-park">
              <NumberRoll value={Math.round(fx.meanUplift * 100)} format={(n) => `+${n}%`} />
            </p>
            <p className="mt-3 text-[15px] text-ink-2">{t.showsCardSub}</p>
          </div>
          <p className="text-[13px] leading-relaxed text-ink-3">{t.showsCardFoot(fmtNum(lang, fx.hours))}</p>
        </Card>

        <Card className="p-4 sm:p-6">
          <p className="text-[15px] font-medium">{t.showsRankTitle}</p>
          <ol className="mt-4 flex flex-col">
            {top.map((s) => (
              <li key={s.name + s.dates[0]} className="grid grid-cols-[1fr_64px] items-center gap-4 border-t border-line py-3 first:border-t-0">
                <span className="min-w-0">
                  <span className="flex min-w-0 items-baseline gap-2 text-[14px]" title={[s.name, ...s.with].join(' / ')}>
                    <span className="truncate text-ink">{s.name}</span>
                    {s.with.length > 0 && <span className="shrink-0 text-[12px] text-ink-3">{t.showsAndOthers(s.with.length)}</span>}
                  </span>
                  <span className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1">
                    <span className="h-1 min-w-[48px] flex-1 rounded-full bg-sunk">
                      <span className="block h-full rounded-full bg-lv2" style={{ width: `${((s.uplift ?? 0) / max) * 100}%` }} />
                    </span>
                    <span className="num text-[12px] text-ink-3">
                      {s.dates.map((iso) => formatMd(lang, new Date(`${iso}T00:00:00`))).join(', ')} · {t.showsAud(fmtNum(lang, s.audience))}
                    </span>
                  </span>
                </span>
                <span className="num text-right text-[15px] font-medium text-ink">{formatPct(s.uplift ?? 0)}</span>
              </li>
            ))}
          </ol>
        </Card>
      </div>
    </section>
  )
}
