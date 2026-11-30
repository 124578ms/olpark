import { motion } from 'motion/react'
import { useEffect, useRef, useState } from 'react'
import { T, formatHour, formatShortHour, levelLabelCompact, useLang } from '../lib/i18n'
import { LEVEL_COLOR, OPEN_FROM, OPEN_TO, levelOf, type Level, type SiteData } from '../lib/model'

type Props = {
  site: SiteData
  values: number[]
  hour: number
  onHour: (h: number) => void
  nowHour: number | null
  withShow: boolean
  animKey: string
  rainHours: number[]
  /** 시각별 강수확률 (없으면 null) */
  pops: (number | null)[]
  /** 공연 구간 [시작, 끝] 시와 이름표 */
  showRange: [number, number] | null
  showLabel: string
}

const PAD_L = 4
const PAD_T = 40
const PAD_B = 28

/** 컨테이너 실제 폭으로 그려서 글자가 작아지지 않게 한다 */
function useWidth() {
  const ref = useRef<HTMLDivElement>(null)
  const [w, setW] = useState(720)
  useEffect(() => {
    const el = ref.current
    if (!el) return
    const ro = new ResizeObserver(([e]) => e.contentRect.width > 0 && setW(Math.round(e.contentRect.width)))
    ro.observe(el)
    return () => ro.disconnect()
  }, [])
  return [ref, w] as const
}

