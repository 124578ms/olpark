import { createContext, useContext, useEffect, useState, type ReactNode } from 'react'
import type { DayWeather, WeatherHour } from './live'
import type { Level, Scale, VenueId } from './model'

export type Lang = 'ko' | 'en' | 'ja' | 'zh'

export const LANG_OPTIONS: { id: Lang; short: string; label: string; htmlLang: string }[] = [
  { id: 'ko', short: 'KO', label: '한국어', htmlLang: 'ko' },
  { id: 'en', short: 'EN', label: 'English', htmlLang: 'en' },
  { id: 'ja', short: 'JA', label: '日本語', htmlLang: 'ja' },
  { id: 'zh', short: 'ZH', label: '中文', htmlLang: 'zh-Hans' },
]

const STORAGE_KEY = 'olpark-lang'

function detectLang(): Lang {
  if (typeof window === 'undefined') return 'ko'
  const q = new URLSearchParams(window.location.search).get('lang')
  if (q === 'ko' || q === 'en' || q === 'ja' || q === 'zh') return q
  try {
    const saved = window.localStorage.getItem(STORAGE_KEY)
    if (saved === 'ko' || saved === 'en' || saved === 'ja' || saved === 'zh') return saved
  } catch {
    // ignore storage restrictions
  }
  const nav = (window.navigator.language || '').toLowerCase()
  if (nav.startsWith('ja')) return 'ja'
  if (nav.startsWith('zh')) return 'zh'
  if (nav.startsWith('en')) return 'en'
  return 'ko'
}

const TITLES: Record<Lang, string> = {
  ko: '올팍 언제 갈까',
  en: 'Olpark Forecast — Olympic Park Crowd & Gate Guide',
  ja: 'オルパク混雑予報 — オリンピック公園 駐車・入場ゲート案内',
  zh: '奥林匹克公园拥挤预报 — 停车与入口指南',
}

type LangContextValue = {
  lang: Lang
  setLang: (l: Lang) => void
}

const LangContext = createContext<LangContextValue>({ lang: 'ko', setLang: () => {} })

export function LangProvider({ children }: { children: ReactNode }) {
  const [lang, setLangState] = useState<Lang>(detectLang)

  const setLang = (next: Lang) => {
    setLangState(next)
    try {
      window.localStorage.setItem(STORAGE_KEY, next)
    } catch {
      // ignore
    }
  }

  useEffect(() => {
    const opt = LANG_OPTIONS.find((o) => o.id === lang)
    document.documentElement.lang = opt?.htmlLang ?? 'ko'
    document.title = TITLES[lang]
  }, [lang])

  return <LangContext.Provider value={{ lang, setLang }}>{children}</LangContext.Provider>
}

export function useLang() {
  return useContext(LangContext)
}

export function localeOf(lang: Lang): string {
  return lang === 'en' ? 'en-US' : lang === 'ja' ? 'ja-JP' : lang === 'zh' ? 'zh-CN' : 'ko-KR'
}

export function fmtNum(lang: Lang, n: number): string {
  return n.toLocaleString(localeOf(lang))
}

const WEEKDAYS: Record<Lang, string[]> = {
  ko: ['일', '월', '화', '수', '목', '금', '토'],
  en: ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'],
  ja: ['日', '月', '火', '水', '木', '金', '土'],
  zh: ['日', '一', '二', '三', '四', '五', '六'],
}

const WEEKDAYS_FULL_EN = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday']
const MONTHS_EN = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec']

export function weekdays(lang: Lang): string[] {
  return WEEKDAYS[lang]
}

export function formatDateLabel(lang: Lang, d: Date): string {
  const m = d.getMonth() + 1
  const day = d.getDate()
  const dow = d.getDay()
  if (lang === 'en') return `${WEEKDAYS_FULL_EN[dow]}, ${MONTHS_EN[m - 1]} ${day}`
  if (lang === 'ja') return `${m}月${day}日 (${WEEKDAYS.ja[dow]})`
  if (lang === 'zh') return `${m}月${day}日 周${WEEKDAYS.zh[dow]}`
  return `${m}월 ${day}일 ${WEEKDAYS.ko[dow]}요일`
}

export function formatMonthTitle(lang: Lang, y: number, m: number): string {
  if (lang === 'en') return `${MONTHS_EN[m - 1]} ${y}`
  return `${y}년 ${m}월`.replace('년', lang === 'ko' ? '년' : '年').replace('월', lang === 'ko' ? '월' : '月')
}

export function formatMd(lang: Lang, d: Date): string {
  const m = d.getMonth() + 1
  const day = d.getDate()
  return lang === 'en' ? `${MONTHS_EN[m - 1]} ${day}` : `${m}.${day}`
}

export function formatDayShort(lang: Lang, offset: number, d: Date): string {
  if (offset === 0) return { ko: '오늘', en: 'Today', ja: '今日', zh: '今天' }[lang]
  if (offset === 1) return { ko: '내일', en: 'Tmrw', ja: '明日', zh: '明天' }[lang]
  if (offset === 2) return { ko: '모레', en: '+2d', ja: '明後日', zh: '后天' }[lang]
  return WEEKDAYS[lang][d.getDay()]
}

export function formatDaySubject(lang: Lang, offset: number, d: Date): string {
  if (offset === 0) return { ko: '오늘', en: 'Today', ja: '今日', zh: '今天' }[lang]
  if (offset === 1) return { ko: '내일', en: 'Tomorrow', ja: '明日', zh: '明天' }[lang]
  if (offset === 2) return { ko: '모레', en: 'In 2 days', ja: '明後日', zh: '后天' }[lang]
  return formatMd(lang, d)
}

export function formatHour(lang: Lang, h: number): string {
  if (lang === 'en') {
    if (h === 0) return '12 AM'
    if (h === 12) return '12 PM'
    return h < 12 ? `${h} AM` : `${h - 12} PM`
  }
  if (lang === 'ja' || lang === 'zh') return `${h}:00`
  if (h === 0) return '자정'
  if (h === 12) return '낮 12시'
  return h < 12 ? `오전 ${h}시` : `오후 ${h - 12}시`
}

export function formatShortHour(lang: Lang, h: number): string {
  if (lang === 'en') return `${h}:00`
  if (lang === 'ja' || lang === 'zh') return `${h}時`.replace('時', lang === 'ja' ? '時' : '点')
  return `${h}시`
}

export function formatHourRange(lang: Lang, s: number, e: number): string {
  if (s === e) return formatHour(lang, s)
  if (lang === 'en') return `${formatHour(lang, s)}–${formatHour(lang, e)}`
  if (lang === 'ja' || lang === 'zh') return `${s}:00–${e}:00`
  const sameHalf = (s < 12) === (e < 12)
  const t = sameHalf ? `${formatHour(lang, s)}–${e > 12 ? e - 12 : e}시` : `${formatHour(lang, s)}–${formatHour(lang, e)}`
  const NBSP = String.fromCharCode(0xa0)
  const WJ = String.fromCharCode(0x2060)
  return t.split(' ').join(NBSP).split('–').join(`${WJ}–${WJ}`)
}

export function formatTimeHM(lang: Lang, hm: string): string {
  const [h, m] = hm.split(':').map(Number)
  if (lang === 'ko') return m ? `${h}:${String(m).padStart(2, '0')}` : `${h}시`
  return `${h}:${String(m).padStart(2, '0')}`
}

export function formatClock(lang: Lang, s: string): string {
  const m = s.match(/(\d{2}):(\d{2})/)
  if (!m) return s
  const h = Number(m[1])
  if (lang === 'en') {
    const ap = h < 12 ? 'AM' : 'PM'
    const h12 = h % 12 === 0 ? 12 : h % 12
    return `${h12}:${m[2]} ${ap}`
  }
  if (lang === 'ja' || lang === 'zh') return `${h}:${m[2]}`
  const ap = h < 12 ? '오전' : '오후'
  const h12 = h % 12 === 0 ? 12 : h % 12
  return `${ap} ${h12}:${m[2]}`
}

const LEVELS: Record<Lang, readonly [string, string, string, string]> = {
  ko: ['여유', '보통', '붐빔', '매우 붐빔'],
  en: ['Quiet', 'Moderate', 'Busy', 'Very Busy'],
  ja: ['余裕', '普通', '混雑', '非常に混雑'],
  zh: ['宽松', '一般', '拥挤', '非常拥挤'],
}

const LEVELS_COMPACT: Record<Lang, readonly [string, string, string, string]> = {
  ko: ['여유', '보통', '붐빔', '매우붐빔'],
  en: ['Quiet', 'Moderate', 'Busy', 'Very Busy'],
  ja: ['余裕', '普通', '混雑', '大混雑'],
  zh: ['宽松', '一般', '拥挤', '非常挤'],
}

export function levelLabel(lang: Lang, lv: Level): string {
  return LEVELS[lang][lv]
}

export function levelLabelCompact(lang: Lang, lv: Level, narrow: boolean): string {
  return narrow ? LEVELS_COMPACT[lang][lv] : LEVELS[lang][lv]
}

export function scaleBadge(lang: Lang, scale: Scale): string {
  if (scale === 'small') return ''
  if (scale === 'large') return { ko: '1만 명+', en: '10k+', ja: '1万人+', zh: '1万人+' }[lang]
  return { ko: '3천–1만 명', en: '3k–10k', ja: '3千–1万人', zh: '3千–1万人' }[lang]
}

