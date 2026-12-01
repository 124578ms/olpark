import { Home } from 'lucide-react'
import { animate, useInView, useMotionValue, useTransform, motion } from 'motion/react'
import { useEffect, useRef, type ReactNode } from 'react'
import { gateName, levelLabel, useLang } from '../lib/i18n'
import type { Level } from '../lib/model'

/** 올림픽공원 딥그린(#1b6b4b) 홈 아이콘 */
export function OlparkLogo(_props: { day?: number }) {
  return (
    <span
      className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-[10px] bg-[#1b6b4b] text-white shadow-xs"
      aria-hidden="true"
    >
      <Home size={16} strokeWidth={2.2} />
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

/** 숫자가 한 번 굴러 올라가는 효과 (초기 렌더 시에도 실제 값 유지) */
export function NumberRoll({ value, format }: { value: number; format: (n: number) => string }) {
  const ref = useRef<HTMLSpanElement>(null)
  const inView = useInView(ref, { once: true })
  const mv = useMotionValue(value)
  const text = useTransform(mv, (v) => format(Math.round(v)))
  const animatedRef = useRef(false)
  useEffect(() => {
    if (!inView || animatedRef.current) {
      mv.set(value)
      return
    }
    animatedRef.current = true
    mv.set(Math.round(value * 0.6))
    const c = animate(mv, value, { duration: 0.65, ease: [0.22, 1, 0.36, 1] })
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
