import { T, datasetsText, fmtNum, useLang } from '../lib/i18n'
import type { SiteData } from '../lib/model'
import { Card, SectionHead } from './ui'

export function DataMethod({ site }: { site: SiteData }) {
  const { lang } = useLang()
  const t = T[lang]
  const s = site.source
  const datasets = datasetsText(lang)
  const sampledLabel = s.sampledMonths
    .map((m) => (lang === 'ko' ? `${m}월` : lang === 'en' ? String(m) : `${m}月`))
    .join(lang === 'en' ? ', ' : '·')

  return (
    <section aria-labelledby="method" className="pt-20 sm:pt-28">
      <SectionHead id="method" title={t.methodTitle} />

      <div className="grid gap-4 lg:grid-cols-2">
        <Card className="p-6">
          <p className="text-[15px] font-medium">{t.methodSources}</p>
          <ul className="mt-4 flex flex-col">
            {datasets.map((d) => (
              <li key={d.href} className="border-t border-line py-3 first:border-t-0">
                <a href={d.href} target="_blank" rel="noreferrer" className="text-[14px] text-ink underline decoration-line-strong underline-offset-4 hover:decoration-ink">
                  {d.org} · {d.name}
                </a>
                <p className="mt-1 text-[13px] text-ink-2">{d.role}</p>
              </li>
            ))}
          </ul>
        </Card>

        <Card className="p-6">
          <p className="text-[15px] font-medium">{t.methodHow}</p>
          <ol className="mt-4 flex flex-col gap-3 text-[14px] leading-relaxed text-ink-2">
            {t.steps.map((step, i) => (
              <li key={i}>
                <span className="text-ink">{i + 1}.</span> {step}
              </li>
            ))}
          </ol>
          {site.validation && (
            <div className="mt-5 rounded-xl bg-sunk p-4 text-[13px] leading-relaxed text-ink-2">
              <p className="font-medium text-ink">{t.valTitle(site.validation.days, fmtNum(lang, site.validation.hours))}</p>
              <div className="mt-2 grid grid-cols-3 gap-3">
                <div>
                  <p className="text-[11px] text-ink-3">{t.valWithin1}</p>
                  <p className="num text-[17px] font-semibold text-park">{Math.round(site.validation.full.withinOneLevel * 100)}%</p>
                </div>
                <div>
                  <p className="text-[11px] text-ink-3">{t.valExact}</p>
                  <p className="num text-[17px] font-semibold text-ink">{Math.round(site.validation.full.exactLevel * 100)}%</p>
                </div>
                <div>
                  <p className="text-[11px] text-ink-3">{t.valMedApe}</p>
                  <p className="num text-[17px] font-semibold text-ink">{(site.validation.full.medApe * 100).toFixed(1)}%</p>
                </div>
              </div>
              <p className="mt-2 text-[12px] text-ink-3">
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
          <dl className="mt-6 grid grid-cols-3 gap-4 border-t border-line pt-4">
            <div>
              <dt className="text-[12px] text-ink-3">{t.statRows}</dt>
              <dd className="num mt-1 text-[18px] font-medium">{fmtNum(lang, s.rows)}</dd>
            </div>
            <div>
              <dt className="text-[12px] text-ink-3">{t.statDays}</dt>
              <dd className="num mt-1 text-[18px] font-medium">{t.statDaysUnit(s.days)}</dd>
            </div>
            <div>
              <dt className="text-[12px] text-ink-3">{t.statPeriod}</dt>
              <dd className="num mt-1 text-[14px] font-medium">
                {s.from.slice(2).replace(/-/g, '.')}–{s.to.slice(5).replace(/-/g, '.')}
              </dd>
            </div>
          </dl>
          {!s.complete ? (
            <p className="mt-4 rounded-lg bg-sunk px-3 py-2 text-[13px] text-ink-2">{t.caveatIncomplete}</p>
          ) : (
            s.sampledMonths.length > 0 && (
              <p className="mt-4 rounded-lg bg-sunk px-3 py-2 text-[13px] leading-relaxed text-ink-2">
                {t.caveatSampled(sampledLabel)}
              </p>
            )
          )}
        </Card>
      </div>
    </section>
  )
}
