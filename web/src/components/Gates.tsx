import type { ParkEvent } from '../lib/live'
import { PARKING_FEES, VENUES_GUIDE, formatNum, hourLabel, venueFromPlace, type GateLoad, type VenueId } from '../lib/model'
import { ParkMap } from './ParkMap'
import { Card, GateChip, SectionHead } from './ui'

function relativeText(r: number) {
  if (r < 0.8) return '평소보다 한산'
  if (r > 1.2) return '평소보다 붐빔'
  return '평소 수준'
}

export function Gates({
  loads,
  hour,
  best,
  rows,
  venueId,
  onVenue,
  events,
}: {
  loads: GateLoad[]
  hour: number
  best: GateLoad
  rows: number
  venueId: VenueId
  onVenue: (id: VenueId) => void
  events: ParkEvent[]
}) {
  const maxShare = Math.max(...loads.map((g) => g.share))
  const guide = VENUES_GUIDE.find((v) => v.id === venueId) ?? VENUES_GUIDE[0]
  const eventVenues = new Set(events.map((e) => venueFromPlace(e.place)).filter((v): v is VenueId => v !== null))

  return (
    <section aria-labelledby="gates" className="pt-20 sm:pt-28">
      <SectionHead id="gates" title="어느 문으로 들어갈까">
        2025년 차량 {formatNum(rows)}대의 입차 기록에서 {hourLabel(hour)}에 각 출입문으로 들어온 비율이에요. 그래프에서 다른
        시간을 누르거나 가려는 곳을 고르면 추천 문이 바뀌어요
      </SectionHead>

      <div className="mb-4 flex flex-wrap gap-2" role="group" aria-label="목적지 선택">
        {VENUES_GUIDE.map((v) => {
          const on = v.id === venueId
          const hasEvent = eventVenues.has(v.id)
          return (
            <button
              key={v.id}
              type="button"
              onClick={() => onVenue(v.id)}
              aria-pressed={on}
              className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-[13px] transition-colors ${
                on ? 'border-ink bg-ink text-paper' : 'border-line bg-surface text-ink-2 hover:border-line-strong hover:text-ink'
              }`}
            >
              {v.label}
              {hasEvent && <span className={`h-1.5 w-1.5 rounded-full ${on ? 'bg-lv1' : 'bg-park'}`} title="선택한 날 공연 있음" />}
            </button>
          )
        })}
      </div>

      <div className="grid gap-4 lg:grid-cols-[1.45fr_1fr]">
        <Card className="overflow-hidden p-2 sm:p-3">
          <ParkMap loads={loads} best={best} highlightVenue={guide.mapName} nearGates={guide.gates} />
          <p className="px-2 pb-1 pt-2 text-[12px] text-ink-3">
            공원 주차 안내도의 배치를 따라 그린 약도예요. 원이 클수록 그 시간에 많이 들어온 문이에요
          </p>
        </Card>

        <Card className="flex flex-col justify-between p-4 sm:p-6">
          <div>
            <div className="flex items-center justify-between gap-3">
              <p className="text-[15px] font-medium">
                {hourLabel(hour)} 출입문별 입차 비율
                {guide.id !== 'all' && <span className="ml-1.5 text-[13px] font-normal text-ink-3">· {guide.label} 기준</span>}
              </p>
              <GateChip gate={best.gate} size="sm" />
            </div>
            <ul className="mt-4 flex flex-col">
              {loads.map((g) => {
                const isNear = guide.gates?.includes(g.gate)
                return (
                  <li key={g.gate} className="grid grid-cols-[56px_1fr_56px] items-center gap-3 border-t border-line py-2.5 first:border-t-0">
                    <span className={`text-[14px] ${g.gate === best.gate ? 'font-semibold text-sign' : 'text-ink'}`}>{g.gate}문</span>
                    <span className="flex flex-col gap-1.5">
                      <span className="h-1.5 rounded-full bg-sunk">
                        <span
                          className="block h-full rounded-full transition-[width] duration-500 ease-[var(--ease-out-soft)]"
                          style={{ width: `${(g.share / maxShare) * 100}%`, background: g.gate === best.gate ? 'var(--color-sign)' : 'var(--color-lv2)' }}
                        />
                      </span>
                      <span className="flex items-center gap-1.5 text-[12px] text-ink-3">
                        <span>{relativeText(g.relative)}</span>
                        {isNear && <span className="rounded bg-sunk px-1.5 py-px text-[11px] text-ink-2">가까움</span>}
                      </span>
                    </span>
                    <span className="num text-right text-[14px] text-ink-2">{(g.share * 100).toFixed(1)}%</span>
                  </li>
                )
              })}
            </ul>
            <p className="mt-2 text-[12px] leading-relaxed text-ink-3">
              {guide.gates
                ? `${guide.label}에서 가까운 문(${guide.gates.join('·')}문) 중 이 시간에 평소보다 가장 한산한 문을 추천해요`
                : '추천 문은 이용 비율 3% 이상인 문 중에서, 이 시간에 평소보다 가장 한산한 문이에요'}
            </p>
          </div>

          <div className="mt-4 rounded-xl bg-sunk p-3.5 text-[12px] leading-relaxed text-ink-2">
            <p className="font-medium text-ink">대중교통 · 주차요금 안내</p>
            <p className="mt-1">
              <span className="text-ink-3">지하철 </span>
              {guide.subway}
            </p>
            <p className="mt-1">
              <span className="text-ink-3">주차요금 </span>
              {PARKING_FEES.small} · {PARKING_FEES.large}
            </p>
            <p className="mt-1 text-ink-3">
              {PARKING_FEES.discount} · {PARKING_FEES.note}
            </p>
          </div>
        </Card>
      </div>
    </section>
  )
}
