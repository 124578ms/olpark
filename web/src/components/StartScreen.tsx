import { TEXT_SCALE_LABELS, type TextScale } from '../App'
import { EMERGENCY_CONTACTS, type FacilityFilter } from '../lib/facilities'
import { LANG_OPTIONS, useLang } from '../lib/i18n'
import type { Live } from '../lib/live'
import { LiveStrip } from './LiveStrip'
import { OlparkLogo } from './ui'

const SCALE_SIZE_CLS: Record<TextScale, string> = {
  0: 'text-[11.5px]',
  1: 'text-[12.5px]',
  2: 'text-[13.5px]',
  3: 'text-[14.5px]',
}

/** 첫 시작 화면: 모두를 위한 올림픽공원 원스톱 게이트웨이 */
export function StartScreen({
  now,
  live,
  validationDays,
  withinOnePct,
  textScale,
  onTextScale,
  onEnter,
}: {
  now: Date
  live: Live | null
  validationDays: number | null
  withinOnePct: number | null
  textScale: TextScale
  onTextScale: (s: TextScale) => void
  onEnter: (view: 'forecast' | 'shows' | 'care' | 'method', careTab?: FacilityFilter) => void
}) {
  const { lang, setLang } = useLang()

  const cards = [
    {
      id: 'forecast' as const,
      title: '혼잡 예보 · 추천 출입문',
      desc: '오늘 가장 덜 붐비는 시간과 2주 시간대별 예보, 목적지별 빠른 출입문을 확인해요.',
      cta: '예보 보기 →',
      badgeBg: 'bg-[#e8f5ee] text-[#1b6b4b]',
      ctaColor: 'text-[#1b6b4b]',
      icon: (
        <svg viewBox="0 0 24 24" className="h-7 w-7" fill="none" stroke="currentColor" strokeWidth="2">
          <path d="M5 19V11M12 19V5M19 19v-8" strokeLinecap="round" />
        </svg>
      ),
    },
    {
      id: 'shows' as const,
      title: '공연 일정 · 달력',
      desc: 'KSPO DOME·올림픽홀 등 공연 달력과 2025년 공연일 혼잡 영향을 한눈에 봐요.',
      cta: '공연 일정 보기 →',
      badgeBg: 'bg-[#eff6ff] text-[#3182f6]',
      ctaColor: 'text-[#3182f6]',
      icon: (
        <svg viewBox="0 0 24 24" className="h-7 w-7" fill="none" stroke="currentColor" strokeWidth="2">
          <rect x="3" y="5" width="18" height="16" rx="3" />
          <path d="M8 3v4M16 3v4M3 10h18M8 14h3v3H8z" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      ),
    },
    {
      id: 'care' as const,
      title: '화장실 · 수유 · 휠체어 · 응급',
      desc: '장애인 화장실·수유실·휠체어 대여·AED 위치를 찾고 공원 안 도보 길안내를 받아요.',
      cta: '시설·길안내 보기 →',
      badgeBg: 'bg-[#fff1f2] text-[#f04452]',
      ctaColor: 'text-[#f04452]',
      icon: (
        <svg viewBox="0 0 24 24" className="h-7 w-7" fill="none" stroke="currentColor" strokeWidth="2">
          <path d="M12 21s-6.5-4.3-6.5-9.5a3.8 3.8 0 0 1 6.5-2.6A3.8 3.8 0 0 1 18.5 11.5C18.5 16.7 12 21 12 21Z" />
          <path d="M12 10v4M10 12h4" strokeLinecap="round" />
        </svg>
      ),
    },
  ]

  return (
    <div className="flex min-h-screen flex-col justify-center bg-paper px-4 py-6 text-ink sm:px-6 sm:py-10">
      <div className="mx-auto w-full max-w-[1040px]">
        {/* 상단: 브랜드 + 다국어 선택 + 4단계 글자 크기 선택기 */}
        <div className="mb-8 flex flex-wrap items-center justify-between gap-3 sm:mb-10">
          <div className="flex flex-wrap items-center gap-2.5">
            <OlparkLogo day={now.getDate()} />
            <span className="text-[16px] font-bold tracking-[-0.02em] text-ink">올팍 언제 갈까</span>
            <span className="rounded-[7px] bg-[#e8f5ee] px-2.5 py-0.5 text-[12px] font-semibold text-[#1b6b4b]">
              모두를 위한 올림픽공원
            </span>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <div className="inline-flex rounded-[10px] bg-white p-1 shadow-xs ring-1 ring-black/5" role="group" aria-label="언어 선택">
              {LANG_OPTIONS.map((o) => {
                const active = lang === o.id
                return (
                  <button
                    key={o.id}
                    type="button"
                    onClick={() => setLang(o.id)}
                    aria-pressed={active}
                    className={`rounded-[7px] px-2.5 py-1 text-[12px] font-semibold transition-colors ${
                      active ? 'bg-ink text-white' : 'text-ink-2 hover:bg-[#f2f4f6] hover:text-ink'
                    }`}
                  >
                    {o.label}
                  </button>
                )
              })}
            </div>

            <div
              className="inline-flex flex-wrap items-center gap-0.5 rounded-[10px] bg-white p-1 shadow-xs ring-1 ring-black/6"
              role="group"
              aria-label="글자 크기 선택"
            >
              <span className="px-2 text-[11px] font-semibold text-ink-3">글자 크기</span>
              {([0, 1, 2, 3] as TextScale[]).map((lv) => {
                const active = textScale === lv
                return (
                  <button
                    key={lv}
                    type="button"
                    onClick={() => onTextScale(lv)}
                    aria-pressed={active}
                    className={`rounded-[7px] px-2.5 py-1 font-bold leading-none transition-colors ${SCALE_SIZE_CLS[lv]} ${
                      active ? 'bg-[#1b6b4b] text-white' : 'text-ink-2 hover:bg-[#f2f4f6] hover:text-ink'
                    }`}
                  >
                    {TEXT_SCALE_LABELS[lv]}
                  </button>
                )
              })}
            </div>
          </div>
        </div>

        {/* 중앙 환영 타이틀 + 실시간 공원 상태 */}
        <header className="mb-7 text-center sm:mb-9">
          <h1 className="mx-auto max-w-[18ch] text-balance text-[28px] font-bold leading-[1.2] tracking-[-0.03em] text-ink sm:text-[42px]">
            모두를 위한 올림픽공원, 어디로 안내해 드릴까요?
          </h1>
          <p className="mx-auto mt-3 max-w-[54ch] text-balance text-[15px] leading-relaxed text-ink-2 sm:text-[17px]">
            외국인·가족·사회적 약자 누구나 필요한 기능만 한 번에 선택해 바로 이용하세요.
          </p>

          {live && (live.parking || live.people) && (
            <div className="mt-5 inline-flex max-w-full justify-center rounded-full bg-white px-4 py-2 shadow-xs ring-1 ring-black/5">
              <LiveStrip live={live} now={now} />
            </div>
          )}
        </header>

        {/* 3개 1탭 목적 선택 카드 */}
        <div className="grid gap-4 md:grid-cols-3">
          {cards.map((c) => (
            <button
              key={c.id}
              type="button"
              onClick={() => onEnter(c.id, c.id === 'care' ? 'all' : undefined)}
              className="toss-card group flex flex-col justify-between p-6 text-left transition-all hover:-translate-y-0.5 hover:shadow-md active:translate-y-0"
            >
              <div>
                <div className={`inline-flex h-12 w-12 items-center justify-center rounded-[14px] ${c.badgeBg}`} aria-hidden>
                  {c.icon}
                </div>
                <h2 className="mt-4 text-[19px] font-bold tracking-[-0.02em] text-ink sm:text-[20px]">{c.title}</h2>
                <p className="mt-2 text-[14px] leading-relaxed text-ink-2">{c.desc}</p>
              </div>
              <span className={`mt-5 inline-flex items-center text-[14px] font-bold transition-transform group-hover:translate-x-0.5 ${c.ctaColor}`}>
                {c.cta}
              </span>
            </button>
          ))}
        </div>

        {/* 첫 화면 하단: 응급 119 · 안내센터 바로 연결 */}
        <div className="toss-card mt-5 flex flex-col gap-3 border border-[#f04452]/15 p-4 sm:flex-row sm:items-center sm:justify-between sm:px-5">
          <div>
            <p className="text-[14px] font-bold text-[#d92d3a]">응급 상황 · 안내센터 바로 연결</p>
            <p className="mt-0.5 text-[12px] text-ink-2">대시보드에 들어가지 않아도 위급 시 바로 전화할 수 있어요.</p>
          </div>
          <div className="flex flex-wrap gap-1.5">
            {EMERGENCY_CONTACTS.map((c) => (
              <a
                key={c.id}
                href={`tel:${c.tel}`}
                className={`inline-flex items-center gap-1.5 rounded-[10px] px-3 py-1.5 text-[12px] font-bold transition-opacity hover:opacity-90 ${
                  c.urgent ? 'bg-[#f04452] text-white' : 'bg-[#f2f4f6] text-ink hover:bg-[#e5e8eb]'
                }`}
              >
                <span>{c.label.ko}</span>
                <span className="num">{c.display}</span>
              </a>
            ))}
          </div>
        </div>

        {/* 공공데이터·정확도 검증 바로가기 */}
        <div className="mt-5 text-center">
          <button
            type="button"
            onClick={() => onEnter('method')}
            className="inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-[12.5px] font-medium text-ink-3 transition-colors hover:bg-white hover:text-ink"
          >
            {validationDays && withinOnePct
              ? `공공데이터 9종 · 2025년 ${validationDays}일 백테스트 검증 (±1단계 ${withinOnePct}%) 자세히 보기 →`
              : '공공데이터 9종 · 계산 방법 및 정확도 검증 보기 →'}
          </button>
        </div>
      </div>
    </div>
  )
}
