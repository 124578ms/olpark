import { useEffect, useMemo, useRef, useState } from 'react'
import { formatDistance, gateDistances, nearestGate, projectUserLocation, type UserLocation } from '../lib/geo'
import { T, fmtNum, formatHour, gateName, parkingFeesText, useLang, venueGuideText } from '../lib/i18n'
import type { ParkEvent } from '../lib/live'
import { VENUES_GUIDE, venueFromPlace, type GateLoad, type VenueId } from '../lib/model'
import { ParkMap } from './ParkMap'
import { Card, GateChip, SectionHead } from './ui'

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
  const { lang } = useLang()
  const t = T[lang]
  const fees = parkingFeesText(lang)
  const maxShare = Math.max(...loads.map((g) => g.share))
  const guide = VENUES_GUIDE.find((v) => v.id === venueId) ?? VENUES_GUIDE[0]
  const guideTxt = venueGuideText(lang, guide.id)
  const eventVenues = new Set(events.map((e) => venueFromPlace(e.place)).filter((v): v is VenueId => v !== null))

  const [watching, setWatching] = useState(false)
  const [userLoc, setUserLoc] = useState<UserLocation | null>(null)
  const [locError, setLocError] = useState<string | null>(null)
  const watchIdRef = useRef<number | null>(null)

  const stopWatch = () => {
    if (watchIdRef.current !== null && typeof navigator !== 'undefined' && navigator.geolocation) {
      navigator.geolocation.clearWatch(watchIdRef.current)
      watchIdRef.current = null
    }
    setWatching(false)
  }

  const toggleLocation = () => {
    if (watching) {
      stopWatch()
      setUserLoc(null)
      setLocError(null)
      return
    }
    if (typeof navigator === 'undefined' || !navigator.geolocation) {
      setLocError(t.locUnsupported)
      return
    }
    setLocError(null)
    setWatching(true)
    watchIdRef.current = navigator.geolocation.watchPosition(
      (pos) => {
        setLocError(null)
        setUserLoc({
          lat: pos.coords.latitude,
          lng: pos.coords.longitude,
          accuracy: pos.coords.accuracy,
        })
      },
      (err) => {
        setLocError(err.code === 1 ? t.locErr1 : err.code === 2 ? t.locErr2 : err.code === 3 ? t.locErr3 : t.locErrOther)
        stopWatch()
      },
      { enableHighAccuracy: true, timeout: 10000, maximumAge: 5000 },
    )
  }

  useEffect(() => () => stopWatch(), [])

  const dists = useMemo(() => (userLoc ? gateDistances(userLoc.lat, userLoc.lng) : null), [userLoc])
  const near = useMemo(() => (dists ? nearestGate(dists) : null), [dists])
  const proj = useMemo(() => (userLoc ? projectUserLocation(userLoc.lat, userLoc.lng) : null), [userLoc])

  const relativeText = (r: number) => (r < 0.8 ? t.relQuiet : r > 1.2 ? t.relBusy : t.relNormal)

  return (
    <section aria-labelledby="gates" className="pt-20 sm:pt-28">
      <SectionHead id="gates" title={t.gatesTitle}>
        {t.gatesDesc(fmtNum(lang, rows), formatHour(lang, hour))}
      </SectionHead>

      <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap gap-2" role="group" aria-label="Destination selector">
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
                {venueGuideText(lang, v.id).label}
                {hasEvent && <span className={`h-1.5 w-1.5 rounded-full ${on ? 'bg-lv1' : 'bg-park'}`} />}
              </button>
            )
          })}
        </div>

        <button
          type="button"
          onClick={toggleLocation}
          aria-pressed={watching}
          className={`inline-flex items-center gap-1.5 rounded-full border px-3.5 py-1.5 text-[13px] font-medium transition-colors ${
            watching
              ? 'border-[#2563eb] bg-[#2563eb] text-white'
              : 'border-line-strong bg-surface text-ink hover:border-ink'
          }`}
        >
          <span
            className={`h-2 w-2 rounded-full ${watching ? 'animate-pulse bg-white' : 'bg-[#2563eb]'}`}
            aria-hidden
          />
          {watching ? (userLoc ? t.locTracking : t.locFinding) : t.locWatch}
        </button>
      </div>

      <div className="grid gap-4 lg:grid-cols-[1.45fr_1fr]">
        <Card className="overflow-hidden p-2 sm:p-3">
          <ParkMap loads={loads} best={best} highlightVenue={guide.mapName} nearGates={guide.gates} userLoc={userLoc} />
          {userLoc && dists && near && proj ? (
            <div className="mx-1 mt-2 rounded-xl bg-sunk px-3 py-2 text-[12px] leading-relaxed text-ink-2">
              <p className="font-medium text-ink">
                {proj.inside ? t.locInside(Math.round(userLoc.accuracy)) : t.locOutside(formatDistance(proj.centerDistM))}
                {' · '}
                {t.locNearest(gateName(lang, near.gate), formatDistance(near.meters))}
                {' · '}
                {t.locRec(gateName(lang, best.gate), formatDistance(dists[best.gate]))}
              </p>
              <p className="mt-0.5 text-[11px] text-ink-3">{t.locMapCaveat}</p>
            </div>
          ) : locError ? (
            <p className="px-2 pb-1 pt-2 text-[12px] text-lv3">{locError}</p>
          ) : (
            <p className="px-2 pb-1 pt-2 text-[12px] text-ink-3">{t.mapDefaultCaveat}</p>
          )}
        </Card>

        <Card className="flex flex-col justify-between p-4 sm:p-6">
          <div>
            <div className="flex items-center justify-between gap-3">
              <p className="text-[15px] font-medium">
                {t.gateListTitle(formatHour(lang, hour))}
                {guide.id !== 'all' && (
                  <span className="ml-1.5 text-[13px] font-normal text-ink-3">{t.gateListVenueSuffix(guideTxt.label)}</span>
                )}
              </p>
              <GateChip gate={best.gate} size="sm" />
            </div>
            <ul className="mt-4 flex flex-col">
              {loads.map((g) => {
                const isNear = guide.gates?.includes(g.gate)
                const distM = dists?.[g.gate]
                return (
                  <li key={g.gate} className="grid grid-cols-[76px_1fr_52px] items-center gap-3 border-t border-line py-2.5 first:border-t-0">
                    <span className={`truncate text-[13px] sm:text-[14px] ${g.gate === best.gate ? 'font-semibold text-sign' : 'text-ink'}`}>
                      {gateName(lang, g.gate)}
                    </span>
                    <span className="flex flex-col gap-1.5">
                      <span className="h-1.5 rounded-full bg-sunk">
                        <span
                          className="block h-full rounded-full transition-[width] duration-500 ease-[var(--ease-out-soft)]"
                          style={{ width: `${(g.share / maxShare) * 100}%`, background: g.gate === best.gate ? 'var(--color-sign)' : 'var(--color-lv2)' }}
                        />
                      </span>
                      <span className="flex flex-wrap items-center gap-1.5 text-[12px] text-ink-3">
                        <span>{relativeText(g.relative)}</span>
                        {isNear && <span className="rounded bg-sunk px-1.5 py-px text-[11px] text-ink-2">{t.nearBadge}</span>}
                        {distM !== undefined && <span className="num text-[#2563eb]">{t.distApprox(formatDistance(distM))}</span>}
                      </span>
                    </span>
                    <span className="num text-right text-[14px] text-ink-2">{(g.share * 100).toFixed(1)}%</span>
                  </li>
                )
              })}
            </ul>
            <p className="mt-2 text-[12px] leading-relaxed text-ink-3">
              {guide.gates
                ? t.gateRuleVenue(guideTxt.label, guide.gates.map((g) => gateName(lang, g)).join('·'))
                : t.gateRuleAll}
            </p>
          </div>

          <div className="mt-4 rounded-xl bg-sunk p-3.5 text-[12px] leading-relaxed text-ink-2">
            <p className="font-medium text-ink">{fees.title}</p>
            <p className="mt-1">
              <span className="text-ink-3">{fees.subwayLabel}</span>
              {guideTxt.subway}
            </p>
            <p className="mt-1">
              <span className="text-ink-3">{fees.feeLabel}</span>
              {fees.small} · {fees.large}
            </p>
            <p className="mt-1 text-ink-3">
              {fees.discount} · {fees.note}
            </p>
          </div>
        </Card>
      </div>
    </section>
  )
}
