import { ArrowLeft, Calendar, Clock, ExternalLink, MapPin, Ticket, UserCheck, Volume2 } from 'lucide-react'
import { useEffect, useState } from 'react'
import { formatMd, formatTimeHM, scaleBadge, translatePlace, useLang } from '../lib/i18n'
import { isoDate, venueScale, type ParkEvent } from '../lib/live'
import { RANGE_DAYS, addDays } from '../lib/model'
import { Card } from './ui'

const COPY = {
  ko: {
    backImpact: '혼잡 영향 보기',
    period: '공연 기간',
    time: '공연 시각',
    runtime: '관람 시간',
    age: '관람 연령',
    price: '티켓 가격',
    forecastBtn: '이 날 예보 보기',
    officialBtn: '공식 상세 페이지',
    speakBtn: '음성 듣기',
    noPoster: '공연 포스터 이미지를 불러올 수 없어요',
    startSuffix: ' 시작',
  },
  en: {
    backImpact: 'View crowd impact',
    period: 'Dates',
    time: 'Showtime',
    runtime: 'Runtime',
    age: 'Age limit',
    price: 'Ticket price',
    forecastBtn: 'View forecast for this day',
    officialBtn: 'Official event page',
    speakBtn: 'Listen',
    noPoster: 'Event poster unavailable',
    startSuffix: ' start',
  },
  ja: {
    backImpact: '混雑影響を見る',
    period: '公演期間',
    time: '開演時刻',
    runtime: '上演時間',
    age: '観覧年齢',
    price: 'チケット料金',
    forecastBtn: 'この日の予報を見る',
    officialBtn: '公式詳細ページ',
    speakBtn: '音声案内',
    noPoster: 'ポスター画像を読み込めません',
    startSuffix: ' 開演',
  },
  zh: {
    backImpact: '查看拥挤影响',
    period: '演出日期',
    time: '演出时间',
    runtime: '演出时长',
    age: '观演年龄',
    price: '门票价格',
    forecastBtn: '查看当天预报',
    officialBtn: '官方详情页',
    speakBtn: '语音播报',
    noPoster: '暂无海报图片',
    startSuffix: ' 开演',
  },
} as const

