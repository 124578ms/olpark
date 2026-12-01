import { ArrowLeft, Check, Phone } from 'lucide-react'
import type { CSSProperties } from 'react'
import type { TextScale } from '../App'
import { EMERGENCY_CONTACTS, type FacilityFilter } from '../lib/facilities'
import { useLang } from '../lib/i18n'
import type { Live } from '../lib/live'
import type { SiteData } from '../lib/model'
import { VisitStatus } from './VisitStatus'
import { TextSizeControl } from './TextSizeControl'
import { LanguageMenu } from './LanguageMenu'

interface GuideMenuScreenProps {
  live: Live | null
  site: SiteData | null
  textScale: TextScale
  onTextScale: (scale: TextScale) => void
  onBackHome: () => void
  onViewStatus: () => void
  onEnter: (view: 'forecast' | 'shows' | 'care' | 'method', filter?: FacilityFilter) => void
}

export function GuideMenuScreen({
  live,
  site,
  textScale,
  onTextScale,
  onBackHome,
  onViewStatus,
  onEnter,
}: GuideMenuScreenProps) {
  const { lang } = useLang()

  const mainCards = [
    {
      id: 'forecast' as const,
      title: '혼잡 예보',
      cta: '혼잡도 보기',
      iconBg: 'bg-[#e9f5ef] text-[#1b6b4b]',
      ctaColor: 'text-[#1b6b4b]',
      accent: '#1b6b4b',
      features: {
        ko: ['2주 혼잡 예보', '방문 시간·출입문 추천', '공연·날씨 영향 확인'],
        en: ['Two-week crowd forecast', 'Quieter times and gates', 'Concert and weather effects'],
        ja: ['2週間の混雑予報', '来園時間・ゲート案内', '公演・天気の影響を確認'],
        zh: ['未来两周拥挤预报', '推荐到访时段与入口', '查看演出及天气影响'],
      },
      icon: (
        <svg viewBox="0 0 24 24" className="h-5 w-5 md:h-12 md:w-12 lg:h-14 lg:w-14 xl:h-16 xl:w-16" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
          <path d="M3 3v18h18" />
          <path d="M7 15l4-4 3 3 5-6" />
        </svg>
      ),
    },
    {
      id: 'shows' as const,
      title: '공연일정달력',
      cta: '공연 달력 보기',
      iconBg: 'bg-[#eef3ff] text-[#3182f6]',
      ctaColor: 'text-[#2563eb]',
      accent: '#2563eb',
      features: {
        ko: ['날짜별 공연 달력', '공연장·시작 시각 확인', '공연일 혼잡 예보'],
        en: ['Concert calendar by date', 'Venues and starting times', 'Forecast for concert days'],
        ja: ['日付別の公演カレンダー', '会場・開演時刻を確認', '公演日の混雑予報'],
        zh: ['按日期查看演出日历', '查看场馆及开始时间', '查看演出日拥挤预报'],
      },
      icon: (
        <svg viewBox="0 0 24 24" className="h-5 w-5 md:h-12 md:w-12 lg:h-14 lg:w-14 xl:h-16 xl:w-16" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
          <rect x="3" y="4" width="18" height="18" rx="3" />
          <path d="M16 2v4M8 2v4M3 10h18" />
        </svg>
      ),
    },
    {
      id: 'care' as const,
      title: '편의 및 응급시설',
      cta: '시설·길찾기',
      iconBg: 'bg-[#fff1f2] text-[#e11d48]',
      ctaColor: 'text-[#1b6b4b]',
      accent: '#be123c',
      features: {
        ko: ['화장실·수유실 위치', '휠체어 대여 안내', '의무실·AED 길찾기'],
        en: ['Restrooms and nursing rooms', 'Wheelchair rental information', 'First-aid and AED directions'],
        ja: ['トイレ・授乳室の場所', '車いす貸出の案内', '医務室・AEDへの道案内'],
        zh: ['卫生间及母婴室位置', '轮椅租借信息', '医务室及AED路线'],
      },
      icon: (
        <svg viewBox="0 0 24 24" className="h-5 w-5 md:h-12 md:w-12 lg:h-14 lg:w-14 xl:h-16 xl:w-16" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
          <path d="M12 21s-6.5-4.35-6.5-10a6.5 6.5 0 1 1 13 0c0 5.65-6.5 10-6.5 10Z" />
          <path d="M12 8v5M9.5 10.5h5" />
        </svg>
      ),
    },
  ]

  return (
    <div className="flex min-h-[100dvh] flex-col gap-5 overflow-x-hidden bg-paper px-4 py-5 text-ink sm:px-6 sm:py-6 lg:gap-6 lg:px-8 xl:px-10">
      {/* Top utility bar */}
      <header className="flex w-full flex-wrap items-center justify-between gap-3">
        <button
          type="button"
          onClick={onBackHome}
          aria-label="첫 화면으로"
          title="첫 화면으로"
          className="inline-flex min-h-11 shrink-0 items-center gap-2 rounded-full border border-line-strong bg-white px-4 py-2 text-[14px] font-semibold text-ink-2 transition-colors hover:border-[#1b6b4b]/30 hover:bg-[#e8f5ee] hover:text-[#1b6b4b]"
        >
          <ArrowLeft size={18} strokeWidth={1.75} aria-hidden="true" />
          <span>{{ ko: '첫 화면', en: 'Home', ja: 'ホーム', zh: '首页' }[lang]}</span>
        </button>

        <div className="ml-auto flex max-w-full items-center justify-end gap-2">
          <TextSizeControl value={textScale} onChange={onTextScale} />
          <LanguageMenu />
        </div>
      </header>

      {/* Main guide hub */}
      <main className="flex w-full flex-1 flex-col gap-5 text-center lg:gap-6">
        <div className="flex flex-col items-center gap-3 text-center">
          <h1 className="text-[26px] font-bold leading-[1.18] tracking-[-0.03em] text-ink sm:text-[38px] lg:text-[52px] xl:text-[56px]">
            어떤 안내가 필요하신가요?
          </h1>
          {live && (live.parking || live.people) && <VisitStatus live={live} site={site} onDetails={onViewStatus} />}
        </div>

        {/* 3 primary category cards */}
        <div className="grid w-full flex-1 gap-3 sm:grid-cols-3 lg:gap-4">
          {mainCards.map((card) => (
            <button
              key={card.id}
              type="button"
              aria-label={card.title}
              aria-describedby={`${card.id}-features`}
              style={{ '--guide-accent': card.accent } as CSSProperties}
              onClick={() => onEnter(card.id, card.id === 'care' ? 'all' : undefined)}
              className="toss-card guide-card group relative flex flex-col justify-between p-4 text-left focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1b6b4b] sm:p-5 md:min-h-[280px] md:items-center md:justify-center md:p-5 md:text-center lg:p-6"
            >
              <div>
                <div className="flex items-center justify-between gap-2 md:justify-center">
                  <span
                    className={`guide-card-icon inline-flex h-9 w-9 items-center justify-center rounded-xl md:h-24 md:w-24 md:rounded-3xl lg:h-28 lg:w-28 xl:h-32 xl:w-32 ${card.iconBg}`}
                    aria-hidden="true"
                  >
                    {card.icon}
                  </span>
                  <span className="guide-card-badge rounded-full bg-[#f2f4f6] px-2.5 py-0.5 text-[11px] font-semibold text-ink-2 md:absolute md:right-5 md:top-5 lg:right-6 lg:top-6">
                    바로가기
                  </span>
                </div>
                <h2 className="guide-card-title mt-3 text-[18px] font-bold leading-tight tracking-[-0.02em] text-ink sm:text-[19px] md:mt-4 md:text-[26px] lg:text-[36px] xl:text-[40px]">
                  {card.title}
                </h2>
              </div>
              <span id={`${card.id}-features`} className="guide-card-details mt-3 text-[14px] font-medium leading-5">
                {card.features[lang].map((feature) => (
                  <span key={feature} className="flex items-start justify-center gap-2">
                    <Check size={15} strokeWidth={1.75} className="mt-0.5 shrink-0" aria-hidden="true" />
                    <span>{feature}</span>
                  </span>
                ))}
              </span>
              <div className={`guide-card-cta mt-3 inline-flex items-center gap-1 text-[13.5px] font-bold md:mt-4 md:text-[15px] lg:text-[16px] ${card.ctaColor}`}>
                <span>{card.cta}</span>
                <span aria-hidden="true" className="transition-transform group-hover:translate-x-0.5">→</span>
              </div>
            </button>
          ))}
        </div>

      </main>

      {/* 크게 누를 수 있는 응급·안내센터 연락처 */}
      <footer className="w-full">
        <div className="toss-card w-full p-5 sm:p-6">
          <div className="flex items-center gap-2 text-left">
            <Phone size={18} strokeWidth={1.75} className="shrink-0 text-[#e11d48]" aria-hidden="true" />
            <span className="text-[15px] font-bold text-ink sm:text-[16px]">응급 상황 · 안내센터 바로 연결</span>
          </div>
          <div className="mt-4 grid gap-2.5 sm:grid-cols-2 lg:grid-cols-4">
            {EMERGENCY_CONTACTS.map((c) => (
              <a
                key={c.tel}
                href={`tel:${c.tel}`}
                className={`flex min-h-20 flex-col items-start justify-center gap-1 rounded-2xl border px-4 py-3 transition-colors ${
                  c.urgent
                    ? 'border-[#fecdd3] bg-[#fff1f2] text-[#be123c] hover:bg-[#ffe4e6]'
                    : 'border-[#e5e8eb] bg-[#f8fafc] text-ink hover:border-[#1b6b4b]/40 hover:bg-[#f2f4f6]'
                }`}
              >
                <span className="text-[13px] font-semibold">{c.label[lang]}</span>
                <span className="num text-[20px] font-bold leading-tight">{c.display}</span>
              </a>
            ))}
          </div>
        </div>
      </footer>
    </div>
  )
}
