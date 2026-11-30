import { T, datasetsText, fmtNum, useLang } from '../lib/i18n'
import type { SiteData } from '../lib/model'
import { BentoBox, BentoHeader, SectionHead } from './ui'

export function DataMethod({ site }: { site: SiteData }) {
  const { lang } = useLang()
  const t = T[lang]
  const s = site.source
  const datasets = datasetsText(lang)
  const sampledLabel = s.sampledMonths
    .map((m) => (lang === 'ko' ? `${m}월` : lang === 'en' ? String(m) : `${m}月`))
    .join(lang === 'en' ? ', ' : '·')

  return (
    <section aria-labelledby="method" className="pt-24 sm:pt-32">
      <SectionHead id="method" title={t.methodTitle} />

      <div className="grid gap-5 lg:grid-cols-2">
        <BentoBox>
          <BentoHeader
            icon={
              <svg viewBox="0 0 20 20" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="1.8">
                <ellipse cx="10" cy="5" rx="6.5" ry="2.5" />
                <path d="M3.5 5v10c0 1.4 2.9 2.5 6.5 2.5s6.5-1.1 6.5-2.5V5M3.5 10c0 1.4 2.9 2.5 6.5 2.5s6.5-1.1 6.5-2.5" />
              </svg>
            }
            title={t.methodSources}
          />
          <div className="notion-card rounded-[12px] bg-white px-4 py-2 sm:px-5">
            <ul className="flex flex-col">
              {datasets.map((d) => (
                <li key={d.href} className="border-t border-line py-3 first:border-t-0">
                  <a
                    href={d.href}
                    target="_blank"
                    rel="noreferrer"
                    className="text-[14px] font-medium text-ink underline decoration-black/20 underline-offset-4 transition-colors hover:text-[#0075de] hover:decoration-[#0075de]"
                  >
                    {d.org} · {d.name}
                  </a>
                  <p className="mt-1 text-[13px] text-ink-2">{d.role}</p>
                </li>
              ))}
            </ul>
          </div>
        </BentoBox>

        <BentoBox className="flex flex-col justify-between">
          <div>
            <BentoHeader
              icon={
                <svg viewBox="0 0 20 20" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="1.8">
                  <circle cx="10" cy="10" r="7.5" />
                  <path d="M7 10.2l2 2 4-4.2" strokeLinecap="round" strokeLinejoin="round" />
                </svg>
              }
              title={t.methodHow}
            />
            <div className="notion-card rounded-[12px] bg-white p-4 sm:p-5">
              <ol className="flex flex-col gap-3 text-[13.5px] leading-relaxed text-ink-2">
                {t.steps.map((step, i) => (
                  <li key={i} className="flex gap-2.5">
                    <span className="num inline-flex h-5 w-5 shrink-0 items-center justify-center rounded-[5px] bg-sunk text-[11px] font-bold text-ink">
                      {i + 1}
                    </span>
                    <span>{step}</span>
                  </li>
                ))}
              </ol>
            </div>
          </div>

          <div className="mt-4 flex flex-col gap-4">
            {site.validation && (
              <div className="notion-card rounded-[12px] bg-white p-4 text-[13px] leading-relaxed text-ink-2">
                <p className="font-bold text-ink">{t.valTitle(site.validation.days, fmtNum(lang, site.validation.hours))}</p>
                <div className="mt-3 grid grid-cols-3 gap-3 rounded-[8px] bg-[#fbfbfa] p-3">
                  <div>
                    <p className="text-[11px] text-ink-3">{t.valWithin1}</p>
                    <p className="num mt-0.5 text-[18px] font-bold text-[#0075de]">{Math.round(site.validation.full.withinOneLevel * 100)}%</p>
                  </div>
                  <div>
                    <p className="text-[11px] text-ink-3">{t.valExact}</p>
                    <p className="num mt-0.5 text-[18px] font-bold text-ink">{Math.round(site.validation.full.exactLevel * 100)}%</p>
                  </div>
                  <div>
                    <p className="text-[11px] text-ink-3">{t.valMedApe}</p>
                    <p className="num mt-0.5 text-[18px] font-bold text-[#0f7b6c]">{(site.validation.full.medApe * 100).toFixed(1)}%</p>
                  </div>
                </div>
                <p className="mt-2.5 text-[12px] text-ink-3">
                  {t.valDetail(
                    site.validation.baseline.mae,
                    site.validation.full.mae,
                    site.validation.holiday.baselineMae,
                    site.validation.holiday.fullMae,
                    site.validation.showEvening.baselineMae,
                    site.validation.showEvening.fullMae,
                  )}
                </p>
              </div>
            )}

            <div className="notion-card rounded-[12px] bg-white p-4">
              <dl className="grid grid-cols-3 gap-4">
                <div>
                  <dt className="text-[12px] text-ink-3">{t.statRows}</dt>
                  <dd className="num mt-1 text-[17px] font-bold text-ink">{fmtNum(lang, s.rows)}</dd>
                </div>
                <div>
                  <dt className="text-[12px] text-ink-3">{t.statDays}</dt>
                  <dd className="num mt-1 text-[17px] font-bold text-ink">{t.statDaysUnit(s.days)}</dd>
                </div>
                <div>
                  <dt className="text-[12px] text-ink-3">{t.statPeriod}</dt>
                  <dd className="num mt-1 text-[14px] font-semibold text-ink">
                    {s.from.slice(2).replace(/-/g, '.')}–{s.to.slice(5).replace(/-/g, '.')}
                  </dd>
                </div>
              </dl>
              {!s.complete ? (
                <p className="mt-3 rounded-[8px] bg-sunk px-3 py-2 text-[12px] text-ink-2">{t.caveatIncomplete}</p>
              ) : (
                s.sampledMonths.length > 0 && (
                  <p className="mt-3 rounded-[8px] bg-sunk px-3 py-2 text-[12px] leading-relaxed text-ink-2">
                    {t.caveatSampled(sampledLabel)}
                  </p>
                )
              )}
            </div>
          </div>
        </BentoBox>
      </div>
    </section>
  )
}
