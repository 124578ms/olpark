import { animate, useInView, useMotionValue, useTransform, motion } from 'motion/react'
import { useEffect, useRef, type ReactNode } from 'react'
import { gateName, levelLabel, useLang } from '../lib/i18n'
import type { Level } from '../lib/model'

/** 올림픽공원 딥그린(#1b6b4b) 날짜 엠블럼 */
export function OlparkLogo({ day }: { day: number }) {
  return (
    <span
      className="num inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-[8px] bg-[#1b6b4b] text-[13px] font-bold tracking-tight text-white shadow-xs"
      aria-hidden
    >
      {day}
    </span>
  )
}

/** 출입문 추천 배지 — 기본 딥그린 */
export function GateChip({ gate, size = 'md' }: { gate: string; size?: 'sm' | 'md' }) {
  const { lang } = useLang()
  const label = gateName(lang, gate)
  const s = size === 'sm' ? 'h-6 px-2.5 text-[12px]' : 'h-7 px-3 text-[13px]'
  return (
    <span
      className={`inline-flex items-center gap-1.5 whitespace-nowrap rounded-[8px] bg-[#1b6b4b] font-semibold text-white ${s}`}
      aria-label={label}
    >
      <svg width="10" height="10" viewBox="0 0 10 10" aria-hidden className="shrink-0 opacity-85">
        <path d="M1 9V4.5L5 1l4 3.5V9" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinejoin="round" />
      </svg>
      {label}
    </span>
  )
}

const BADGE_TONE: Record<Level, string> = {
  0: 'bg-[#e8f5ee] text-[#1b6b4b]',
  1: 'bg-[#e8f5ee] text-[#1b6b4b]',
  2: 'bg-[#fef3c7] text-[#b45309]',
  3: 'bg-[#fee2e2] text-[#d92d3a]',
}

/** 토스 파스텔 혼잡 상태 배지 */
export function LevelBadge({ level }: { level: Level }) {
  const { lang } = useLang()
  return (
    <span
      className={`inline-flex h-7 items-center whitespace-nowrap rounded-[8px] px-2.5 text-[13px] font-semibold ${BADGE_TONE[level]}`}
    >
      {levelLabel(lang, level)}
    </span>
  )
}

/** 숫자가 한 번 굴러 올라가는 효과 */
export function NumberRoll({ value, format }: { value: number; format: (n: number) => string }) {
  const ref = useRef<HTMLSpanElement>(null)
  const inView = useInView(ref, { once: true })
  const mv = useMotionValue(0)
  const text = useTransform(mv, (v) => format(Math.round(v)))
  useEffect(() => {
    if (!inView) return
    const c = animate(mv, value, { duration: 0.75, ease: [0.22, 1, 0.36, 1] })
    return () => c.stop()
  }, [inView, value, mv])
  return (
    <motion.span ref={ref} className="num">
      {text}
    </motion.span>
  )
}

/** 토스 위젯 카드 좌측 정렬 헤더 */
export function WidgetHead({
  id,
  title,
  subtitle,
  right,
}: {
  id?: string
  title: string
  subtitle?: ReactNode
  right?: ReactNode
}) {
  return (
    <div className="flex flex-wrap items-start justify-between gap-3">
      <div className="min-w-[min(100%,12rem)] flex-1">
        <h2 id={id} className="text-[18px] font-bold leading-snug tracking-[-0.02em] text-ink sm:text-[19px]">
          {title}
        </h2>
        {subtitle && <p className="mt-0.5 text-[13px] text-ink-3">{subtitle}</p>}
      </div>
      {right && <div className="max-w-full shrink-0">{right}</div>}
    </div>
  )
}

export function Card({ children, className = '' }: { children: ReactNode; className?: string }) {
  return <div className={`toss-card min-w-0 ${className}`}>{children}</div>
}