export function scaleText(lang: Lang, scale: Scale): string {
  const map: Record<Lang, Record<Scale, string>> = {
    ko: { large: '관람객 1만 명 이상', mid: '관람객 3천–1만 명', small: '관람객 3천 명 미만' },
    en: { large: '10,000+ seats', mid: '3,000–10,000 seats', small: 'under 3,000 seats' },
    ja: { large: '観客1万人以上', mid: '観客3千〜1万人', small: '観客3千人未満' },
    zh: { large: '观众1万人以上', mid: '观众3千–1万人', small: '观众3千人以下' },
  }
  return map[lang][scale]
}

const GATE_MAP: Record<string, Record<Lang, { full: string; badge: string; short: string }>> = {
  북2: {
    ko: { full: '북2문', badge: '북2문', short: '북2' },
    en: { full: 'North Gate 2', badge: 'North 2', short: 'N2' },
    ja: { full: '北2門', badge: '北2門', short: '北2' },
    zh: { full: '北2门', badge: '北2门', short: '北2' },
  },
  동2: {
    ko: { full: '동2문', badge: '동2문', short: '동2' },
    en: { full: 'East Gate 2', badge: 'East 2', short: 'E2' },
    ja: { full: '東2門', badge: '東2門', short: '東2' },
    zh: { full: '东2门', badge: '东2门', short: '东2' },
  },
  남2: {
    ko: { full: '남2문', badge: '남2문', short: '남2' },
    en: { full: 'South Gate 2', badge: 'South 2', short: 'S2' },
    ja: { full: '南2門', badge: '南2門', short: '南2' },
    zh: { full: '南2门', badge: '南2门', short: '南2' },
  },
  남3: {
    ko: { full: '남3문', badge: '남3문', short: '남3' },
    en: { full: 'South Gate 3', badge: 'South 3', short: 'S3' },
    ja: { full: '南3門', badge: '南3門', short: '南3' },
    zh: { full: '南3门', badge: '南3门', short: '南3' },
  },
  남4: {
    ko: { full: '남4문', badge: '남4문', short: '남4' },
    en: { full: 'South Gate 4', badge: 'South 4', short: 'S4' },
    ja: { full: '南4門', badge: '南4門', short: '南4' },
    zh: { full: '南4门', badge: '南4门', short: '南4' },
  },
  서1: {
    ko: { full: '서1문', badge: '서1문', short: '서1' },
    en: { full: 'West Gate 1', badge: 'West 1', short: 'W1' },
    ja: { full: '西1門', badge: '西1門', short: '西1' },
    zh: { full: '西1门', badge: '西1门', short: '西1' },
  },
  서2: {
    ko: { full: '서2문', badge: '서2문', short: '서2' },
    en: { full: 'West Gate 2', badge: 'West 2', short: 'W2' },
    ja: { full: '西2門', badge: '西2門', short: '西2' },
    zh: { full: '西2门', badge: '西2门', short: '西2' },
  },
}

export function gateName(lang: Lang, g: string): string {
  return GATE_MAP[g]?.[lang].full ?? `${g}문`
}

export function gateMapLabel(lang: Lang, g: string): string {
  return GATE_MAP[g]?.[lang].badge ?? g
}

export function gateShort(lang: Lang, g: string): string {
  return GATE_MAP[g]?.[lang].short ?? g
}

const PLACE_MAP: Record<string, Record<Exclude<Lang, 'ko'>, string>> = {
  'KSPO DOME': { en: 'KSPO DOME', ja: 'KSPO DOME', zh: 'KSPO DOME' },
  '티켓링크 라이브 아레나(핸드볼경기장)': { en: 'Ticketlink Live Arena (Handball)', ja: 'チケットリンクライブアリーナ', zh: 'Ticketlink Live Arena(手球馆)' },
  '티켓링크 라이브 아레나': { en: 'Ticketlink Live Arena', ja: 'チケットリンクライブアリーナ', zh: 'Ticketlink Live Arena' },
  올림픽홀: { en: 'Olympic Hall', ja: 'オリンピックホール', zh: '奥林匹克厅' },
  우리금융아트홀: { en: 'Woori Financial Art Hall', ja: 'ウリ金融アートホール', zh: '友利金融艺术厅' },
  올림픽수영경기장: { en: 'Olympic Swimming Pool', ja: 'オリンピック水泳場', zh: '奥林匹克游泳馆' },
  벨로드롬: { en: 'Velodrome', ja: 'ベロドローム', zh: '自行车馆' },
  올림픽테니스경기장: { en: 'Olympic Tennis Center', ja: 'オリンピックテニス場', zh: '奥林匹克网球中心' },
  소마미술관: { en: 'SOMA Museum', ja: 'ソマ美術館', zh: 'SOMA美术馆' },
  올림픽파크텔: { en: 'Olympic Parktel', ja: 'オリンピックパークテル', zh: '奥林匹克公园酒店' },
  몽촌토성: { en: 'Mongchontoseong', ja: '夢村土城', zh: '梦村土城' },
  평화의문: { en: 'Peace Gate', ja: '平和の門', zh: '和平之门' },
  '88호수': { en: '88 Lake', ja: '88湖', zh: '88湖' },
  몽촌호수: { en: 'Mongchon Lake', ja: '夢村湖', zh: '梦村湖' },
  올림픽공원역: { en: 'Olympic Park Stn.', ja: 'オリンピック公園駅', zh: '奥林匹克公园站' },
  한성백제역: { en: 'Hanseong Baekje Stn.', ja: '漢城百済駅', zh: '汉城百济站' },
  몽촌토성역: { en: 'Mongchontoseong Stn.', ja: '夢村土城駅', zh: '梦村土城站' },
  위례성대로: { en: 'Wiryeseong-daero', ja: '慰礼城大路', zh: '慰礼城大路' },
  올림픽로: { en: 'Olympic-ro', ja: 'オリンピック路', zh: '奥林匹克路' },
}

export function translatePlace(lang: Lang, raw: string): string {
  const clean = raw.replace('올림픽공원 ', '').trim()
  if (lang === 'ko') return clean
  return PLACE_MAP[clean]?.[lang] ?? clean
}

const HOLIDAY_MAP: Record<string, Record<Exclude<Lang, 'ko'>, string>> = {
  신정: { en: "New Year's Day", ja: '元日', zh: '元旦' },
  설날: { en: 'Lunar New Year', ja: '旧正月 (ソルラル)', zh: '春节' },
  삼일절: { en: 'Independence Movement Day', ja: '三一節', zh: '三一节' },
  어린이날: { en: "Children's Day", ja: 'こどもの日', zh: '儿童节' },
  부처님오신날: { en: "Buddha's Birthday", ja: '釈迦誕生日', zh: '佛诞日' },
  현충일: { en: 'Memorial Day', ja: '顕忠日', zh: '显忠日' },
  광복절: { en: 'Liberation Day', ja: '光復節', zh: '光复节' },
  추석: { en: 'Chuseok', ja: '秋夕 (チュソク)', zh: '中秋节' },
  개천절: { en: 'National Foundation Day', ja: '開天節', zh: '开天节' },
  한글날: { en: 'Hangul Day', ja: 'ハングルの日', zh: '韩文节' },
  기독탄신일: { en: 'Christmas Day', ja: 'クリスマス', zh: '圣诞节' },
  대체공휴일: { en: 'Substitute Holiday', ja: '振替休日', zh: '补休日' },
}

export function translateHoliday(lang: Lang, name: string | null): string | null {
  if (!name || lang === 'ko') return name
  return HOLIDAY_MAP[name]?.[lang] ?? name
}

const PEOPLE_LEVEL: Record<string, Record<Exclude<Lang, 'ko'>, string>> = {
  여유: { en: 'Quiet', ja: '余裕', zh: '宽松' },
  보통: { en: 'Moderate', ja: '普通', zh: '一般' },
  '약간 붐빔': { en: 'Slightly Busy', ja: 'やや混雑', zh: '略显拥挤' },
  붐빔: { en: 'Busy', ja: '混雑', zh: '拥挤' },
  '매우 붐빔': { en: 'Very Busy', ja: '非常に混雑', zh: '非常拥挤' },
}

export function translatePeopleLevel(lang: Lang, lv: string): string {
  if (lang === 'ko') return lv
  return PEOPLE_LEVEL[lv]?.[lang] ?? lv
}

export function formatWeatherHour(lang: Lang, w: WeatherHour): string {
  const skyMap: Record<Lang, Record<'rain' | 'sleet' | 'snow' | 'overcast' | 'cloudy' | 'clear', string>> = {
    ko: { rain: '비', sleet: '비나 눈', snow: '눈', overcast: '흐림', cloudy: '구름 많음', clear: '맑음' },
    en: { rain: 'Rain', sleet: 'Rain/Snow', snow: 'Snow', overcast: 'Overcast', cloudy: 'Mostly Cloudy', clear: 'Clear' },
    ja: { rain: '雨', sleet: 'みぞれ', snow: '雪', overcast: '曇り', cloudy: '雲多め', clear: '晴れ' },
    zh: { rain: '雨', sleet: '雨夹雪', snow: '雪', overcast: '阴', cloudy: '多云', clear: '晴' },
  }
  const key =
    w.pty === 1 || w.pty === 4
      ? 'rain'
      : w.pty === 2
        ? 'sleet'
        : w.pty === 3
          ? 'snow'
          : w.sky >= 4
            ? 'overcast'
            : w.sky === 3
              ? 'cloudy'
              : 'clear'
  const tmp = w.tmp === null ? '' : `${Math.round(w.tmp)}°`
  return [tmp, skyMap[lang][key]].filter(Boolean).join(' ')
}

