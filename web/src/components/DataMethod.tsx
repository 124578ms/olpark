import { useState } from 'react'
import { T, datasetsText, fmtNum, useLang } from '../lib/i18n'
import type { SiteData } from '../lib/model'
import { Card } from './ui'

/** Row 4: 접기/펼치기 데이터·2025 백테스트 검증 배너 */
export function DataMethod({ site, defaultExpanded = false }: { site: SiteData; defaultExpanded?: boolean }) {
  const { lang } = useLang()
  const t = T[lang]
  const [expanded, setExpanded] = useState(defaultExpanded)
  const s = site.source
  const datasets = datasetsText(lang)
  const sampledLabel = s.sampledMonths
    .map((m) => (lang === 'ko' ? `${m}월` : lang === 'en' ? String(m) : `${m}月`))
    .join(lang === 'en' ? ', ' : '·')

  return (
    <Card className="p-4 sm:p-5">
      <div id="method">
        <button
          type="button"
          onClick={() => setExpanded(!expanded)}
          aria-expanded={expanded}
          className="flex w-full flex-col gap-3 text-left lg:flex-row lg:items-center lg:justify-between"
        >
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <span className="rounded-[6px] bg-[#e8f5ee] px-2 py-0.5 text-[11.5px] font-bold text-[#1b6b4b]">
                공공데이터 {datasets.length}종 · {site.validation ? `${site.validation.days}일 백테스트` : '2025년 실측 기반'}
              </span>
              <span className="text-[12px] text-ink-3">
                {fmtNum(lang, s.rows)}건 · {s.from.slice(2).replace(/-/g, '.')}–{s.to.slice(5).replace(/-/g, '.')}
              </span>
            </div>
            <h2 className="mt-1 text-[16px] font-bold tracking-[-0.015em] text-ink sm:text-[17px]">
              {t.methodTitle} &amp; 2025년 정확도 검증
            </h2>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {site.validation && (
              <div className="flex flex-wrap items-center gap-1.5">
                <span className="num rounded-[8px] bg-[#f2f4f6] px-2.5 py-1 text-[12px] font-semibold text-[#1b6b4b]">
                  {t.valWithin1} {Math.round(site.validation.full.withinOneLevel * 100)}%
                </span>
                <span className="num rounded-[8px] bg-[#f2f4f6] px-2.5 py-1 text-[12px] font-semibold text-ink">
                  {t.valExact} {Math.round(site.validation.full.exactLevel * 100)}%
                </span>
                <span className="num rounded-[8px] bg-[#f2f4f6] px-2.5 py-1 text-[12px] font-semibold text-ink-2">
                  {t.valMedApe} {(site.validation.full.medApe * 100).toFixed(1)}%
                </span>
              </div>
            )}
            <span className="inline-flex items-center gap-1 rounded-[10px] bg-ink px-3 py-1.5 text-[12px] font-semibold text-white">
              {expanded ? '접기 ⌃' : '상세 보기 ⌄'}
            </span>
          </div>
        </button>

        {expanded && (
          <div className="mt-5 grid gap-6 border-t border-line pt-5 lg:grid-cols-2">
            <div>
              <p className="text-[14px] font-bold text-ink">{t.methodSources}</p>
              <ul className="mt-3 flex flex-col">
                {datasets.map((d) => (
                  <li key={d.href} className="border-t border-line py-2.5 first:border-t-0">
                    <a
                      href={d.href}
                      target="_blank"
                      rel="noreferrer"
                      className="text-[13.5px] font-semibold text-ink underline decoration-black/20 underline-offset-4 transition-colors hover:text-[#1b6b4b] hover:decoration-[#1b6b4b]"
                    >
                      {d.org} · {d.name}
                    </a>
                    <p className="mt-0.5 text-[12.5px] text-ink-2">{d.role}</p>
                  </li>
                ))}
              </ul>
            </div>

            <div className="flex flex-col justify-between gap-4">
              <div>
                <p className="text-[14px] font-bold text-ink">{t.methodHow}</p>
                <ol className="mt-3 flex flex-col gap-2.5 text-[13px] leading-relaxed text-ink-2">
                  {t.steps.map((step, i) => (
                    <li key={i} className="flex gap-2.5">
                      <span className="num inline-flex h-5 w-5 shrink-0 items-center justify-center rounded-[6px] bg-[#f2f4f6] text-[11px] font-bold text-ink">
                        {i + 1}
                      </span>
                      <span>{step}</span>
                    </li>
                  ))}
                </ol>
                <p className="mt-3 text-[12px] leading-relaxed text-ink-2">
                  {{
                    ko: '안내 화면의 ‘주차 예상’은 관측 출입문의 과거 이용 비중으로 전체 주차 대수를 환산한 추정 등급입니다. 공원 혼잡도는 서울시가 제공한 등급을 표시합니다.',
                    en: 'The guide’s parking status estimates total occupancy from the observed gates’ historical shares. Park crowd status uses Seoul’s published classification.',
                    ja: '案内画面の駐車予測は、観測ゲートの過去の利用割合から全体の駐車台数を推定した等級です。園内の混雑度はソウル市の公表値です。',
                    zh: '指南中的停车状态根据观测入口的历史使用占比估算整体停车数量。园内拥挤状态采用首尔市公布的等级。',
                  }[lang]}
                </p>
              </div>

              {site.validation && (
                <div className="rounded-[14px] bg-[#f2f4f6] p-4 text-[12.5px] leading-relaxed text-ink-2">
                  <p className="font-bold text-ink">{t.valTitle(site.validation.days, fmtNum(lang, site.validation.hours))}</p>
                  <p className="mt-1.5 text-[12px] text-ink-2">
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

              <div className="rounded-[14px] border border-line bg-[#fafbfc] p-4">
                <dl className="grid grid-cols-3 gap-4">
                  <div>
                    <dt className="text-[11.5px] text-ink-3">{t.statRows}</dt>
                    <dd className="num mt-0.5 text-[16px] font-bold text-ink">{fmtNum(lang, s.rows)}</dd>
                  </div>
                  <div>
                    <dt className="text-[11.5px] text-ink-3">{t.statDays}</dt>
                    <dd className="num mt-0.5 text-[16px] font-bold text-ink">{t.statDaysUnit(s.days)}</dd>
                  </div>
                  <div>
                    <dt className="text-[11.5px] text-ink-3">{t.statPeriod}</dt>
                    <dd className="num mt-0.5 text-[13.5px] font-semibold text-ink">
                      {s.from.slice(2).replace(/-/g, '.')}–{s.to.slice(5).replace(/-/g, '.')}
                    </dd>
                  </div>
                </dl>
                {!s.complete ? (
                  <p className="mt-3 rounded-[8px] bg-[#f2f4f6] px-3 py-2 text-[12px] text-ink-2">{t.caveatIncomplete}</p>
                ) : (
                  s.sampledMonths.length > 0 && (
                    <p className="mt-3 rounded-[8px] bg-[#f2f4f6] px-3 py-2 text-[12px] leading-relaxed text-ink-2">
                      {t.caveatSampled(sampledLabel)}
                    </p>
                  )
                )}
              </div>
            </div>
          </div>
        )}
      </div>
    </Card>
  )
}
