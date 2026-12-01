import { lazy, Suspense, useMemo } from 'react'
import { distanceMeters, formatDistance, gateDistances, nearestGate, PARK_CENTER, type UserLocation } from '../lib/geo'
import { T, fmtNum, formatHour, gateName, parkingFeesText, useLang, venueGuideText } from '../lib/i18n'
import type { ParkEvent } from '../lib/live'
import { VENUES_GUIDE, venueFromPlace, type GateLoad, type VenueId } from '../lib/model'
import { insidePark, useParkData } from '../lib/parkData'
import { PARK_COPY } from '../lib/parkCopy'
import { useDeviceHeading, type Facing } from '../lib/deviceHeading'
import { Card, GateChip, WidgetHead } from './ui'
const GeographicParkMap = lazy(() => import('./GeographicParkMap'))

/** Forecast-only gate, parking and venue access guide. */
export function Gates({ loads, hour, best, rows, venueId, onVenue, events, userLoc, watching, locError, onToggleLocation }: {
  loads: GateLoad[]
  hour: number
  best: GateLoad
  rows: number
  venueId: VenueId
  onVenue: (id: VenueId) => void
  events: ParkEvent[]
  userLoc: UserLocation | null
  watching: boolean
  locError: string | null
  onToggleLocation: () => void
}) {
  const { lang } = useLang()
  const t = { ...T[lang], ...PARK_COPY[lang] }
  const fees = parkingFeesText(lang)
  const maxShare = Math.max(...loads.map((gate) => gate.share))
  const guide = VENUES_GUIDE.find((venue) => venue.id === venueId) ?? VENUES_GUIDE[0]
  const guideTxt = venueGuideText(lang, guide.id)
  const eventVenues = new Set(events.map((event) => venueFromPlace(event.place)).filter((venue): venue is VenueId => venue !== null))
  const { data: park, error: mapError, retry: retryMap } = useParkData()
  const dists = useMemo(() => userLoc ? gateDistances(userLoc.lat, userLoc.lng) : null, [userLoc])
  const near = useMemo(() => dists ? nearestGate(dists) : null, [dists])
  const gateProj = useMemo(() => userLoc && park ? { inside: insidePark(park, userLoc), centerDistM: distanceMeters(userLoc.lat, userLoc.lng, ...PARK_CENTER) } : null, [userLoc, park])
  const compass = useDeviceHeading(watching)
  const facing = useMemo<Facing | null>(() => {
    if (!watching) return null
    if (compass.heading) return compass.heading
    if (typeof userLoc?.heading === 'number' && (userLoc.speed ?? 0) >= .5) return { degrees: userLoc.heading, source: 'travel' }
    return null
  }, [watching, compass.heading, userLoc])
  const relativeText = (relative: number) => relative < 0.8 ? t.relQuiet : relative > 1.2 ? t.relBusy : t.relNormal

  return <Card className="p-4 sm:p-6">
    <section data-gate-guide aria-labelledby="gate-guide-heading">
      <WidgetHead id="gate-guide-heading" title={t.gatesTitle} subtitle={`${formatHour(lang, hour)} 추천 문과 2025년 ${fmtNum(lang, rows)}대 입차 비율`} right={
        <button type="button" onClick={onToggleLocation} aria-pressed={watching} className={`inline-flex min-h-11 items-center gap-1.5 rounded-[10px] px-3 py-2 text-[13px] font-semibold transition-colors ${watching ? 'bg-[#3182f6] text-white' : 'bg-[#f2f4f6] text-ink hover:bg-[#e5e8eb]'}`}>
          <span className={`h-1.5 w-1.5 rounded-full ${watching ? 'animate-pulse bg-white' : 'bg-[#3182f6]'}`} aria-hidden />
          {watching ? (userLoc ? T[lang].locTracking : T[lang].locFinding) : t.locWatch}
        </button>
      } />
      <div className="mt-2.5 flex flex-wrap gap-1.5" role="group" aria-label="Destination selector">
        {VENUES_GUIDE.map((v) => {
          const on = v.id === venueId
          const hasEvent = eventVenues.has(v.id)
          return (
            <button
              key={v.id}
              type="button"
              onClick={() => onVenue(v.id)}
              aria-pressed={on}
              className={`inline-flex items-center gap-1 rounded-[8px] px-2.5 py-1 text-[12px] font-medium transition-colors ${
                on ? 'bg-ink text-white' : 'bg-[#f2f4f6] text-ink-2 hover:bg-[#e5e8eb] hover:text-ink'
              }`}
            >
              {venueGuideText(lang, v.id).label}
              {hasEvent && <span className={`h-1.5 w-1.5 rounded-full ${on ? 'bg-[#34a874]' : 'bg-[#1b6b4b]'}`} />}
            </button>
          )
        })}
      </div>
      <div className="mt-3 min-w-0">
        {park ? <Suspense fallback={<p role="status" className="py-16 text-center text-[14px] text-ink-2">{t.mapLoading}</p>}><GeographicParkMap
          data={park} mode="gates" best={best} highlightVenue={guide.mapName}
          facilities={[]} selectedFacilityId={null} onSelectFacility={() => {}}
          route={null} userLoc={userLoc} isDemoLoc={false} following={false} facing={facing} compass={compass}
        /></Suspense> : <div role="status" className="rounded-[14px] border border-line bg-sunk px-4 py-16 text-center text-[14px] text-ink-2">{mapError ? <>{t.mapLoadError}<button type="button" className="ml-3 min-h-11 rounded-[8px] bg-white px-4 font-semibold" onClick={retryMap}>{t.retryMap}</button></> : t.mapLoading}</div>}
      </div>
      <div className="mt-3 flex flex-col gap-3">
        {userLoc && dists && near && gateProj ? (
          <div className="rounded-[12px] bg-[#eff6ff] px-3 py-2.5 text-[12px] leading-relaxed text-ink-2">
            <p className="font-semibold text-ink">
              {gateProj.inside ? t.locInside(Math.round(userLoc.accuracy)) : t.locOutside(formatDistance(gateProj.centerDistM))}
              {' · '}
              {t.locNearest(gateName(lang, near.gate), formatDistance(near.meters))}
              {' · '}
              {t.locRec(gateName(lang, best.gate), formatDistance(dists[best.gate]))}
            </p>
            <p className="mt-0.5 text-[11px] text-ink-3">{t.locMapCaveat}</p>
          </div>
        ) : locError ? (
          <p className="text-[12px] font-medium text-[#f04452]">{locError}</p>
        ) : null}

        <div className="flex items-center justify-between gap-2">
          <span className="text-[13px] font-bold text-ink">
            {t.gateListTitle(formatHour(lang, hour))}
            {guide.id !== 'all' && <span className="ml-1 font-normal text-ink-3">{t.gateListVenueSuffix(guideTxt.label)}</span>}
          </span>
          <GateChip gate={best.gate} size="sm" />
        </div>

        <ul className="flex flex-col">
          {loads.map((g) => {
            const isNear = guide.gates?.includes(g.gate)
            const distM = dists?.[g.gate]
            const isBest = g.gate === best.gate
            return (
              <li key={g.gate} className="grid grid-cols-[68px_1fr_46px] items-center gap-2.5 border-t border-line py-2 first:border-t-0">
                <span className={`truncate text-[13px] ${isBest ? 'font-bold text-[#1b6b4b]' : 'font-medium text-ink-2'}`}>
                  {gateName(lang, g.gate)}
                </span>
                <span className="flex flex-col gap-1">
                  <span className="h-1.5 rounded-full bg-[#f2f4f6]">
                    <span
                      className="block h-full rounded-full transition-[width] duration-500 ease-[var(--ease-out-soft)]"
                      style={{ width: `${(g.share / maxShare) * 100}%`, background: isBest ? '#1b6b4b' : '#34a874' }}
                    />
                  </span>
                  <span className="flex flex-wrap items-center gap-1.5 text-[11px] text-ink-3">
                    <span>{relativeText(g.relative)}</span>
                    {isNear && <span className="rounded bg-[#f2f4f6] px-1.5 py-px font-medium text-ink-2">{t.nearBadge}</span>}
                    {distM !== undefined && <span className="num font-semibold text-[#3182f6]">{t.distApprox(formatDistance(distM))}</span>}
                  </span>
                </span>
                <span className="num text-right text-[13px] font-semibold text-ink-2">{(g.share * 100).toFixed(1)}%</span>
              </li>
            )
          })}
        </ul>

        <div className="rounded-[12px] bg-[#f2f4f6] px-3.5 py-3 text-[12px] leading-relaxed text-ink-2">
          <p className="font-bold text-ink">{fees.title}</p>
          <p className="mt-1">
            <span className="text-ink-3">{fees.subwayLabel}</span>
            {guideTxt.subway}
          </p>
          <p className="mt-0.5">
            <span className="text-ink-3">{fees.feeLabel}</span>
            {fees.small} · {fees.large}
          </p>
          <p className="mt-0.5 text-ink-3">
            {fees.discount} · {fees.note}
          </p>
        </div>
      </div>
    </section>
  </Card>
}
