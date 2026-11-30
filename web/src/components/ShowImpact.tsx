import { T, fmtNum, formatMd, useLang } from '../lib/i18n'
import { formatPct, type SiteData } from '../lib/model'
import { BentoBox, BentoHeader, NumberRoll, SectionHead } from './ui'

export function ShowImpact({ site }: { site: SiteData }) {
  const { lang } = useLang()
  const t = T[lang]
  const fx = site.showEffect
  const top = fx.shows.filter((s) => s.uplift !== null).slice(0, 8)
  const max = Math.max(...top.map((s) => s.uplift ?? 0))
  if (fx.meanUplift === null || top.length === 0) return null

  return (
    <section aria-labelledby="shows" className="pt-24 sm:pt-32">
      <SectionHead id="shows" title={t.showsTitle}>
        {t.showsDesc(fmtNum(lang, fx.showCount))}
      </SectionHead>

      <div className="grid items-stretch gap-5 lg:grid-cols-[1fr_1.45fr]">
        <BentoBox className="flex flex-col justify-between">
          <BentoHeader
            icon={
              <svg viewBox="0 0 20 20" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="1.8">
                <path d="M3 14.5l4.5-4.5 3.5 3.5L17 7.5M13 7.5h4v4" strokeLinecap="round" strokeLinejoin="round" />
              </svg>
            }
            title={t.showsCardLabel}
            desc={t.showsCardSub}
          />

          <div className="notion-card rounded-[12px] bg-white p-6">
            <p className="text-[52px] font-bold leading-none tracking-[-0.03em] text-ink sm:text-[60px]">
              <NumberRoll value={Math.round(fx.meanUplift * 100)} format={(n) => `+${n}%`} />
            </p>
            <div className="mt-4 h-2 w-full overflow-hidden rounded-full bg-sunk">
              <div className="h-full w-3/4 rounded-full bg-[#0075de]" />
            </div>
            <p className="mt-4 text-[13px] leading-relaxed text-ink-3">{t.showsCardFoot(fmtNum(lang, fx.hours))}</p>
          </div>
        </BentoBox>

        <BentoBox>
          <BentoHeader
            icon={
              <svg viewBox="0 0 20 20" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="1.8">
                <path d="M4 16V9M10 16V4M16 16v-5" strokeLinecap="round" />
              </svg>
            }
            title={t.showsRankTitle}
          />

          <div className="notion-card rounded-[12px] bg-white px-4 py-2 sm:px-5">
            <ol className="flex flex-col">
              {top.map((s, idx) => (
                <li
                  key={s.name + s.dates[0]}
                  className="grid grid-cols-[1fr_64px] items-center gap-4 border-t border-line py-3 first:border-t-0"
                >
                  <span className="min-w-0">
                    <span className="flex min-w-0 items-baseline gap-2 text-[14px]" title={[s.name, ...s.with].join(' / ')}>
                      <span className="truncate font-medium text-ink">{s.name}</span>
                      {s.with.length > 0 && <span className="shrink-0 text-[12px] text-ink-3">{t.showsAndOthers(s.with.length)}</span>}
                    </span>
                    <span className="mt-1.5 flex flex-wrap items-center gap-x-3 gap-y-1">
                      <span className="h-1.5 min-w-[48px] flex-1 rounded-full bg-sunk">
                        <span
                          className="block h-full rounded-full"
                          style={{
                            width: `${((s.uplift ?? 0) / max) * 100}%`,
                            backgroundColor: idx < 2 ? '#0075de' : '#7bc49d',
                          }}
                        />
                      </span>
                      <span className="num text-[12px] text-ink-3">
                        {s.dates.map((iso) => formatMd(lang, new Date(`${iso}T00:00:00`))).join(', ')} · {t.showsAud(fmtNum(lang, s.audience))}
                      </span>
                    </span>
                  </span>
                  <span className="num text-right text-[15px] font-bold text-ink">{formatPct(s.uplift ?? 0)}</span>
                </li>
              ))}
            </ol>
          </div>
        </BentoBox>
      </div>
    </section>
  )
}