export function ForecastChart({ site, values, hour, onHour, nowHour, withShow, animKey, rainHours, pops, showRange, showLabel }: Props) {
  const { lang } = useLang()
  const t = T[lang]
  const [wrapRef, W] = useWidth()
  const narrow = W < 480
  const H = narrow ? 220 : 256
  const PAD_R = lang === 'ko' ? (narrow ? 60 : 64) : narrow ? 70 : 78
  const hours = Array.from({ length: OPEN_TO - OPEN_FROM + 1 }, (_, i) => OPEN_FROM + i)
  const max = Math.max(site.thresholds[2], ...hours.map((h) => values[h])) * (rainHours.length ? 1.25 : 1.08)
  const plotW = W - PAD_L - PAD_R
  const plotH = H - PAD_T - PAD_B
  const step = plotW / hours.length
  const barW = Math.min(36, step * (narrow ? 0.72 : 0.68))
  const x = (h: number) => PAD_L + (h - OPEN_FROM) * step + (step - barW) / 2
  const y = (v: number) => PAD_T + plotH - (v / max) * plotH

  const showStart = showRange ? x(Math.max(OPEN_FROM, showRange[0])) : 0
  const showEnd = showRange ? x(Math.min(OPEN_TO, showRange[1])) + barW : 0

  return (
    <div className="relative" ref={wrapRef}>
      <svg
        viewBox={`0 0 ${W} ${H}`}
        className="block h-auto w-full select-none"
        role="img"
        aria-label={t.chartAria}
      >
        {/* 등급 기준선 */}
        {site.thresholds.map((th, i) => (
          <g key={th}>
            <line x1={PAD_L} x2={W - PAD_R + 8} y1={y(th)} y2={y(th)} stroke="rgb(0 0 0 / 0.08)" strokeDasharray="3 4" />
            <text x={W - PAD_R + 12} y={y(th) + 4} fontSize={narrow ? '10.5' : '11.5'} fill="var(--color-ink-3)">
              {levelLabelCompact(lang, (i + 1) as Level, narrow)}
            </text>
          </g>
        ))}
        <line x1={PAD_L} x2={W - PAD_R + 8} y1={PAD_T + plotH} y2={PAD_T + plotH} stroke="rgb(0 0 0 / 0.12)" />

        {/* 공연 가정 구간 */}
        {withShow && showRange && (
          <g>
            <path
              d={`M${showStart} ${PAD_T - 6} V${PAD_T - 12} H${showEnd} V${PAD_T - 6}`}
              fill="none"
              stroke="var(--color-park)"
              strokeWidth="1.25"
            />
            <text x={(showStart + showEnd) / 2} y={PAD_T - 17} textAnchor="middle" fontSize="12" fontWeight="600" fill="var(--color-park)">
              {showLabel}
            </text>
          </g>
        )}

        {/* 비·눈 예보 시각: 칸 전체를 옅은 파랑으로 */}
        {hours
          .filter((h) => rainHours.includes(h))
          .map((h) => (
            <rect
              key={`rainband-${h}`}
              x={x(h) - (step - barW) / 2}
              y={PAD_T - 4}
              width={step}
              height={plotH + 4}
              fill="var(--color-rain-soft)"
              pointerEvents="none"
            />
          ))}

        {/* 막대 */}
        {hours.map((h, i) => {
          const v = values[h]
          const lv = levelOf(site, v)
          const top = y(v)
          const selected = h === hour
          return (
            <g key={`${animKey}-${h}`} onClick={() => onHour(h)} className="cursor-pointer">
              <rect x={x(h) - (step - barW) / 2} y={PAD_T} width={step} height={plotH} fill="transparent" />
              <motion.rect
                x={x(h)}
                width={barW}
                rx={5}
                fill={LEVEL_COLOR[lv]}
                initial={{ y: PAD_T + plotH, height: 0 }}
                animate={{ y: top, height: PAD_T + plotH - top }}
                transition={{ duration: 0.55, delay: i * 0.016, ease: [0.22, 1, 0.36, 1] }}
              />
              {selected && (
                <g>
                  <rect
                    x={x(h) - 2.5}
                    y={top - 2.5}
                    width={barW + 5}
                    height={PAD_T + plotH - top + 2.5}
                    rx={7}
                    fill="none"
                    stroke="#191918"
                    strokeWidth="2"
                  />
                  <circle cx={x(h) + barW / 2} cy={Math.max(PAD_T - 6, top - 8)} r={3} fill="#191918" />
                </g>
              )}
            </g>
          )
        })}

        {/* 비·눈 예보 시각: 막대 위 물방울과 강수확률 */}
        {hours
          .filter((h) => rainHours.includes(h))
          .map((h) => {
            const cx = x(h) + barW / 2
            const top = y(values[h])
            const pop = pops[h]
            return (
              <g key={`rain-${h}`} pointerEvents="none" aria-hidden>
                <path
                  transform={`translate(${cx} ${top - 13}) scale(${narrow ? 1.25 : 1.5})`}
                  d="M0 -6.5 C 2.6 -3 4.6 -0.4 4.6 1.6 A 4.6 4.6 0 0 1 -4.6 1.6 C -4.6 -0.4 -2.6 -3 0 -6.5 Z"
                  fill="var(--color-rain)"
                />
                {!narrow && pop !== null && (
                  <text x={cx} y={top - 28} textAnchor="middle" fontSize="11" fontWeight="600" fill="var(--color-rain)" className="num">
                    {pop}%
                  </text>
                )}
              </g>
            )
          })}

        {/* 지금: Notion Calendar 현재 시각 코럴 레드 포인트 */}
        {nowHour !== null && nowHour >= OPEN_FROM && nowHour <= OPEN_TO && (
          <g pointerEvents="none">
            <circle cx={x(nowHour) + barW / 2} cy={PAD_T + plotH + 7} r={3.5} fill="#eb5757" />
            <text x={x(nowHour) + barW / 2} y={H - 5} textAnchor="middle" fontSize="11" fontWeight="700" fill="#eb5757">
              {t.chartNow}
            </text>
          </g>
        )}

        {/* 시간 축 */}
        {hours
          .filter((h) => h % (narrow ? 6 : 3) === 0 && (nowHour === null || Math.abs(h - nowHour) > 1))
          .map((h) => (
            <text key={h} x={x(h) + barW / 2} y={H - 5} textAnchor="middle" fontSize="11" fill="var(--color-ink-3)" className="num">
              {formatShortHour(lang, h)}
            </text>
          ))}
      </svg>

      {/* 키보드 접근용 시간 선택 */}
      <label className="sr-only" htmlFor="hour-select">
        {t.hourSelectLabel}
      </label>
      <select
        id="hour-select"
        className="sr-only"
        value={hour}
        onChange={(e) => onHour(Number(e.target.value))}
      >
        {hours.map((h) => (
          <option key={h} value={h}>
            {formatHour(lang, h)}
          </option>
        ))}
      </select>
    </div>
  )
}