export function formatDayWeatherLine(lang: Lang, w: DayWeather): string {
  const skyMap: Record<Lang, Record<string, string>> = {
    ko: { '비·눈': '비·눈', 흐림: '흐림', 맑음: '맑음' },
    en: { '비·눈': 'Rain/Snow', 흐림: 'Cloudy', 맑음: 'Clear' },
    ja: { '비·눈': '雨・雪', 흐림: '曇り', 맑음: '晴れ' },
    zh: { '비·눈': '雨/雪', 흐림: '阴/多云', 맑음: '晴' },
  }
  const sky = skyMap[lang][w.sky] ?? w.sky
  const t = w.tmin !== null && w.tmax !== null ? `${w.tmin}°/${w.tmax}°` : ''
  const pop =
    w.pop !== null && w.pop > 0
      ? {
          ko: `강수확률 최고 ${w.pop}%`,
          en: `Max rain chance ${w.pop}%`,
          ja: `降水確率 最大${w.pop}%`,
          zh: `最高降水概率 ${w.pop}%`,
        }[lang]
      : ''
  const prefix = { ko: '날씨 ', en: 'Weather · ', ja: '天気 · ', zh: '天气 · ' }[lang]
  return prefix + [sky, t, pop].filter(Boolean).join(' · ')
}

export function venueGuideText(lang: Lang, id: VenueId): { label: string; subway: string } {
  const data: Record<VenueId, Record<Lang, { label: string; subway: string }>> = {
    all: {
      ko: { label: '전체 공원', subway: '올림픽공원역(5·9호선) · 몽촌토성역(8호선) · 한성백제역(9호선)' },
      en: { label: 'All Park', subway: 'Olympic Park (Lines 5 & 9) · Mongchontoseong (Line 8) · Hanseong Baekje (Line 9)' },
      ja: { label: '公園全体', subway: 'オリンピック公園駅(5・9号線) ・ 夢村土城駅(8号線) ・ 漢城百済駅(9号線)' },
      zh: { label: '整个公园', subway: '奥林匹克公园站(5·9号线) · 梦村土城站(8号线) · 汉城百济站(9号线)' },
    },
    kspo: {
      ko: { label: 'KSPO DOME', subway: '올림픽공원역(5·9호선) 3번 출구 도보 약 10분' },
      en: { label: 'KSPO DOME', subway: 'Olympic Park Stn. (Lines 5 & 9) Exit 3, ~10 min walk' },
      ja: { label: 'KSPO DOME', subway: 'オリンピック公園駅(5・9号線) 3番出口 徒歩約10分' },
      zh: { label: 'KSPO DOME', subway: '奥林匹克公园站(5·9号线) 3号口 步行约10分钟' },
    },
    arena: {
      ko: { label: '라이브 아레나', subway: '올림픽공원역(5·9호선) 3번 출구 도보 약 10분' },
      en: { label: 'Live Arena', subway: 'Olympic Park Stn. (Lines 5 & 9) Exit 3, ~10 min walk' },
      ja: { label: 'ライブアリーナ', subway: 'オリンピック公園駅(5・9号線) 3番出口 徒歩約10分' },
      zh: { label: 'Live Arena', subway: '奥林匹克公园站(5·9号线) 3号口 步行约10分钟' },
    },
    hall: {
      ko: { label: '올림픽홀', subway: '올림픽공원역(5·9호선) 3번 출구 도보 약 10분' },
      en: { label: 'Olympic Hall', subway: 'Olympic Park Stn. (Lines 5 & 9) Exit 3, ~10 min walk' },
      ja: { label: 'オリンピックホール', subway: 'オリンピック公園駅(5・9号線) 3番出口 徒歩約10分' },
      zh: { label: '奥林匹克厅', subway: '奥林匹克公园站(5·9号线) 3号口 步行约10分钟' },
    },
    woori: {
      ko: { label: '우리금융아트홀', subway: '올림픽공원역(5·9호선) 도보 약 12분 · 한성백제역(9호선) 도보 약 13분' },
      en: { label: 'Woori Art Hall', subway: 'Olympic Park Stn. (~12 min walk) · Hanseong Baekje Stn. (~13 min walk)' },
      ja: { label: 'ウリ金融アートホール', subway: 'オリンピック公園駅 徒歩約12分 ・ 漢城百済駅 徒歩約13分' },
      zh: { label: '友利金融艺术厅', subway: '奥林匹克公园站 步行约12分钟 · 汉城百济站 步行约13分钟' },
    },
    soma: {
      ko: { label: '소마미술관·몽촌토성', subway: '몽촌토성역(8호선) 1번 출구 · 한성백제역(9호선) 2번 출구' },
      en: { label: 'SOMA · Mongchon', subway: 'Mongchontoseong Stn. (Line 8) Exit 1 · Hanseong Baekje Stn. (Line 9) Exit 2' },
      ja: { label: 'ソマ美術館・夢村土城', subway: '夢村土城駅(8号線) 1番出口 ・ 漢城百済駅(9号線) 2番出口' },
      zh: { label: 'SOMA美术馆·梦村土城', subway: '梦村土城站(8号线) 1号口 · 汉城百济站(9号线) 2号口' },
    },
  }
  return data[id][lang]
}

export function parkingFeesText(lang: Lang) {
  const map: Record<Lang, { title: string; subwayLabel: string; feeLabel: string; small: string; large: string; discount: string; note: string }> = {
    ko: {
      title: '대중교통 · 주차요금 안내',
      subwayLabel: '지하철 ',
      feeLabel: '주차요금 ',
      small: '소형 최초 10분 무료 · 이후 10분당 600원 (일 최대 20,000원)',
      large: '대형 10분당 1,200원 (일 최대 24,000원)',
      discount: '경차·저공해·친환경·장애인·국가유공자·다자녀 50% 감면 (중복 불가)',
      note: '공연·콘서트 티켓 소지자에 의한 주차 요금 할인은 없습니다',
    },
    en: {
      title: 'Subway & Parking Fees',
      subwayLabel: 'Subway: ',
      feeLabel: 'Parking: ',
      small: 'Standard cars: First 10 min free, ₩600/10 min (max ₩20,000/day)',
      large: 'Large vehicles: ₩1,200/10 min (max ₩24,000/day)',
      discount: '50% off for compact/eco-friendly/disabled/veteran/multi-child vehicles (no stacking)',
      note: 'Concert tickets do not include parking discounts',
    },
    ja: {
      title: '地下鉄・駐車料金案内',
      subwayLabel: '地下鉄：',
      feeLabel: '駐車料金：',
      small: '小型 最初の10分無料・以降10分毎 600ウォン (1日最大 20,000ウォン)',
      large: '大型 10分毎 1,200ウォン (1日最大 24,000ウォン)',
      discount: '軽自動車・低公害車・障がい者・多子世帯など50%割引 (重複不可)',
      note: '公演チケット提示による駐車料金割引はありません',
    },
    zh: {
      title: '地铁与停车费指南',
      subwayLabel: '地铁：',
      feeLabel: '停车费：',
      small: '小型车前10分钟免费，之后每10分钟600韩元（单日最高20,000韩元）',
      large: '大型车每10分钟1,200韩元（单日最高24,000韩元）',
      discount: '轻型车/环保车/残障/多子女家庭享5折优惠（不可叠加）',
      note: '持演出门票不享受停车费减免',
    },
  }
  return map[lang]
}

