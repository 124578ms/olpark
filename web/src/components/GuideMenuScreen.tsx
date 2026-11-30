import { TEXT_SCALE_LABELS, type TextScale } from '../App'
import { EMERGENCY_CONTACTS, type FacilityFilter } from '../lib/facilities'
import { LANG_OPTIONS, useLang } from '../lib/i18n'
import type { Live } from '../lib/live'
import { LiveStrip } from './LiveStrip'
import { OlparkLogo } from './ui'

interface GuideMenuScreenProps {
  now: Date
  live: Live | null
  validationDays: number | null
  withinOnePct: number | null
  textScale: TextScale
  onTextScale: (scale: TextScale) => void
  onBackHome: () => void
  onEnter: (view: 'forecast' | 'shows' | 'care' | 'method', filter?: FacilityFilter) => void
}

export function GuideMenuScreen({
  now,
  live,
  validationDays,
  withinOnePct,
  textScale,
  onTextScale,
  onBackHome,
  onEnter,
}: GuideMenuScreenProps) {
  const { lang, setLang } = useLang()

  const mainCards = [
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

  const quickShortcuts: { label: string; view: 'care' | 'method'; filter?: FacilityFilter }[] = [
    { label: '화장실 찾기', view: 'care', filter: 'restroom' },
    { label: '수유실 안내', view: 'care', filter: 'nursing' },
    { label: '휠체어·유모차 대여', view: 'care', filter: 'wheelchair' },
    { label: '의무실·AED 응급', view: 'care', filter: 'emergency' },
    { label: '데이터·예측 방법', view: 'method' },
  ]

  return (
    <div className="flex min-h-screen flex-col justify-between overflow-x-hidden bg-paper px-4 py-5 text-ink sm:px-6 sm:py-8">
      {/* Top utility bar */}
      <header className="mx-auto flex w-full max-w-[1040px] flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <button
          type="button"
          onClick={onBackHome}
          aria-label="첫 화면으로"
          title="첫 화면으로"
          className="inline-flex w-fit items-center gap-2.5 rounded-xl px-1.5 py-1 text-left transition-colors hover:bg-white"
        >
          <OlparkLogo day={now.getDate()} />
          <span className="text-[16px] font-bold tracking-[-0.02em] text-ink">올팍 언제 갈까</span>
        </button>

        <div className="flex flex-wrap items-center gap-2">
          <div
            role="group"
            aria-label="언어 선택"
            className="inline-flex flex-wrap items-center gap-0.5 rounded-full border border-line bg-white p-1"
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
                      ? 'bg-[#1b6b4b] text-white shadow-sm'
                      : 'text-ink-2 hover:text-ink'
                  }`}
                >
                  {opt.label}
                </button>
              )
            })}
          </div>

          <div
            role="group"
            aria-label="글자 크기 선택"
            className="inline-flex flex-wrap items-center gap-0.5 rounded-full border border-line bg-white p-1"
          >
            <span className="px-2 text-[11px] font-semibold text-ink-2">글자 크기</span>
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
                      ? 'bg-[#1b6b4b] text-white shadow-sm'
                      : 'text-ink-2 hover:text-ink'
                  }`}
                >
                  {TEXT_SCALE_LABELS[step]}
                </button>
              )
            })}
          </div>
        </div>
      </header>

      {/* Main guide hub */}
      <main className="mx-auto my-auto flex w-full max-w-[1040px] flex-col items-center py-6 text-center sm:py-8">
        <h1 className="text-[26px] font-bold tracking-[-0.03em] text-ink sm:text-[34px]">
          어떤 안내가 필요하신가요?
        </h1>
        <p className="mt-2 text-[14px] font-medium text-ink-2 sm:text-[15px]">
          원하시는 항목을 선택하면 상세 정보로 바로 이동해요
        </p>

        {live && (
          <div className="mt-4 inline-flex max-w-full flex-wrap items-center justify-center rounded-2xl border border-line bg-white px-4 py-1.5 shadow-xs sm:rounded-full">
            <LiveStrip live={live} now={now} />
          </div>
        )}

        {/* 3 primary category cards */}
        <div className="mt-6 grid w-full gap-3.5 sm:grid-cols-3 sm:gap-4">
          {mainCards.map((card) => (
            <button
              key={card.id}
              type="button"
              onClick={() => onEnter(card.id, card.id === 'care' ? 'all' : undefined)}
              className="toss-card group flex flex-col justify-between p-5 text-left transition-all hover:-translate-y-0.5 hover:shadow-md focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1b6b4b] sm:p-6"
            >
              <div>
                <div className="flex items-center justify-between gap-2">
                  <span
                    className={`inline-flex h-10 w-10 items-center justify-center rounded-2xl ${card.iconBg}`}
                    aria-hidden="true"
                  >
                    {card.icon}
                  </span>
                  <span className="rounded-full bg-[#f2f4f6] px-2.5 py-0.5 text-[11px] font-semibold text-ink-2">
                    바로가기
                  </span>
                </div>
                <h2 className="mt-4 text-[18px] font-bold tracking-[-0.02em] text-ink sm:text-[19px]">
                  {card.title}
                </h2>
                <p className="mt-1 text-[13px] leading-relaxed text-ink-2">
                  {card.desc}
                </p>
              </div>
              <div className={`mt-4 inline-flex items-center gap-1 text-[13.5px] font-bold ${card.ctaColor}`}>
                <span>{card.cta}</span>
                <span aria-hidden="true" className="transition-transform group-hover:translate-x-0.5">→</span>
              </div>
            </button>
          ))}
        </div>

        {/* 1-tap detailed shortcuts */}
        <div className="mt-5 flex w-full flex-col items-center gap-2 rounded-2xl border border-line bg-white px-4 py-3.5 sm:flex-row sm:justify-between">
          <span className="shrink-0 text-[12.5px] font-bold text-ink">세부 안내 바로가기</span>
          <div className="flex flex-wrap items-center justify-center gap-1.5 sm:justify-end">
            {quickShortcuts.map((item) => (
              <button
                key={item.label}
                type="button"
                onClick={() => onEnter(item.view, item.filter)}
                className="rounded-full border border-line bg-[#f8fafc] px-3 py-1.5 text-[12px] font-semibold text-ink transition-colors hover:border-[#1b6b4b]/40 hover:bg-[#e9f5ef] hover:text-[#1b6b4b]"
              >
                {item.label}
              </button>
            ))}
          </div>
        </div>
      </main>

      {/* Footer: emergency quick-call bar + verification link */}
      <footer className="mx-auto flex w-full max-w-[1040px] flex-col items-center gap-3">
        <div className="toss-card w-full px-4 py-3.5 sm:px-5">
          <div className="flex flex-col gap-2.5 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex items-center gap-2 text-left">
              <span className="inline-flex h-2 w-2 shrink-0 rounded-full bg-[#e11d48]" aria-hidden="true" />
              <span className="text-[12.5px] font-bold text-ink">응급 상황 · 안내센터 바로 연결</span>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              {EMERGENCY_CONTACTS.map((c) => (
                <a
                  key={c.tel}
                  href={`tel:${c.tel}`}
                  className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-[12px] font-semibold transition-colors ${
                    c.urgent
                      ? 'border-[#fecdd3] bg-[#fff1f2] text-[#be123c] hover:bg-[#ffe4e6]'
                      : 'border-[#e5e8eb] bg-[#f8fafc] text-ink hover:border-[#1b6b4b]/40 hover:bg-[#f2f4f6]'
                  }`}
                >
                  <span>{c.label[lang]}</span>
                  <span className="font-mono font-bold tabular-nums">{c.tel}</span>
                </a>
              ))}
            </div>
          </div>
        </div>

        <button
          type="button"
          onClick={() => onEnter('method')}
          className="inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-[12px] font-medium text-ink-2 transition-colors hover:bg-white hover:text-ink"
        >
          {validationDays && withinOnePct ? (
            <span>최근 {validationDays}일 실측 검증 (±1단계 적중 {withinOnePct}%)</span>
          ) : (
            <span>데이터 출처 및 예측 방법</span>
          )}
          <span aria-hidden="true">·</span>
          <span className="underline underline-offset-4">예측 방법 자세히 보기 →</span>
        </button>
      </footer>
    </div>
  )
}
