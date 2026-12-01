import { ArrowRight } from 'lucide-react'
import { T, translatePeopleLevel, useLang } from '../lib/i18n'
import { liveParkingLevel, type Live } from '../lib/live'
import type { Level, SiteData } from '../lib/model'

const TONES = [
  'bg-[#e8f5ee] text-[#1b6b4b]',
  'bg-[#edf2f7] text-[#425466]',
  'bg-[#fff3df] text-[#9a5a0c]',
  'bg-[#fff0f1] text-[#be123c]',
] as const

export function VisitStatus({ live, site, onDetails }: { live: Live; site: SiteData | null; onDetails: () => void }) {
  const { lang } = useLang()
  const words = {
    ko: { parking: '주차 예상', people: '공원', details: '상세 보기', unknown: '정보 없음', levels: ['여유', '보통', '혼잡', '매우 혼잡'] },
    en: { parking: 'Parking estimate', people: 'Park', details: 'Details', unknown: 'Unavailable', levels: ['Quiet', 'Moderate', 'Busy', 'Very busy'] },
    ja: { parking: '駐車予測', people: '園内', details: '詳細', unknown: '情報なし', levels: ['余裕', '普通', '混雑', '非常に混雑'] },
    zh: { parking: '停车预估', people: '园内', details: '查看详情', unknown: '暂无信息', levels: ['宽松', '一般', '拥挤', '非常拥挤'] },
  }[lang]
  const parking = liveParkingLevel(site, live)
  const peopleLevels: Record<string, Level> = { 여유: 0, 보통: 1, '약간 붐빔': 2, 붐빔: 3, '매우 붐빔': 3 }
  const people = live.people ? peopleLevels[live.people.level] ?? null : null
  const peopleText = live.people
    ? lang === 'ko' ? live.people.level.replace('붐빔', '혼잡') : translatePeopleLevel(lang, live.people.level)
    : words.unknown
  const items = [
    { label: words.parking, level: parking, text: parking === null ? words.unknown : words.levels[parking] },
    { label: words.people, level: people, text: peopleText },
  ]
  const timestamp = `${Number(live.updatedAt.slice(5, 7))}.${Number(live.updatedAt.slice(8, 10))} ${live.updatedAt.slice(11, 16)}`

  return (
    <div className="flex max-w-full flex-col items-center gap-1.5">
      <div className="flex max-w-full flex-wrap items-center justify-center gap-2">
        {items.map((item) => (
          <div key={item.label} className={`inline-flex items-center gap-2 rounded-full px-3.5 py-2.5 ${item.level === null ? 'bg-white text-ink-2' : TONES[item.level]}`}>
            <span className="text-[13px] font-medium">{item.label}</span>
            <strong className="inline-flex items-center gap-1.5 text-[16px] font-semibold">
              <span className="h-1.5 w-1.5 rounded-full bg-current" aria-hidden="true" />
              {item.text}
            </strong>
          </div>
        ))}
        <button type="button" onClick={onDetails} className="inline-flex min-h-11 items-center gap-1 rounded-full px-3 py-2 text-[13px] font-semibold text-ink-2 transition-colors hover:bg-white hover:text-[#1b6b4b]">
          {words.details}<ArrowRight size={15} strokeWidth={1.75} aria-hidden="true" />
        </button>
      </div>
      <span className="text-[12px] text-ink-3">{T[lang].asOf(timestamp)}</span>
    </div>
  )
}