export function datasetsText(lang: Lang) {
  if (lang === 'ko') {
    return [
      { org: '한국체육산업개발', name: '올림픽공원 입출차정보(전체구역)', role: '예보의 기준이 되는 시간대별 주차 대수와 출입문 비율', href: 'https://www.data.go.kr/data/15159093/openapi.do' },
      { org: '한국체육산업개발', name: '올림픽공원 차량입출차·공연·날씨 연계 데이터', role: '2025년 공연명·관람객 수·공연 시간대', href: 'https://www.data.go.kr/data/15164822/openapi.do' },
      { org: '한국체육산업개발', name: '올림픽공원 실시간 주차현황', role: '지금 동2·남2·북2문 주차장에 있는 차량 수', href: 'https://www.data.go.kr/data/15168686/openapi.do' },
      { org: '한국체육산업개발', name: '올림픽공원 공연/행사 일정안내', role: '2주 안의 공연, 공연장 규모와 날짜별 시작 시각', href: 'https://www.ksponco.or.kr/olympicpark/menu.es?mid=a20301010000' },
      { org: '서울특별시', name: '서울시 실시간 도시데이터 (올림픽공원)', role: '지금 공원 안 인구 범위와 혼잡도', href: 'https://data.seoul.go.kr/dataList/OA-21778/A/1/datasetView.do' },
      { org: '기상청', name: '단기예보 조회서비스', role: '고른 시간의 기온·하늘·강수확률, 비·눈 예보 시각', href: 'https://www.data.go.kr/data/15084084/openapi.do' },
      { org: '기상청', name: '중기예보 조회서비스', role: '4–10일 뒤 오전·오후 강수확률과 최저·최고기온', href: 'https://www.data.go.kr/data/15059468/openapi.do' },
      { org: '기상청', name: '지상(종관, ASOS) 시간자료 (서울)', role: '2025년 비 온 시간대의 주차 감소율 계산', href: 'https://www.data.go.kr/data/15057210/openapi.do' },
      { org: '한국천문연구원', name: '특일 정보', role: '공휴일 날짜, 2025년 공휴일의 주차 감소율 계산', href: 'https://www.data.go.kr/data/15012690/openapi.do' },
    ]
  }
  const tr: Record<Exclude<Lang, 'ko'>, { org: string; name: string; role: string }[]> = {
    en: [
      { org: 'KSPO&CO', name: 'Olympic Park Entry/Exit Records (All Gates)', role: 'Hourly parked vehicle counts & gate shares for baseline model' },
      { org: 'KSPO&CO', name: 'Parking · Concert · Weather Linked Dataset', role: '2025 concert titles, attendance, and show hours' },
      { org: 'KSPO&CO', name: 'Olympic Park Live Parking Status', role: 'Current vehicles at East 2, South 2, and North 2 gates' },
      { org: 'KSPO&CO', name: 'Olympic Park Concert & Event Schedule', role: 'Upcoming shows, venue capacity, and per-day start times' },
      { org: 'Seoul Metro Gov.', name: 'Seoul Real-Time City Data (Olympic Park)', role: 'Live park crowd range, level, and 12-hour forecast' },
      { org: 'KMA', name: 'Short-Term Forecast OpenAPI', role: 'Hourly temperature, sky, rain probability & precipitation hours' },
      { org: 'KMA', name: 'Mid-Term Forecast OpenAPI', role: 'AM/PM rain chance and min/max temps for days +4 to +10' },
      { org: 'KMA', name: 'ASOS Hourly Surface Observations (Seoul)', role: '2025 rainy-hour parking reduction factor calculation' },
      { org: 'KASI', name: 'Korea Special Days (Public Holidays)', role: 'Holiday calendar & 2025 holiday parking reduction factor' },
    ],
    ja: [
      { org: '韓国体育産業開発', name: 'オリンピック公園 入出車情報(全区域)', role: '予報基準となる時間帯別の駐車台数とゲート比率' },
      { org: '韓国体育産業開発', name: '入出車・公演・天気 連携データ', role: '2025年の公演名・観客数・公演時間帯' },
      { org: '韓国体育産業開発', name: 'オリンピック公園 リアルタイム駐車状況', role: '現在の東2・南2・北2門エリア駐車台数' },
      { org: '韓国体育産業開発', name: 'オリンピック公園 公演/行事スケジュール', role: '今後の公演、会場規模と日付別の開始時刻' },
      { org: 'ソウル特別市', name: 'リアルタイム都市データ (オリンピック公園)', role: '現在の園内推定人数と混雑度・12時間予測' },
      { org: '気象庁', name: '短期予報照会サービス', role: '時間帯別の気温・天気・降水確率と雨雪予報' },
      { org: '気象庁', name: '中期予報照会サービス', role: '4〜10日後の午前/午後降水確率・最低/最高気温' },
      { org: '気象庁', name: '地上(ASOS)時間資料 (ソウル)', role: '2025年の降雨時間帯における駐車減少率の算出' },
      { org: '韓国天文研究院', name: '祝日情報 (特日情報)', role: '祝日カレンダーと2025年祝日の駐車減少率算出' },
    ],
    zh: [
      { org: '韩国体育产业开发', name: '奥林匹克公园 进出场车辆信息(全区域)', role: '用于基准模型的小时段在场车辆数与各入口比例' },
      { org: '韩国体育产业开发', name: '进出场·演出·天气 关联数据', role: '2025年演出名称、观众人数与演出时段' },
      { org: '韩国体育产业开发', name: '奥林匹克公园 实时停车现况', role: '当前东2·南2·北2门停车场在场车辆数' },
      { org: '韩国体育产业开发', name: '奥林匹克公园 演出/活动日程', role: '近期演出、场馆规模及每日开演时间' },
      { org: '首尔特别市', name: '实时城市数据 (奥林匹克公园)', role: '园内当前实时人流范围、拥挤等级及12小时预测' },
      { org: '韩国气象厅', name: '短期天气预报 OpenAPI', role: '逐小时气温、天气、降水概率及雨雪预报时段' },
      { org: '韩国气象厅', name: '中期天气预报 OpenAPI', role: '未来4–10天上午/下午降水概率及最低/最高气温' },
      { org: '韩国气象厅', name: '地面气象(ASOS)逐小时资料(首尔)', role: '计算2025年降雨时段停车减少比例' },
      { org: '韩国天文研究院', name: '法定节假日信息', role: '节假日日期及2025年节假日停车减少比例计算' },
    ],
  }
  const hrefs = [
    'https://www.data.go.kr/data/15159093/openapi.do',
    'https://www.data.go.kr/data/15164822/openapi.do',
    'https://www.data.go.kr/data/15168686/openapi.do',
    'https://www.ksponco.or.kr/olympicpark/menu.es?mid=a20301010000',
    'https://data.seoul.go.kr/dataList/OA-21778/A/1/datasetView.do',
    'https://www.data.go.kr/data/15084084/openapi.do',
    'https://www.data.go.kr/data/15059468/openapi.do',
    'https://www.data.go.kr/data/15057210/openapi.do',
    'https://www.data.go.kr/data/15012690/openapi.do',
  ]
  return tr[lang].map((item, i) => ({ ...item, href: hrefs[i] }))
}

