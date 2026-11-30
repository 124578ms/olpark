import { animate, useInView, useMotionValue, useTransform, motion } from 'motion/react'
import { useEffect, useRef, type ReactNode } from 'react'
import { gateName, levelLabel, useLang } from '../lib/i18n'
import type { Level } from '../lib/model'

/** Notion Calendar 스타일 겹친 캘린더 엠블럼 (실시간 날짜 숫자 표시) */
export function NotionCalendarLogo({ day, size = 'sm' }: { day: number; size?: 'sm' | 'lg' }) {
  const dim = size === 'lg' ? 68 : 26
  const rx = size === 'lg' ? 14 : 6
  return (
    <svg width={dim} height={dim} viewBox="0 0 64 64" fill="none" aria-hidden className="shrink-0">
      <rect x="11" y="6" width="46" height="46" rx={rx} fill="#ffffff" stroke="#191918" strokeWidth="3.5" />
      <rect x="6" y="12" width="46" height="46" rx={rx} fill="#191918" />
      <text
        x="29"
        y={size === 'lg' ? '44' : '45'}
        textAnchor="middle"
        fill="#ffffff"
        fontSize={size === 'lg' ? '26' : '27'}
        fontWeight="800"
        letterSpacing="-1"
      >
        {day}
      </text>
    </svg>
  )
}

export type StickerTone = 'blue' | 'yellow' | 'red' | 'purple' | 'teal' | 'orange'

const STICKER_STYLES: Record<StickerTone, { bg: string; bar: string; fg: string }> = {
  blue: { bg: '#e8f4fc', bar: '#2383e2', fg: '#1c6ec7' },
  yellow: { bg: '#fef6dc', bar: '#f5b800', fg: '#c99200' },
  red: { bg: '#fdeceb', bar: '#eb5757', fg: '#d94343' },
  purple: { bg: '#f3ecfd', bar: '#9b51e0', fg: '#7b36bd' },
  teal: { bg: '#e6f7f5', bar: '#00a896', fg: '#008778' },
  orange: { bg: '#fef0e4', bar: '#f27405', fg: '#d46200' },
}

/** Notion Calendar 레퍼런스의 왼쪽 굵은 세로 막대가 있는 파스텔 이벤트 스티커 */
export function NotionSticker({
  tone,
  children,
  className = '',
}: {
  tone: StickerTone
  children: ReactNode
  className?: string
}) {
  const s = STICKER_STYLES[tone]
  const pos = className.includes('absolute') || className.includes('fixed') ? '' : 'relative'
  return (
    <div
      className={`${pos} flex h-14 w-14 items-center justify-center overflow-hidden rounded-[10px] shadow-[0_4px_14px_rgb(0_0_0/0.06)] ${className}`}
      style={{ backgroundColor: s.bg, color: s.fg }}
      aria-hidden
    >
      <span className="absolute inset-y-0 left-0 w-[5px]" style={{ backgroundColor: s.bar }} />
      <span className="pl-1">{children}</span>
    </div>
  )
}

export function BentoBox({ children, className = '' }: { children: ReactNode; className?: string }) {
  return <div className={`rounded-[16px] bg-sunk p-4 sm:p-7 ${className}`}>{children}</div>
}

export function BentoHeader({ icon, title, desc }: { icon: ReactNode; title: string; desc?: ReactNode }) {
  return (
    <div className="mb-4 sm:mb-5">
      <div className="mb-2.5 inline-flex items-center text-park" aria-hidden>
        {icon}
      </div>
      <h3 className="text-[18px] font-bold leading-snug tracking-[-0.015em] text-ink">{title}</h3>
      {desc && <p className="mt-1 text-[14px] leading-relaxed text-ink-2 sm:text-[15px]">{desc}</p>}
    </div>
  )
}

/** Notion Black(#191918) 기반 출입문 칩 */
export function GateChip({ gate, size = 'md' }: { gate: string; size?: 'sm' | 'md' }) {
  const { lang } = useLang()
  const label = gateName(lang, gate)
  const s = size === 'sm' ? 'h-6 px-2.5 text-[12px]' : 'h-8 px-3 text-[14px]'
  return (
    <span
      className={`inline-flex items-center gap-1.5 whitespace-nowrap rounded-[6px] bg-sign font-semibold text-white ${s}`}
      aria-label={label}
    >
      <svg width="10" height="10" viewBox="0 0 10 10" aria-hidden className="shrink-0 opacity-75">
        <path d="M1 9V4.5L5 1l4 3.5V9" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinejoin="round" />
      </svg>
      {label}
    </span>
  )
}

const BADGE_TONE: Record<Level, string> = {
  0: 'bg-[#e3f5ec] text-[#0f7b6c]',
  1: 'bg-[#e8f4fc] text-[#0075de]',
  2: 'bg-[#fef3dc] text-[#b46900]',
  3: 'bg-[#fdeceb] text-[#d44040]',
}

/** Notion 데이터베이스 스타일 파스텔 상태 배지 */
export function LevelBadge({ level }: { level: Level }) {
  const { lang } = useLang()
  return (
    <span
      className={`inline-flex h-7 items-center whitespace-nowrap rounded-[6px] px-2.5 text-[13px] font-semibold ${BADGE_TONE[level]}`}
    >
      {levelLabel(lang, level)}
    </span>
  )
}

/** 숫자가 한 번 굴러 올라가는 효과 (화면에 보일 때 1회) */
export function NumberRoll({ value, format }: { value: number; format: (n: number) => string }) {
  const ref = useRef<HTMLSpanElement>(null)
  const inView = useInView(ref, { once: true })
  const mv = useMotionValue(0)
  const text = useTransform(mv, (v) => format(Math.round(v)))
  useEffect(() => {
    if (!inView) return
    const c = animate(mv, value, { duration: 0.9, ease: [0.22, 1, 0.36, 1] })
    return () => c.stop()
  }, [inView, value, mv])
  return (
    <motion.span ref={ref} className="num">
      {text}
    </motion.span>
  )
}

/** Notion Calendar 스타일 중앙 정렬 섹션 헤드 (선택적으로 좌우 파스텔 스티커 동반) */
export function SectionHead({
  id,
  title,
  children,
  leftSticker,
  rightSticker,
}: {
  id: string
  title: string
  children?: ReactNode
  leftSticker?: ReactNode
  rightSticker?: ReactNode
}) {
  return (
    <div className="relative mb-7 text-center sm:mb-10">
      {leftSticker && <div className="pointer-events-none absolute -top-2 left-2 hidden md:block lg:left-8">{leftSticker}</div>}
      {rightSticker && <div className="pointer-events-none absolute -top-4 right-2 hidden md:block lg:right-8">{rightSticker}</div>}
      <h2 id={id} className="mx-auto max-w-[20ch] text-balance text-[28px] font-bold leading-[1.16] tracking-[-0.03em] text-ink sm:text-[40px]">
        {title}
      </h2>
      {children && (
        <p className="mx-auto mt-3 max-w-[54ch] text-balance text-[15px] leading-relaxed text-ink-2 sm:text-[16px]">
          {children}
        </p>
      )}
    </div>
  )
}

export function Card({ children, className = '' }: { children: ReactNode; className?: string }) {
  return <div className={`rounded-[12px] bg-surface notion-card ${className}`}>{children}</div>
}
