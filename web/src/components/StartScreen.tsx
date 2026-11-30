import { motion } from 'motion/react'
import { TEXT_SCALE_LABELS, type TextScale } from '../App'
import { EMERGENCY_CONTACTS, type FacilityFilter } from '../lib/facilities'
import { LANG_OPTIONS, useLang } from '../lib/i18n'
import type { Live } from '../lib/live'
import { LiveStrip } from './LiveStrip'

interface StartScreenProps {
  now: Date
  live: Live | null
  validationDays: number | null
  withinOnePct: number | null
  textScale: TextScale
  onTextScale: (scale: TextScale) => void
  onEnter: (view: 'forecast' | 'shows' | 'care' | 'method', filter?: FacilityFilter) => void
}

const EASE = [0.22, 1, 0.36, 1] as const

export function StartScreen({
  now,
  live,
  validationDays,
  withinOnePct,
  textScale,
  onTextScale,
  onEnter,
}: StartScreenProps) {
  const { lang, setLang } = useLang()

  const cards = [
    {
      id: 'forecast' as const,
      title: '혼잡 예보',
      desc: '시간대별 예상 혼잡과 AI 추천 출입문',
      cta: '혼잡도 보기',
      iconBg: 'bg-[#e9f5ef] text-[#1b6b4b]',
      ctaColor: 'text-[#1b6b4b]',
      icon: (
        <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
          <path d="M3 3v18h18" />
          <path d="M7 15l4-4 3 3 5-6" />
        </svg>
      ),
    },
    {
      id: 'shows' as const,
      title: '공연일정달력',
      desc: 'KSPO DOME·핸드볼 등 날짜별 공연 확인',
      cta: '공연 달력 보기',
      iconBg: 'bg-[#eef3ff] text-[#3182f6]',
      ctaColor: 'text-[#3182f6]',
      icon: (
        <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
          <rect x="3" y="4" width="18" height="18" rx="3" />
          <path d="M16 2v4M8 2v4M3 10h18" />
        </svg>
      ),
    },
    {
      id: 'care' as const,
      title: '편의 및 응급시설',
      desc: '화장실·수유실·휠체어 대여·응급실 길찾기',
      cta: '시설·길찾기',
      iconBg: 'bg-[#fff1f2] text-[#e11d48]',
      ctaColor: 'text-[#1b6b4b]',
      icon: (
        <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
          <path d="M12 21s-6.5-4.35-6.5-10a6.5 6.5 0 1 1 13 0c0 5.65-6.5 10-6.5 10Z" />
          <path d="M12 8v5M9.5 10.5h5" />
        </svg>
      ),
    },
  ]

  return (
    <div className="relative flex min-h-screen flex-col justify-between overflow-x-hidden bg-[radial-gradient(ellipse_at_top,_#237f5a_0%,_#1b6b4b_48%,_#114732_100%)] px-4 py-5 text-white sm:px-6 sm:py-8">
      {/* Top utility bar: brand + language + 4-step font scale */}
      <header className="mx-auto flex w-full max-w-[1040px] flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center gap-2.5">
          <span
            aria-hidden="true"
            className="inline-flex h-8 w-8 shrink-0 flex-col items-center justify-center rounded-xl border border-white/25 bg-white/15 text-white backdrop-blur-sm"
          >
            <span className="text-[7px] font-bold uppercase leading-none opacity-80">PARK</span>
            <span className="mt-0.5 text-[11px] font-extrabold leading-none tabular-nums">
              {String(now.getDate()).padStart(2, '0')}
            </span>
          </span>
          <div className="leading-tight">
            <span className="block text-[16px] font-bold tracking-[-0.02em] text-white">
              올팍 언제 갈까
            </span>
            <span className="block text-[11px] font-medium text-white/70">
              Olympic Park Universal Concierge
            </span>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {/* 4-language switcher */}
          <div
            role="group"
            aria-label="언어 선택"
            className="inline-flex flex-wrap items-center gap-0.5 rounded-full border border-white/15 bg-black/20 p-1 backdrop-blur-sm"
          >
            {LANG_OPTIONS.map((opt) => {
              const active = lang === opt.id
              return (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => setLang(opt.id)}
                  aria-pressed={active}
                  className={`rounded-full px-2.5 py-1 text-[11.5px] font-semibold transition-colors ${
                    active
                      ? 'bg-white text-[#15573d] shadow-sm'
                      : 'text-white/80 hover:bg-white/10 hover:text-white'
                  }`}
                >
                  {opt.label}
                </button>
              )
            })}
          </div>

          {/* 4-step font size selector */}
          <div
            role="group"
            aria-label="글자 크기 선택"
            className="inline-flex flex-wrap items-center gap-0.5 rounded-full border border-white/15 bg-black/20 p-1 backdrop-blur-sm"
          >
            <span className="px-2 text-[11px] font-semibold text-white/75">글자 크기</span>
            {([0, 1, 2, 3] as TextScale[]).map((step) => {
              const active = textScale === step
              return (
                <button
                  key={step}
                  type="button"
                  onClick={() => onTextScale(step)}
                  aria-pressed={active}
                  className={`rounded-full px-2.5 py-1 text-[11.5px] font-semibold transition-colors ${
                    active
                      ? 'bg-white text-[#15573d] shadow-sm'
                      : 'text-white/80 hover:bg-white/10 hover:text-white'
                  }`}
                >
                  {TEXT_SCALE_LABELS[step]}
                </button>
              )
            })}
          </div>
        </div>
      </header>

      {/* Center hero: 3-line sequential animation + live pill + 3 solid white cards */}
      <main className="mx-auto my-auto flex w-full max-w-[1040px] flex-col items-center py-6 text-center sm:py-10">
        <h1 className="flex flex-col items-center gap-1.5 sm:gap-2">
          <motion.span
            initial={{ opacity: 0, y: 14 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.45, delay: 0.1, ease: EASE }}
            className="block text-[22px] font-medium tracking-[-0.02em] text-white/75 sm:text-[28px] lg:text-[32px]"
          >
            모두의
          </motion.span>
          <motion.span
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.45, delay: 0.5, ease: EASE }}
            className="block text-[26px] font-semibold tracking-[-0.025em] text-white/88 sm:text-[34px] lg:text-[40px]"
          >
            모두에 의한
          </motion.span>
          <motion.span
            initial={{ opacity: 0, y: 18 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.55, delay: 0.9, ease: EASE }}
            className="mt-0.5 block text-[30px] font-bold leading-[1.2] tracking-[-0.03em] text-white sm:text-[42px] lg:text-[52px]"
          >
            모두를 위한 올림픽 공원
          </motion.span>
        </h1>

        <motion.p
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.45, delay: 1.05, ease: EASE }}
          className="mt-3 max-w-[540px] text-[13.5px] font-medium text-white/80 sm:mt-4 sm:text-[15.5px]"
        >
          외국인·어르신·가족·공연 관람객 누구나 한눈에 확인하는 공원 원스톱 안내
        </motion.p>

        {/* Live park pulse pill */}
        {live && (
          <motion.div
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.45, delay: 1.2, ease: EASE }}
            className="mt-5 inline-flex max-w-full flex-wrap items-center justify-center rounded-full bg-white/95 px-4 py-1.5 text-ink shadow-[0_8px_24px_rgba(7,34,23,0.18)]"
          >
            <LiveStrip live={live} now={now} />
          </motion.div>
        )}

        {/* 3 solid white service entry cards */}
        <motion.div
          initial={{ opacity: 0, y: 18 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5, delay: 1.35, ease: EASE }}
          className="mt-6 grid w-full gap-3.5 sm:mt-8 sm:grid-cols-3 sm:gap-4"
        >
          {cards.map((card) => (
            <button
              key={card.id}
              type="button"
              onClick={() => onEnter(card.id)}
              className="group flex flex-col justify-between rounded-3xl bg-white p-5 text-left text-[#191f28] shadow-[0_14px_36px_rgba(7,34,23,0.22)] transition-all hover:-translate-y-0.5 hover:shadow-[0_18px_42px_rgba(7,34,23,0.3)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white sm:p-6"
            >
              <div>
                <div className="flex items-center justify-between gap-2">
                  <span
                    className={`inline-flex h-10 w-10 items-center justify-center rounded-2xl ${card.iconBg}`}
                    aria-hidden="true"
                  >
                    {card.icon}
                  </span>
                  <span className="rounded-full bg-[#f2f4f6] px-2.5 py-0.5 text-[11px] font-semibold text-[#4e5968]">
                    바로가기
                  </span>
                </div>
                <h2 className="mt-4 text-[18px] font-bold tracking-[-0.02em] text-[#191f28] sm:text-[19px]">
                  {card.title}
                </h2>
                <p className="mt-1 text-[13px] leading-relaxed text-[#4e5968]">
                  {card.desc}
                </p>
              </div>
              <div className={`mt-4 inline-flex items-center gap-1 text-[13.5px] font-bold ${card.ctaColor}`}>
                <span>{card.cta}</span>
                <span aria-hidden="true" className="transition-transform group-hover:translate-x-0.5">→</span>
              </div>
            </button>
          ))}
        </motion.div>
      </main>

      {/* Footer: retained emergency quick-call bar + verification link */}
      <footer className="mx-auto flex w-full max-w-[1040px] flex-col items-center gap-3">
        <motion.div
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.45, delay: 1.55, ease: EASE }}
          className="w-full rounded-2xl bg-white/95 px-4 py-3.5 text-[#191f28] shadow-[0_10px_28px_rgba(7,34,23,0.18)] sm:px-5"
        >
          <div className="flex flex-col gap-2.5 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex items-center gap-2 text-left">
              <span className="inline-flex h-2 w-2 shrink-0 rounded-full bg-[#e11d48]" aria-hidden="true" />
              <span className="text-[12.5px] font-bold text-[#191f28]">응급 상황 · 안내센터 바로 연결</span>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              {EMERGENCY_CONTACTS.map((c) => (
                <a
                  key={c.tel}
                  href={`tel:${c.tel}`}
                  className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-[12px] font-semibold transition-colors ${
                    c.urgent
                      ? 'border-[#fecdd3] bg-[#fff1f2] text-[#be123c] hover:bg-[#ffe4e6]'
                      : 'border-[#e5e8eb] bg-[#f8fafc] text-[#191f28] hover:border-[#1b6b4b]/40 hover:bg-[#f2f4f6]'
                  }`}
                >
                  <span>{c.label[lang]}</span>
                  <span className="font-mono font-bold tabular-nums">{c.tel}</span>
                </a>
              ))}
            </div>
          </div>
        </motion.div>

        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ duration: 0.4, delay: 1.65, ease: EASE }}
          className="text-center"
        >
          <button
            type="button"
            onClick={() => onEnter('method')}
            className="inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-[12px] font-medium text-white/75 transition-colors hover:bg-white/10 hover:text-white"
          >
            {validationDays && withinOnePct ? (
              <span>최근 {validationDays}일 실측 검증 (±1단계 적중 {withinOnePct}%)</span>
            ) : (
              <span>데이터 출처 및 예측 방법</span>
            )}
            <span aria-hidden="true">·</span>
            <span className="underline underline-offset-4">예측 방법 자세히 보기 →</span>
          </button>
        </motion.div>
      </footer>
    </div>
  )
}