export function ShowPosterCard({
  event,
  dateIso,
  now,
  onGoForecast,
  onClose,
  onSpeak,
}: {
  event: ParkEvent
  dateIso?: string
  now: Date
  onGoForecast: (offset: number) => void
  onClose: () => void
  onSpeak?: (text: string) => void
}) {
  const { lang } = useLang()
  const c = COPY[lang]
  const [imgError, setImgError] = useState(false)

  useEffect(() => {
    setImgError(false)
  }, [event.url, event.poster])

  const sc = venueScale(event.place)
  const badge = scaleBadge(lang, sc)
  const badgeCls =
    sc === 'large'
      ? 'bg-[#e8f5ee] text-[#1b6b4b]'
      : sc === 'mid'
        ? 'bg-[#eff6ff] text-[#1d4ed8]'
        : 'bg-[#f3ecfd] text-[#6d28d9]'

  const today = isoDate(now)
  const last = isoDate(addDays(now, RANGE_DAYS - 1))

  const nextUpcoming =
    (event.starts ? Object.keys(event.starts).filter((d) => d >= today).sort()[0] : undefined) ??
    (event.end >= today ? (event.begin < today ? today : event.begin) : undefined)

  const targetIso =
    dateIso && dateIso >= event.begin && dateIso <= event.end && (!event.starts || dateIso in event.starts)
      ? dateIso
      : nextUpcoming

  const targetInRange = Boolean(targetIso && targetIso >= today && targetIso <= last)
  const targetOffset = targetIso
    ? Math.round(
        (new Date(`${targetIso}T00:00:00`).getTime() - new Date(`${today}T00:00:00`).getTime()) / 86400000,
      )
    : 0

  const dayTimes = targetIso ? event.starts?.[targetIso] : undefined
  const timeText = dayTimes?.length
    ? `${dayTimes.map((t) => formatTimeHM(lang, t)).join(', ')}${c.startSuffix}`
    : event.time

  const beginLabel = formatMd(lang, new Date(`${event.begin}T00:00:00`))
  const endLabel = formatMd(lang, new Date(`${event.end}T00:00:00`))
  const periodText = event.begin === event.end ? beginLabel : `${beginLabel} – ${endLabel}`
  const placeName = translatePlace(lang, event.place)

  const buildShowSpeech = () =>
    [
      `${event.title}.`,
      { ko: `장소는 ${placeName}입니다.`, en: `Venue: ${placeName}.`, ja: `会場は${placeName}です。`, zh: `场馆为${placeName}。` }[lang],
      `${c.period}: ${periodText}.`,
      timeText ? `${c.time}: ${timeText}.` : '',
      event.runtime ? `${c.runtime}: ${event.runtime}.` : '',
      event.age ? `${c.age}: ${event.age}.` : '',
      event.price ? `${c.price}: ${event.price}.` : '',
    ]
      .filter(Boolean)
      .join(' ')

  return (
    <Card className="p-4 sm:p-6">
      <div data-show-poster-card="">
        {/* Header: Venue + scale badge & speak/back buttons */}
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap items-center gap-1.5">
            <span className="inline-flex items-center gap-1 rounded-[7px] bg-[#f2f4f6] px-2.5 py-1 text-[12px] font-semibold text-ink">
              <MapPin size={13} aria-hidden="true" />
              {placeName}
            </span>
            {badge && <span className={`rounded-[7px] px-2 py-1 text-[11.5px] font-bold ${badgeCls}`}>{badge}</span>}
          </div>
          <div className="flex flex-wrap items-center gap-1.5">
            {onSpeak && (
              <button
                type="button"
                data-speak-card=""
                onClick={() => onSpeak(buildShowSpeech())}
                className="inline-flex min-h-9 items-center gap-1 rounded-[9px] bg-[#e8f5ee] px-2.5 py-1 text-[12.5px] font-semibold text-[#1b6b4b] transition-colors hover:bg-[#d7eee2]"
              >
                <Volume2 size={14} aria-hidden="true" />
                <span>{c.speakBtn}</span>
              </button>
            )}
            <button
              type="button"
              onClick={onClose}
              className="inline-flex min-h-9 items-center gap-1.5 rounded-[9px] border border-line bg-white px-2.5 py-1 text-[12.5px] font-semibold text-ink-2 transition-colors hover:bg-[#f2f4f6] hover:text-ink"
            >
              <ArrowLeft size={14} aria-hidden="true" />
              <span>{c.backImpact}</span>
            </button>
          </div>
        </div>

        {/* Official KSPO Concert Poster */}
        <div className="mt-4 flex min-h-[280px] items-center justify-center overflow-hidden rounded-[14px] border border-line bg-[#f8fafc] p-3 sm:min-h-[340px]">
          {event.poster && !imgError ? (
            <img
              src={event.poster}
              alt={event.title}
              referrerPolicy="no-referrer"
              onError={() => setImgError(true)}
              data-show-poster-img=""
              className="max-h-[420px] w-auto max-w-full rounded-[10px] object-contain shadow-sm"
            />
          ) : (
            <div className="flex max-w-[300px] flex-col items-center gap-2 px-4 py-10 text-center">
              <span className="rounded-full bg-[#e8f5ee] px-3 py-1 text-[11.5px] font-bold text-[#1b6b4b]">
                {translatePlace(lang, event.place)}
              </span>
              <p className="text-[17px] font-bold leading-snug text-ink">{event.title}</p>
              <p className="text-[12px] text-ink-3">{c.noPoster}</p>
            </div>
          )}
        </div>

        {/* Title & structured event facts */}
        <h3 className="mt-4 text-[18px] font-bold leading-snug tracking-[-0.02em] text-ink sm:text-[19px]">
          {event.title}
        </h3>

        <dl className="mt-3 flex flex-col gap-2 rounded-[12px] border border-line bg-[#fafbfc] p-3.5 text-[13px]">
          <div className="flex items-start gap-2.5">
            <dt className="flex w-[78px] shrink-0 items-center gap-1.5 font-semibold text-ink-2">
              <Calendar size={14} aria-hidden="true" />
              <span>{c.period}</span>
            </dt>
            <dd className="num font-medium text-ink">{periodText}</dd>
          </div>
          {timeText && (
            <div className="flex items-start gap-2.5">
              <dt className="flex w-[78px] shrink-0 items-center gap-1.5 font-semibold text-ink-2">
                <Clock size={14} aria-hidden="true" />
                <span>{c.time}</span>
              </dt>
              <dd className="min-w-0 flex-1 text-ink">{timeText}</dd>
            </div>
          )}
          {event.runtime && (
            <div className="flex items-start gap-2.5">
              <dt className="flex w-[78px] shrink-0 items-center gap-1.5 font-semibold text-ink-2">
                <Clock size={14} aria-hidden="true" />
                <span>{c.runtime}</span>
              </dt>
              <dd className="text-ink">{event.runtime}</dd>
            </div>
          )}
          {event.age && (
            <div className="flex items-start gap-2.5">
              <dt className="flex w-[78px] shrink-0 items-center gap-1.5 font-semibold text-ink-2">
                <UserCheck size={14} aria-hidden="true" />
                <span>{c.age}</span>
              </dt>
              <dd className="text-ink">{event.age}</dd>
            </div>
          )}
          {event.price && (
            <div className="flex items-start gap-2.5">
              <dt className="flex w-[78px] shrink-0 items-center gap-1.5 font-semibold text-ink-2">
                <Ticket size={14} aria-hidden="true" />
                <span>{c.price}</span>
              </dt>
              <dd className="min-w-0 flex-1 leading-relaxed text-ink-2">{event.price}</dd>
            </div>
          )}
        </dl>

        {/* Actions */}
        <div className="mt-4 flex flex-wrap gap-2">
          {targetInRange && (
            <button
              type="button"
              onClick={() => onGoForecast(targetOffset)}
              className="inline-flex min-h-11 flex-1 items-center justify-center gap-1.5 rounded-[10px] bg-[#1b6b4b] px-4 py-2.5 text-[13.5px] font-bold text-white transition-colors hover:bg-[#15573d]"
            >
              <span>{c.forecastBtn}</span>
              <span aria-hidden="true">→</span>
            </button>
          )}
          <a
            href={event.url}
            target="_blank"
            rel="noreferrer"
            className="inline-flex min-h-11 flex-1 items-center justify-center gap-1.5 rounded-[10px] border border-line-strong bg-white px-4 py-2.5 text-[13.5px] font-semibold text-ink transition-colors hover:bg-[#f2f4f6]"
          >
            <span>{c.officialBtn}</span>
            <ExternalLink size={14} aria-hidden="true" />
          </a>
        </div>
      </div>
    </Card>
  )
}