export const T = {
  ko: {
    brand: '올팍 언제 갈까',
    brandShort: '올팍 언제 갈까',
    loading: '예보를 불러오는 중이에요',
    navForecast: '예보',
    navSchedule: '공연 일정',
    navScheduleShort: '일정',
    navGates: '출입문·시설',
    navGatesShort: '출입문',
    navShows: '공연 영향',
    navShowsShort: '영향',
    navMethod: '데이터',
    footerSource: '출처: 한국체육산업개발(주) 공공데이터(공공데이터포털·문화공공데이터광장), 기상청 단기·중기예보·ASOS, 한국천문연구원 특일 정보, 서울시 실시간 도시데이터. 예보는 과거 기록에 기반한 추정이에요',
    footerComp: '2026 공공데이터 활용 경진대회 출품작',
    quietTime: '한산한 시간',
    recGateAt: (h: string) => `${h} 추천 출입문`,
    moreShows: (n: number) => `외 ${n}건`,
    liveParking: '지금 주차 (동2·남2·북2문)',
    livePeople: '지금 공원 안 사람',
    carUnit: '대',
    peopleUnit: '명',
    asOf: (t: string) => `${t} 기준`,
    noWeatherYet: '이 날은 아직 날씨 예보가 없어요',
    toggleLiveCal: '실시간 주차 반영',
    toggleShowOn: '공연 영향 반영',
    toggleShowSim: '저녁 공연이 있는 날로 보기',
    showRangeDefault: '공연 시간대',
    showRangeStart: (h: string) => `${h} 공연`,
    expectedParkingAt: (h: string) => `${h} 예상 주차`,
    midPopNote: (isAm: boolean, pop: number) => `${isAm ? '오전' : '오후'} 강수확률 ${pop}% (중기예보)`,
    weatherPrefix: '날씨 ',
    popRate: (p: number) => ` · 강수확률 ${p}%`,
    seoulPopForecast: (lv: string, min: string, max: string) => `서울시 인구 예측 · ${lv} (${min}–${max}명)`,
    transitWarn: '혼잡이 큰 시간이에요. 지하철 5·9호선 올림픽공원역 이용을 권해요',
    rainLegend: '비·눈 예보',
    chartNow: '지금',
    chartAria: '시간대별 예상 혼잡도 막대그래프',
    hourSelectLabel: '시간 선택',
    schedTitle: '다가오는 공연',
    schedDesc: '올림픽공원 공연 일정이에요. 2주 안의 공연은 누르면 그날 예보로 이동해요',
    viewList: '목록',
    viewCalendar: '달력',
    oneDay: '하루',
    nextDayLabel: (txt: string, wd: string) => `다음 ${txt} (${wd})`,
    goForecast: '예보 보기 →',
    goForecastBtn: '이 날 예보 보기 →',
    detailLink: '상세 ↗',
    fold: '접기',
    showMore: (n: number) => `${n}개 더 보기`,
    prevMonth: '이전 달',
    nextMonth: '다음 달',
    calToday: '오늘',
    calShowsCount: (n: number) => `공연 ${n}건`,
    calNoShow: '예정된 공연 없음',
    calStartSuffix: ' 시작',
    schedSource: '출처: 한국체육산업개발 올림픽공원 공연/행사 일정안내. 시작 시각은 일정의 안내 글에서 읽었어요',
    gatesTitle: '어느 문으로 들어갈까',
    gatesDesc: (rows: string, h: string) =>
      `2025년 차량 ${rows}대의 입차 기록에서 ${h}에 각 출입문으로 들어온 비율이에요. 그래프에서 다른 시간을 누르거나 가려는 곳을 고르면 추천 문이 바뀌어요`,
    locWatch: '내 위치 보기',
    locFinding: '위치 찾는 중…',
    locTracking: '내 위치 추적 중 · 끄기',
    locUnsupported: '이 브라우저는 위치 기능을 지원하지 않아요',
    locErr1: '위치 권한이 거부되었어요. 브라우저 설정에서 위치 권한을 허용해 주세요',
    locErr2: '현재 위치 신호를 잡지 못했어요. 잠시 후 다시 시도해 주세요',
    locErr3: '위치 확인 시간이 초과되었어요. 다시 시도해 주세요',
    locErrOther: '위치를 불러오지 못했어요',
    locInside: (acc: number) => `내 위치 표시 중 (오차 ±${acc}m)`,
    locOutside: (dist: string) => `현재 공원 밖(약 ${dist})에 있어요`,
    locNearest: (gate: string, dist: string) => `가장 가까운 문 ${gate}(약 ${dist})`,
    locRec: (gate: string, dist: string) => `추천 ${gate}(약 ${dist})`,
    locMapCaveat: '약도는 축척이 없는 안내도라 실제 위치와 약간의 오차가 있을 수 있어요',
    mapDefaultCaveat: '공원 주차 안내도의 배치를 따라 그린 약도예요. 원이 클수록 그 시간에 많이 들어온 문이에요',
    mapAria: '올림픽공원 약도와 차량 출입문 위치',
    mapRecBadge: '추천',
    mapMyLoc: '내 위치',
    mapMyDir: (d: string) => `내 위치 방향 · ${d}`,
    gateListTitle: (h: string) => `${h} 출입문별 입차 비율`,
    gateListVenueSuffix: (v: string) => ` · ${v} 기준`,
    nearBadge: '가까움',
    distApprox: (d: string) => `약 ${d}`,
    relQuiet: '평소보다 한산',
    relBusy: '평소보다 붐빔',
    relNormal: '평소 수준',
    gateRuleAll: '추천 문은 이용 비율 3% 이상인 문 중에서, 이 시간에 평소보다 가장 한산한 문이에요',
    gateRuleVenue: (v: string, gs: string) => `${v}에서 가까운 문(${gs}) 중 이 시간에 평소보다 가장 한산한 문을 추천해요`,
    modeGates: '출입문·주차',
    modeCare: '화장실·수유·장애인·응급',
    facAll: '전체',
    facRestroom: '화장실',
    facNursing: '수유실',
    facWheelchair: '휠체어·장애인',
    facEmergency: '응급·안내센터',
    badgeAccessibleWc: '장애인 화장실',
    badgeNursing: '수유실',
    badgeWheelchairRental: '휠체어 무상대여',
    badgeAed: 'AED·응급지원',
    careTitle: '편의·응급시설 & 공원 안 길 안내',
    careDesc: '필요한 시설을 고르면 지도에서 크게 볼 수 있어요. 내 위치를 켜면 약도 위 예상 경로를 함께 표시해요.',
    routeActiveBadge: '내 위치 기준 · 약도 예상 경로',
    routeDemoBadge: '체험 위치 · 실제 GPS 아님',
    routeSummary: (dist: string, walkMin: number, wheelMin: number) => `약 ${dist} · 도보 약 ${walkMin}분 · 휠체어 약 ${wheelMin}분`,
    routeDirLabel: (compass: string) => `${compass} 방면`,
    compassDirs: ['북쪽', '북동쪽', '동쪽', '남동쪽', '남쪽', '남서쪽', '서쪽', '북서쪽'] as readonly string[],
    routeFromMe: '현재 위치',
    routeWaypointsLabel: '이동 경로',
    routeOutsideHint: (dist: string) =>
      `현재 약도 범위 밖(공원 중심까지 약 ${dist})이에요. 공원 안에서는 내 위치 기준 예상 경로를 볼 수 있어요.`,
    routeOffHint: '내 위치를 켜면 공원 안에서 가까운 시설과 약도 위 예상 경로를 확인할 수 있어요.',
    demoStartLabel: '공원 안 길안내 체험',
    demoKspo: 'KSPO DOME 앞',
    demoPeace: '평화의광장',
    demoStop: '체험 종료',
    openExternalMap: '구글 지도 길찾기',
    callAction: '전화',
    nearestBadge: '가장 가까움',
    emergencyBarTitle: '응급·안내 바로 연결',
    emergencyAedNote: '응급 상황 시 119 또는 가까운 안내센터·공연장 데스크로 즉시 연락해 주세요.',
    facilityListCount: (n: number) => `표시 시설 ${n}곳`,
    mapGoalBadge: '목적지',
    mapDestinationLabel: '지도에서 볼 시설',
    careCaveat: '시설 위치·경로·시간은 약도 기반 추정이에요. 실제 보행로와 계단·경사 여부는 현장 확인이 필요해요.',
    showsTitle: '공연이 있는 날은 얼마나 붐볐을까',
    showsDesc: (n: string) => `2025년 공연 ${n}건의 시간대를, 공연이 없던 같은 요일·같은 시각과 비교했어요`,
    showsCardLabel: '공연 시간대 주차',
    showsCardSub: '공연이 없는 같은 요일·시각 대비',
    showsCardFoot: (h: string) => `공연 기록 ${h}개 시간대 기준. 공연명과 관람객 수는 한국체육산업개발 연계 데이터, 주차는 전체구역 입출차 데이터에서 계산했어요`,
    showsRankTitle: '주차가 가장 많이 늘었던 공연',
    showsAndOthers: (n: number) => `외 ${n}건`,
    showsAud: (n: string) => `관람객 ${n}명`,
    methodTitle: '데이터와 계산 방법',
    methodSources: '사용한 공공데이터',
    methodHow: '예보는 이렇게 계산해요',
    steps: [
      '2025년 입출차 기록으로 시간마다 주차장에 있던 차를 셉니다',
      '공연이 없던 날만 모아 요일·시각별 중앙값으로 기준표를 만듭니다',
      '2025년 공연 일정의 시작 시각을 읽어, 공연장 규모·평일/주말별로 시작 몇 시간 전후에 주차가 기준표보다 얼마나 달랐는지 구합니다. 앞으로의 공연도 일정의 시작 시각에 맞춰 그 비율을 곱합니다. 비 온 시간대와 공휴일도 같은 방식으로 비교해 비 예보가 있는 시각과 공휴일을 낮춥니다',
      '혼잡 등급은 낮 시간 주차 대수의 상위 50·25·10% 기준으로 나눕니다',
      '당일에는 동2·남2·북2문 실시간 주차 대수와 기준 예상의 차이를 향후 3시간 예보에 감쇠 반영합니다',
    ],
    valTitle: (d: number, h: string) => `2025년 실제 기록 검증 (${d}일 · ${h}시간)`,
    valWithin1: '혼잡 등급 ±1단계',
    valExact: '4단계 정확 일치',
    valMedApe: '중앙 오차율',
    valDetail: (bMae: number, fMae: number, hbMae: number, hfMae: number, sbMae: number, sfMae: number) =>
      `공연·비·공휴일 보정으로 평균 오차(MAE)가 ${bMae}대→${fMae}대(공휴일 ${hbMae}대→${hfMae}대, 공연 저녁 ${sbMae}대→${sfMae}대)로 줄었어요`,
    statRows: '입차 기록',
    statDays: '분석 일수',
    statDaysUnit: (d: number) => `${d}일`,
    statPeriod: '기간',
    caveatIncomplete: '데이터 수집이 아직 끝나지 않아 일부 기간만 반영했어요. 월별 보정은 수집이 끝난 뒤 켭니다',
    caveatSampled: (ms: string) =>
      `원본에서 ${ms}은 한 달에 65,534건까지만 담겨 있어 주차 대수 계산에서 뺐고, 출입문 비율에만 썼어요. 매달 말일과 11월 8–30일 기록은 원본에 없어요`,
  },
  en: {
    brand: 'Olpark Forecast',
    brandShort: 'Olpark',
    loading: 'Loading forecast…',
    navForecast: 'Forecast',
    navSchedule: 'Shows',
    navScheduleShort: 'Shows',
    navGates: 'Gates & Care',
    navGatesShort: 'Gates',
    navShows: 'Impact',
    navShowsShort: 'Impact',
    navMethod: 'Data',
    footerSource: 'Sources: KSPO&CO Public Data (data.go.kr & Culture Data), KMA Short/Mid-Term Forecast & ASOS, KASI Holidays, Seoul Real-Time City Data. Estimates are based on 2025 historical logs.',
    footerComp: '2026 KSPO&CO Public Data Utilization Contest Entry',
    quietTime: 'Quietest hour',
    recGateAt: (h: string) => `Best gate at ${h}`,
    moreShows: (n: number) => `+${n} more`,
    liveParking: 'Live parking (E2 · S2 · N2)',
    livePeople: 'People in park now',
    carUnit: 'cars',
    peopleUnit: '',
    asOf: (t: string) => `As of ${t}`,
    noWeatherYet: 'Weather forecast is not available for this date yet',
    toggleLiveCal: 'Live parking adjust',
    toggleShowOn: 'Concert impact',
    toggleShowSim: 'Simulate evening concert',
    showRangeDefault: 'Concert hours',
    showRangeStart: (h: string) => `Show at ${h}`,
    expectedParkingAt: (h: string) => `Expected parked cars at ${h}`,
    midPopNote: (isAm: boolean, pop: number) => `${isAm ? 'AM' : 'PM'} rain probability ${pop}% (mid-term forecast)`,
    weatherPrefix: 'Weather ',
    popRate: (p: number) => ` · Rain ${p}%`,
    seoulPopForecast: (lv: string, min: string, max: string) => `Seoul crowd forecast · ${lv} (${min}–${max})`,
    transitWarn: 'Peak congestion expected. Subway Lines 5 & 9 (Olympic Park Stn.) recommended.',
    rainLegend: 'Rain/Snow',
    chartNow: 'Now',
    chartAria: 'Hourly expected parking congestion bar chart',
    hourSelectLabel: 'Select hour',
    schedTitle: 'Upcoming Shows',
    schedDesc: 'Olympic Park concert schedule. Tap any show within 14 days to jump to its forecast.',
    viewList: 'List',
    viewCalendar: 'Calendar',
    oneDay: '1 day',
    nextDayLabel: (txt: string, wd: string) => `Next ${txt} (${wd})`,
    goForecast: 'Forecast →',
    goForecastBtn: 'View forecast →',
    detailLink: 'Info ↗',
    fold: 'Show less',
    showMore: (n: number) => `Show ${n} more`,
    prevMonth: 'Previous month',
    nextMonth: 'Next month',
    calToday: 'Today',
    calShowsCount: (n: number) => `${n} show${n > 1 ? 's' : ''}`,
    calNoShow: 'No scheduled shows',
    calStartSuffix: '',
    schedSource: 'Source: KSPO&CO Olympic Park Event Schedule. Start times are parsed from event notices.',
    gatesTitle: 'Which Gate to Enter',
    gatesDesc: (rows: string, h: string) =>
      `Gate entry shares at ${h} from ${rows} vehicle records in 2025. Pick another hour above or choose your destination below.`,
    locWatch: 'My Location',
    locFinding: 'Locating…',
    locTracking: 'Tracking · Stop',
    locUnsupported: 'Geolocation is not supported by this browser',
    locErr1: 'Location permission denied. Please enable location access in browser settings.',
    locErr2: 'Unable to determine your current location. Please try again.',
    locErr3: 'Location request timed out. Please try again.',
    locErrOther: 'Could not retrieve location.',
    locInside: (acc: number) => `Live location (±${acc}m)`,
    locOutside: (dist: string) => `Outside park (~${dist} away)`,
    locNearest: (gate: string, dist: string) => `Nearest ${gate} (~${dist})`,
    locRec: (gate: string, dist: string) => `Recommended ${gate} (~${dist})`,
    locMapCaveat: 'This schematic map is not to scale; your actual position may differ slightly.',
    mapDefaultCaveat: 'Schematic layout based on the official park parking guide. Larger circles indicate higher traffic at that hour.',
    mapAria: 'Olympic Park schematic map and vehicle gate locations',
    mapRecBadge: 'Best',
    mapMyLoc: 'You',
    mapMyDir: (d: string) => `You · ${d}`,
    gateListTitle: (h: string) => `Gate share at ${h}`,
    gateListVenueSuffix: (v: string) => ` · ${v}`,
    nearBadge: 'Nearby',
    distApprox: (d: string) => `~${d}`,
    relQuiet: 'Quieter than avg',
    relBusy: 'Busier than avg',
    relNormal: 'Typical',
    gateRuleAll: 'Among gates with ≥3% traffic share, we recommend the one least congested relative to its daily average.',
    gateRuleVenue: (v: string, gs: string) => `Recommends the least congested gate near ${v} (${gs}) at this hour.`,
    modeGates: 'Gates & Parking',
    modeCare: 'WC · Nursing · Access · AED',
    facAll: 'All',
    facRestroom: 'Restrooms',
    facNursing: 'Nursing Room',
    facWheelchair: 'Wheelchair & Access',
    facEmergency: 'AED & Info Desk',
    badgeAccessibleWc: 'Accessible WC',
    badgeNursing: 'Nursing Room',
    badgeWheelchairRental: 'Free Wheelchair',
    badgeAed: 'AED / First Aid',
    careTitle: 'Accessible, Family & Emergency Facilities',
    careDesc: 'Choose a facility to see it on the enlarged map. Turn on My Location to display an estimated schematic route.',
    routeActiveBadge: 'GPS · estimated schematic route',
    routeDemoBadge: 'Preview location · Not live GPS',
    routeSummary: (dist: string, walkMin: number, wheelMin: number) => `~${dist} · ~${walkMin} min walk · ~${wheelMin} min wheelchair`,
    routeDirLabel: (compass: string) => `Head ${compass}`,
    compassDirs: ['North', 'Northeast', 'East', 'Southeast', 'South', 'Southwest', 'West', 'Northwest'] as readonly string[],
    routeFromMe: 'You',
    routeWaypointsLabel: 'Route',
    routeOutsideHint: (dist: string) =>
      `You are outside the guide map (~${dist} from the park center). Estimated schematic routes are available inside the park.`,
    routeOffHint: 'Turn on My Location inside the park to see nearby facilities and an estimated schematic route.',
    demoStartLabel: 'Preview in-park route',
    demoKspo: 'KSPO DOME',
    demoPeace: 'Peace Plaza',
    demoStop: 'End preview',
    openExternalMap: 'Google Maps Directions',
    callAction: 'Call',
    nearestBadge: 'Nearest',
    emergencyBarTitle: 'Emergency & Info Quick Call',
    emergencyAedNote: 'In an emergency, call 119 or contact the nearest info center or venue staff immediately.',
    facilityListCount: (n: number) => `${n} facilities`,
    mapGoalBadge: 'Target',
    mapDestinationLabel: 'Facility to show on map',
    careCaveat: 'Locations, routes and times are schematic estimates. Check actual paths, stairs and slopes on site.',
    showsTitle: 'How Much Busier Are Concert Days?',
    showsDesc: (n: string) => `Comparing ${n} concerts in 2025 against non-concert days at the same weekday and hour.`,
    showsCardLabel: 'Parking during show hours',
    showsCardSub: 'vs. same weekday & hour without shows',
    showsCardFoot: (h: string) => `Based on ${h} concert hours. Attendance from KSPO linked data; occupancy reconstructed from all-gate entry/exit logs.`,
    showsRankTitle: 'Top Parking Surges by Concert',
    showsAndOthers: (n: number) => `+${n} more`,
    showsAud: (n: string) => `${n} attendees`,
    methodTitle: 'Data & Methodology',
    methodSources: 'Public Datasets Used',
    methodHow: 'How the Forecast Works',
    steps: [
      'Reconstruct hourly parked vehicle counts from all 2025 entry/exit timestamps.',
      'Build a 7×24 median baseline table from non-concert hours.',
      'Parse 2025 concert start times to compute hourly impact curves by venue scale and weekday/weekend, plus rainy-hour (ASOS) and holiday (KASI) multipliers.',
      'Split 07:00–22:00 occupancy into 4 congestion levels at the 50th, 75th, and 90th percentiles.',
      'For today, compare live E2/S2/N2 gate parking with expected occupancy and decay-adjust the next 3 hours.',
    ],
    valTitle: (d: number, h: string) => `2025 Historical Backtest (${d} days · ${h} hrs)`,
    valWithin1: 'Within ±1 level',
    valExact: 'Exact 4-level',
    valMedApe: 'Median error',
    valDetail: (bMae: number, fMae: number, hbMae: number, hfMae: number, sbMae: number, sfMae: number) =>
      `Adjustments cut overall MAE from ${bMae} to ${fMae} cars (holidays ${hbMae}→${hfMae}, show evenings ${sbMae}→${sfMae}).`,
    statRows: 'Entries analyzed',
    statDays: 'Days covered',
    statDaysUnit: (d: number) => `${d}d`,
    statPeriod: 'Period',
    caveatIncomplete: 'Collection incomplete; monthly factors are disabled.',
    caveatSampled: (ms: string) =>
      `Source exports for months ${ms} were capped at 65,534 rows, so they are excluded from occupancy totals and used only for gate shares. Month-end days and Nov 8–30 are missing in source.`,
  },
  ja: {
    brand: 'オルパク混雑予報',
    brandShort: 'オルパク',
    loading: '予報を読み込み中…',
    navForecast: '予報',
    navSchedule: '公演日程',
    navScheduleShort: '日程',
    navGates: '入口・施設',
    navGatesShort: '入口',
    navShows: '公演影響',
    navShowsShort: '影響',
    navMethod: 'データ',
    footerSource: '出典: 韓国体育産業開発 公共データ、韓国気象庁 短期・中期予報・ASOS、韓国天文研究院 祝日情報、ソウル市 リアルタイム都市データ。過去記録に基づく推定値です。',
    footerComp: '2026 公共データ活用コンテスト出品作',
    quietTime: '空いている時間',
    recGateAt: (h: string) => `${h} おすすめゲート`,
    moreShows: (n: number) => `ほか${n}件`,
    liveParking: '現在の駐車 (東2・南2・北2門)',
    livePeople: '現在の園内人数',
    carUnit: '台',
    peopleUnit: '人',
    asOf: (t: string) => `${t} 時点`,
    noWeatherYet: 'この日の天気予報はまだありません',
    toggleLiveCal: 'リアルタイム駐車反映',
    toggleShowOn: '公演影響を反映',
    toggleShowSim: '夜公演がある日として見る',
    showRangeDefault: '公演時間帯',
    showRangeStart: (h: string) => `${h} 開演`,
    expectedParkingAt: (h: string) => `${h} 予想駐車台数`,
    midPopNote: (isAm: boolean, pop: number) => `${isAm ? '午前' : '午後'} 降水確率 ${pop}% (中期予報)`,
    weatherPrefix: '天気 ',
    popRate: (p: number) => ` ・ 降水確率 ${p}%`,
    seoulPopForecast: (lv: string, min: string, max: string) => `ソウル市人流予測 ・ ${lv} (${min}〜${max}人)`,
    transitWarn: '混雑が予想されます。地下鉄5・9号線オリンピック公園駅の利用をおすすめします。',
    rainLegend: '雨・雪予報',
    chartNow: '現在',
    chartAria: '時間帯別の予想混雑度グラフ',
    hourSelectLabel: '時間選択',
    schedTitle: '今後の公演',
    schedDesc: 'オリンピック公園の公演予定です。2週間以内の公演を押すとその日の予報へ移動します。',
    viewList: 'リスト',
    viewCalendar: 'カレンダー',
    oneDay: '1日',
    nextDayLabel: (txt: string, wd: string) => `次回 ${txt} (${wd})`,
    goForecast: '予報を見る →',
    goForecastBtn: 'この日の予報を見る →',
    detailLink: '詳細 ↗',
    fold: '閉じる',
    showMore: (n: number) => `あと${n}件表示`,
    prevMonth: '前月',
    nextMonth: '翌月',
    calToday: '今日',
    calShowsCount: (n: number) => `公演 ${n}件`,
    calNoShow: '予定されている公演はありません',
    calStartSuffix: ' 開演',
    schedSource: '出典: 韓国体育産業開発 オリンピック公園 公演・行事日程。開始時刻は案内文から自動抽出しています。',
    gatesTitle: 'どのゲートから入るか',
    gatesDesc: (rows: string, h: string) =>
      `2025年 ${rows}台の入車記録に基づく ${h} 時点のゲート別入車割合です。グラフの時間や目的地を選ぶとおすすめが変わります。`,
    locWatch: '現在地を表示',
    locFinding: '位置取得中…',
    locTracking: '追跡中・オフ',
    locUnsupported: 'このブラウザは位置情報に対応していません',
    locErr1: '位置情報の権限が拒否されました。ブラウザ設定から許可してください。',
    locErr2: '現在地を取得できませんでした。しばらくしてから再試行してください。',
    locErr3: '位置情報の取得がタイムアウトしました。再試行してください。',
    locErrOther: '位置情報を取得できませんでした。',
    locInside: (acc: number) => `現在地表示中 (誤差 ±${acc}m)`,
    locOutside: (dist: string) => `公園外にいます (約${dist})`,
    locNearest: (gate: string, dist: string) => `最寄り ${gate}(約${dist})`,
    locRec: (gate: string, dist: string) => `おすすめ ${gate}(約${dist})`,
    locMapCaveat: '案内図は縮尺のない模式図のため、実際の位置と多少異なる場合があります。',
    mapDefaultCaveat: '公園駐車案内図の配置に基づく模式図です。円が大きいほどその時間帯に入車が多いゲートです。',
    mapAria: 'オリンピック公園案内図と車両ゲート位置',
    mapRecBadge: '推奨',
    mapMyLoc: '現在地',
    mapMyDir: (d: string) => `現在地方向 ・ ${d}`,
    gateListTitle: (h: string) => `${h} ゲート別入車割合`,
    gateListVenueSuffix: (v: string) => ` ・ ${v}`,
    nearBadge: '近い',
    distApprox: (d: string) => `約${d}`,
    relQuiet: '普段より空く',
    relBusy: '普段より混雑',
    relNormal: '普段並み',
    gateRuleAll: '利用割合3%以上のゲートのうち、この時間帯で普段より最も空いているゲートを推奨します。',
    gateRuleVenue: (v: string, gs: string) => `${v}に近いゲート(${gs})のうち、この時間に最も空いているゲートを推奨します。`,
    modeGates: 'ゲート・駐車',
    modeCare: 'トイレ・授乳・障がい者・救急',
    facAll: 'すべて',
    facRestroom: 'トイレ',
    facNursing: '授乳室',
    facWheelchair: '車いす・バリアフリー',
    facEmergency: '救急・案内所',
    badgeAccessibleWc: '多目的トイレ',
    badgeNursing: '授乳室',
    badgeWheelchairRental: '車いす無料貸出',
    badgeAed: 'AED・救護',
    careTitle: 'バリアフリー・授乳室・救急施設＆園内ルート案内',
    careDesc: '施設を選ぶと拡大地図で確認できます。現在地をオンにすると案内図上の推定ルートを表示します。',
    routeActiveBadge: '現在地基準・案内図の推定ルート',
    routeDemoBadge: '体験位置・実際のGPSではありません',
    routeSummary: (dist: string, walkMin: number, wheelMin: number) => `約${dist} ・ 徒歩約${walkMin}分 ・ 車いす約${wheelMin}分`,
    routeDirLabel: (compass: string) => `${compass}方面`,
    compassDirs: ['北', '北東', '東', '南東', '南', '南西', '西', '北西'] as readonly string[],
    routeFromMe: '現在地',
    routeWaypointsLabel: '経路',
    routeOutsideHint: (dist: string) =>
      `現在は案内図の範囲外です（公園中心まで約${dist}）。園内では推定ルートを確認できます。`,
    routeOffHint: '現在地をオンにすると、園内の近くの施設と案内図上の推定ルートを確認できます。',
    demoStartLabel: '園内ルート体験',
    demoKspo: 'KSPO DOME前',
    demoPeace: '平和の広場',
    demoStop: '体験終了',
    openExternalMap: 'Googleマップで案内',
    callAction: '電話',
    nearestBadge: '最寄り',
    emergencyBarTitle: '緊急・案内所 電話接続',
    emergencyAedNote: '緊急時は119または最寄りの案内センター・会場スタッフへご連絡ください。',
    facilityListCount: (n: number) => `表示施設 ${n}件`,
    mapGoalBadge: '目的地',
    mapDestinationLabel: '地図で表示する施設',
    careCaveat: '施設位置・ルート・時間は案内図に基づく推定です。実際の道・階段・傾斜は現地でご確認ください。',
    showsTitle: '公演日はどれくらい混雑する？',
    showsDesc: (n: string) => `2025年の公演 ${n}件の時間帯を、公演のない同じ曜日・同じ時刻と比較しました。`,
    showsCardLabel: '公演時間帯の駐車',
    showsCardSub: '公演のない同曜日・同時刻比',
    showsCardFoot: (h: string) => `公演記録 ${h}時間帯基準。観客数は連携データ、駐車台数は全区域入出車データから算出しました。`,
    showsRankTitle: '駐車が最も増えた公演',
    showsAndOthers: (n: number) => `ほか${n}件`,
    showsAud: (n: string) => `観客 ${n}人`,
    methodTitle: 'データと計算方法',
    methodSources: '使用した公共データ',
    methodHow: '予報の計算手順',
    steps: [
      '2025年の入出車記録から1時間ごとの園内駐車台数を復元します。',
      '公演のない時間帯のみを集め、曜日・時刻別の中央値で基準表を作成します。',
      '2025年公演の開演時刻を読み取り、会場規模・平日/週末別の開演前後比率、降雨(ASOS)・祝日(天文研)の減少率を反映します。',
      '混雑ランクは日中(07–22時)駐車台数の50・75・90パーセンタイルで4段階に区分します。',
      '当日はリアルタイム駐車台数(東2・南2・北2門)と基準予想の差を今後3時間へ減衰反映します。',
    ],
    valTitle: (d: number, h: string) => `2025年実績データ検証 (${d}日 ・ ${h}時間)`,
    valWithin1: '混雑度 ±1段階',
    valExact: '4段階完全一致',
    valMedApe: '誤差中央値',
    valDetail: (bMae: number, fMae: number, hbMae: number, hfMae: number, sbMae: number, sfMae: number) =>
      `各種補正により平均誤差(MAE)が ${bMae}台→${fMae}台（祝日 ${hbMae}→${hfMae}台、公演夜 ${sbMae}→${sfMae}台）に改善しました。`,
    statRows: '入車記録',
    statDays: '分析日数',
    statDaysUnit: (d: number) => `${d}日`,
    statPeriod: '期間',
    caveatIncomplete: 'データ収集途中のため一部期間のみ反映しています。',
    caveatSampled: (ms: string) =>
      `元データの${ms}は月65,534件上限で切り捨てられているため駐車台数計算から除外し、ゲート割合のみに使用しました。月末日と11月8〜30日は元データにありません。`,
  },
  zh: {
    brand: '奥林匹克公园拥挤预报',
    brandShort: '奥林匹克',
    loading: '正在加载预报…',
    navForecast: '预报',
    navSchedule: '演出',
    navScheduleShort: '演出',
    navGates: '入口与设施',
    navGatesShort: '入口',
    navShows: '影响',
    navShowsShort: '影响',
    navMethod: '数据',
    footerSource: '来源：韩国体育产业开发 公共数据、韩国气象厅 短期/中期预报与ASOS、韩国天文研究院 节假日信息、首尔市 实时城市数据。预报基于历史记录估算。',
    footerComp: '2026 公共数据应用竞赛参赛作品',
    quietTime: '最空闲时段',
    recGateAt: (h: string) => `${h} 推荐入口`,
    moreShows: (n: number) => `等${n}场`,
    liveParking: '实时停车 (东2·南2·北2门)',
    livePeople: '园内当前人数',
    carUnit: '辆',
    peopleUnit: '人',
    asOf: (t: string) => `${t} 更新`,
    noWeatherYet: '该日期暂无天气预报',
    toggleLiveCal: '结合实时停车',
    toggleShowOn: '计入演出影响',
    toggleShowSim: '按晚间有演出模拟',
    showRangeDefault: '演出时段',
    showRangeStart: (h: string) => `${h} 开演`,
    expectedParkingAt: (h: string) => `${h} 预计停车`,
    midPopNote: (isAm: boolean, pop: number) => `${isAm ? '上午' : '下午'}降水概率 ${pop}%（中期预报）`,
    weatherPrefix: '天气 ',
    popRate: (p: number) => ` · 降水概率 ${p}%`,
    seoulPopForecast: (lv: string, min: string, max: string) => `首尔人流预测 · ${lv} (${min}–${max}人)`,
    transitWarn: '该时段预计高度拥挤，建议乘坐地铁5·9号线至奥林匹克公园站。',
    rainLegend: '雨雪预报',
    chartNow: '当前',
    chartAria: '逐小时预计停车拥挤度柱状图',
    hourSelectLabel: '选择时间',
    schedTitle: '近期演出',
    schedDesc: '奥林匹克公园演出日程。点击两周内的演出可直接查看当天拥挤预报。',
    viewList: '列表',
    viewCalendar: '日历',
    oneDay: '单日',
    nextDayLabel: (txt: string, wd: string) => `下次 ${txt} (周${wd})`,
    goForecast: '查看预报 →',
    goForecastBtn: '查看当天预报 →',
    detailLink: '详情 ↗',
    fold: '收起',
    showMore: (n: number) => `展开其余 ${n} 场`,
    prevMonth: '上月',
    nextMonth: '下月',
    calToday: '今天',
    calShowsCount: (n: number) => `${n}场演出`,
    calNoShow: '当天暂无演出',
    calStartSuffix: ' 开演',
    schedSource: '来源：韩国体育产业开发 奥林匹克公园演出活动日程，开演时间解析自活动公告。',
    gatesTitle: '从哪个门进最顺畅',
    gatesDesc: (rows: string, h: string) =>
      `基于2025年 ${rows} 条入场记录统计的 ${h} 各入口占比。点击上方柱状图或选择目的地即可切换推荐入口。`,
    locWatch: '显示我的位置',
    locFinding: '定位中…',
    locTracking: '实时定位中 · 关闭',
    locUnsupported: '当前浏览器不支持定位功能',
    locErr1: '定位权限被拒绝，请在浏览器设置中允许定位权限。',
    locErr2: '无法获取当前位置信号，请稍后重试。',
    locErr3: '定位超时，请重试。',
    locErrOther: '获取位置失败。',
    locInside: (acc: number) => `实时位置显示中（误差 ±${acc}m）`,
    locOutside: (dist: string) => `当前位于公园外（约${dist}）`,
    locNearest: (gate: string, dist: string) => `最近入口 ${gate}(约${dist})`,
    locRec: (gate: string, dist: string) => `推荐 ${gate}(约${dist})`,
    locMapCaveat: '示意图非等比例地图，实际位置可能略有偏差。',
    mapDefaultCaveat: '根据公园官方停车示意图绘制。圆圈越大表示该时段车流量越高。',
    mapAria: '奥林匹克公园示意图及车辆入口位置',
    mapRecBadge: '推荐',
    mapMyLoc: '我的位置',
    mapMyDir: (d: string) => `我的方向 · ${d}`,
    gateListTitle: (h: string) => `${h} 各入口入场比例`,
    gateListVenueSuffix: (v: string) => ` · ${v}`,
    nearBadge: '较近',
    distApprox: (d: string) => `约${d}`,
    relQuiet: '较平时宽松',
    relBusy: '较平时拥挤',
    relNormal: '平时水平',
    gateRuleAll: '在占比 3% 以上的主要入口中，推荐此时相对平时最空闲的入口。',
    gateRuleVenue: (v: string, gs: string) => `在靠近${v}的入口(${gs})中，推荐此时相对平时最空闲的入口。`,
    modeGates: '入口·停车',
    modeCare: '洗手间·母婴·无障碍·急救',
    facAll: '全部',
    facRestroom: '洗手间',
    facNursing: '母婴室',
    facWheelchair: '轮椅·无障碍',
    facEmergency: '急救·问询处',
    badgeAccessibleWc: '无障碍卫生间',
    badgeNursing: '母婴室',
    badgeWheelchairRental: '免费轮椅租借',
    badgeAed: 'AED·急救支援',
    careTitle: '无障碍·母婴·急救设施与园内路线导航',
    careDesc: '选择设施即可在放大的地图上查看。开启定位后可显示示意图上的估算路线。',
    routeActiveBadge: '基于当前位置的示意图估算路线',
    routeDemoBadge: '体验位置 · 非实时GPS',
    routeSummary: (dist: string, walkMin: number, wheelMin: number) => `约${dist} · 步行约${walkMin}分钟 · 轮椅约${wheelMin}分钟`,
    routeDirLabel: (compass: string) => `朝${compass}方向`,
    compassDirs: ['北', '东北', '东', '东南', '南', '西南', '西', '西北'] as readonly string[],
    routeFromMe: '当前位置',
    routeWaypointsLabel: '途经路线',
    routeOutsideHint: (dist: string) =>
      `您当前位于示意图范围外（距公园中心约${dist}）。在园内可查看估算路线。`,
    routeOffHint: '在公园内开启定位，即可查看附近设施及示意图上的估算路线。',
    demoStartLabel: '体验园内导航',
    demoKspo: 'KSPO DOME前',
    demoPeace: '和平广场',
    demoStop: '结束体验',
    openExternalMap: 'Google 地图导航',
    callAction: '拨打',
    nearestBadge: '最近',
    emergencyBarTitle: '紧急与问询快速拨号',
    emergencyAedNote: '紧急情况请立即拨打 119 或联系最近的问询中心及场馆工作人员。',
    facilityListCount: (n: number) => `共显示 ${n} 处设施`,
    mapGoalBadge: '目的地',
    mapDestinationLabel: '地图上显示的设施',
    careCaveat: '设施位置、路线和时间均基于示意图估算。实际道路、台阶及坡度需现场确认。',
    showsTitle: '有演出的日子有多挤？',
    showsDesc: (n: string) => `将2025年 ${n} 场演出时段与无演出的同星期、同时段进行了对比。`,
    showsCardLabel: '演出时段停车',
    showsCardSub: '对比无演出同星期·同时段',
    showsCardFoot: (h: string) => `基于 ${h} 个演出小时统计。观众数来自关联数据，在场车辆数由全区域进出场记录还原。`,
    showsRankTitle: '停车增幅最高的演出',
    showsAndOthers: (n: number) => `等${n}场`,
    showsAud: (n: string) => `观众 ${n}人`,
    methodTitle: '数据与计算方法',
    methodSources: '使用的公共数据',
    methodHow: '预报计算步骤',
    steps: [
      '利用2025年进出场时间戳还原逐小时园内在场车辆数。',
      '汇总无演出时段，按星期与小时取中位数建立基准表。',
      '解析2025年演出开演时间，按场馆规模与工作日/周末计算开演前后系数，并叠加降雨(ASOS)与节假日(天文研)折减。',
      '按白天(07–22点)在场车辆数的50%·75%·90%分位数划分为4个拥挤等级。',
      '当日结合东2·南2·北2门实时停车与基准预期的偏差，对未来3小时预报进行衰减修正。',
    ],
    valTitle: (d: number, h: string) => `2025年历史数据回测 (${d}天 · ${h}小时)`,
    valWithin1: '±1等级内命中',
    valExact: '4级精准命中',
    valMedApe: '中位误差率',
    valDetail: (bMae: number, fMae: number, hbMae: number, hfMae: number, sbMae: number, sfMae: number) =>
      `叠加修正后整体平均误差(MAE)由 ${bMae}辆降至 ${fMae}辆（节假日 ${hbMae}→${hfMae}辆，演出晚间 ${sbMae}→${sfMae}辆）。`,
    statRows: '分析记录',
    statDays: '分析天数',
    statDaysUnit: (d: number) => `${d}天`,
    statPeriod: '区间',
    caveatIncomplete: '数据采集尚未完成，暂未启用月度修正。',
    caveatSampled: (ms: string) =>
      `原始数据中${ms}在65,534条处截断，因此未计入在场车辆数基准，仅用于计算入口比例；月末日及11月8–30日原始数据缺失。`,
  },
} as const
