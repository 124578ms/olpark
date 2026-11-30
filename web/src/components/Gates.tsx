import { useEffect, useMemo, useRef, useState } from 'react'
import {
  DEMO_LOCATIONS,
  EMERGENCY_CONTACTS,
  FACILITIES,
  FACILITY_CAT_META,
  computeParkRoute,
  externalMapUrl,
  type FacilityCategory,
  type FacilityFilter,
  type ParkRoute,
} from '../lib/facilities'
import { distanceMeters, formatDistance, gateDistances, nearestGate, projectUserLocation, type UserLocation } from '../lib/geo'
import { T, fmtNum, formatHour, gateName, parkingFeesText, useLang, venueGuideText } from '../lib/i18n'
import type { ParkEvent } from '../lib/live'
import { VENUES_GUIDE, venueFromPlace, type GateLoad, type VenueId } from '../lib/model'
import { ParkMap } from './ParkMap'
import { BentoBox, BentoHeader, GateChip, NotionSticker, SectionHead } from './ui'

export function Gates({
  loads,
  hour,
  best,
  rows,
  venueId,
  onVenue,
  events,
  mode: controlledMode,
  onMode,
}: {
  loads: GateLoad[]
  hour: number
  best: GateLoad
  rows: number
  venueId: VenueId
  onVenue: (id: VenueId) => void
  events: ParkEvent[]
  mode?: 'gates' | 'care'
  onMode?: (m: 'gates' | 'care') => void
}) {
  const { lang } = useLang()
  const t = T[lang]
  const fees = parkingFeesText(lang)
  const maxShare = Math.max(...loads.map((g) => g.share))
  const guide = VENUES_GUIDE.find((v) => v.id === venueId) ?? VENUES_GUIDE[0]
  const guideTxt = venueGuideText(lang, guide.id)
  const eventVenues = new Set(events.map((e) => venueFromPlace(e.place)).filter((v): v is VenueId => v !== null))

  const [internalMode, setInternalMode] = useState<'gates' | 'care'>('gates')
  const mode = controlledMode ?? internalMode
  const setMode = (next: 'gates' | 'care') => {
    setInternalMode(next)
    onMode?.(next)
  }

  const [careFilter, setCareFilter] = useState<FacilityFilter>('all')
  const [selectedFacId, setSelectedFacId] = useState<string>('info-peace')
  const [demoLocKey, setDemoLocKey] = useState<'kspo' | 'peace' | null>(null)

  const [watching, setWatching] = useState(false)
  const [userLoc, setUserLoc] = useState<UserLocation | null>(null)
  const [locError, setLocError] = useState<string | null>(null)
  const watchIdRef = useRef<number | null>(null)
  const prevInsideRef = useRef(false)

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
        setDemoLocKey(null)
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

  const effectiveLoc = userLoc ?? (demoLocKey ? DEMO_LOCATIONS[demoLocKey] : null)
  const isDemoLoc = !userLoc && demoLocKey !== null

  const dists = useMemo(() => (userLoc ? gateDistances(userLoc.lat, userLoc.lng) : null), [userLoc])
  const near = useMemo(() => (dists ? nearestGate(dists) : null), [dists])
  const gateProj = useMemo(() => (userLoc ? projectUserLocation(userLoc.lat, userLoc.lng) : null), [userLoc])
  const effectiveProj = useMemo(
    () => (effectiveLoc ? projectUserLocation(effectiveLoc.lat, effectiveLoc.lng) : null),
    [effectiveLoc],
  )

  const careCategories: { id: FacilityFilter; label: string; color?: string; count: number }[] = useMemo(
    () => [
      { id: 'all', label: t.facAll, count: FACILITIES.length },
      {
        id: 'restroom',
        label: t.facRestroom,
        color: FACILITY_CAT_META.restroom.color,
        count: FACILITIES.filter((f) => f.categories.includes('restroom')).length,
      },
      {
        id: 'nursing',
        label: t.facNursing,
        color: FACILITY_CAT_META.nursing.color,
        count: FACILITIES.filter((f) => f.categories.includes('nursing')).length,
      },
      {
        id: 'wheelchair',
        label: t.facWheelchair,
        color: FACILITY_CAT_META.wheelchair.color,
        count: FACILITIES.filter((f) => f.categories.includes('wheelchair')).length,
      },
      {
        id: 'emergency',
        label: t.facEmergency,
        color: FACILITY_CAT_META.emergency.color,
        count: FACILITIES.filter((f) => f.categories.includes('emergency')).length,
      },
    ],
    [t],
  )

  const filteredFacilities = useMemo(
    () => (careFilter === 'all' ? FACILITIES : FACILITIES.filter((f) => f.categories.includes(careFilter))),
    [careFilter],
  )

  const { sortedFacilities, routeById, directDistById } = useMemo(() => {
    const routes = new Map<string, ParkRoute>()
    const directs = new Map<string, number>()

    if (effectiveLoc && effectiveProj?.inside) {
      const origin = { x: effectiveProj.x, y: effectiveProj.y, lat: effectiveLoc.lat, lng: effectiveLoc.lng }
      for (const f of filteredFacilities) {
        const r = computeParkRoute(origin, f, lang)
        routes.set(f.id, r)
        directs.set(f.id, r.distanceM)
      }
      const sorted = [...filteredFacilities].sort((a, b) => (routes.get(a.id)?.distanceM ?? 0) - (routes.get(b.id)?.distanceM ?? 0))
      return { sortedFacilities: sorted, routeById: routes, directDistById: directs }
    }

    if (effectiveLoc) {
      for (const f of filteredFacilities) {
        directs.set(f.id, distanceMeters(effectiveLoc.lat, effectiveLoc.lng, f.lat, f.lng))
      }
      const sorted = [...filteredFacilities].sort((a, b) => (directs.get(a.id) ?? 0) - (directs.get(b.id) ?? 0))
      return { sortedFacilities: sorted, routeById: routes, directDistById: directs }
    }

    return { sortedFacilities: filteredFacilities, routeById: routes, directDistById: directs }
  }, [effectiveLoc, effectiveProj, filteredFacilities, lang])

  // 공원 안으로 진입하거나 필터가 바뀔 때 가장 가까운/적합한 시설을 자동 선택
  useEffect(() => {
    const inside = Boolean(effectiveProj?.inside)
    if (inside && !prevInsideRef.current && sortedFacilities.length > 0) {
      setSelectedFacId(sortedFacilities[0].id)
    } else if (!sortedFacilities.some((f) => f.id === selectedFacId) && sortedFacilities.length > 0) {
      setSelectedFacId(sortedFacilities[0].id)
    }
    prevInsideRef.current = inside
  }, [effectiveProj?.inside, sortedFacilities, selectedFacId])

  const onChangeCareFilter = (next: FacilityFilter) => {
    setCareFilter(next)
    const list = next === 'all' ? FACILITIES : FACILITIES.filter((f) => f.categories.includes(next))
    if (effectiveLoc && effectiveProj?.inside) {
      const origin = { x: effectiveProj.x, y: effectiveProj.y, lat: effectiveLoc.lat, lng: effectiveLoc.lng }
      const nearest = [...list].sort(
        (a, b) => computeParkRoute(origin, a, lang).distanceM - computeParkRoute(origin, b, lang).distanceM,
      )[0]
      if (nearest) setSelectedFacId(nearest.id)
    } else if (list[0]) {
      setSelectedFacId(list[0].id)
    }
  }

  const startDemo = (key: 'kspo' | 'peace') => {
    setDemoLocKey(key)
    const loc = DEMO_LOCATIONS[key]
    const p = projectUserLocation(loc.lat, loc.lng)
    const origin = { x: p.x, y: p.y, lat: loc.lat, lng: loc.lng }
    const nearest = [...filteredFacilities].sort(
      (a, b) => computeParkRoute(origin, a, lang).distanceM - computeParkRoute(origin, b, lang).distanceM,
    )[0]
    if (nearest) setSelectedFacId(nearest.id)
  }

  const selectedFac = sortedFacilities.find((f) => f.id === selectedFacId) ?? sortedFacilities[0] ?? null
  const activeRoute = selectedFac && effectiveProj?.inside ? (routeById.get(selectedFac.id) ?? null) : null
  const selectedDistM = selectedFac ? directDistById.get(selectedFac.id) : undefined

  const relativeText = (r: number) => (r < 0.8 ? t.relQuiet : r > 1.2 ? t.relBusy : t.relNormal)

  return (
    <section aria-labelledby="gates" className="pt-24 sm:pt-32">
      <SectionHead
        id="gates"
        title={mode === 'care' ? t.careTitle : t.gatesTitle}
        leftSticker={
          <NotionSticker tone="teal">
            <svg viewBox="0 0 24 24" className="h-7 w-7" fill="none" stroke="currentColor" strokeWidth="1.6">
              <path d="M9 18l-6 3V6l6-3 6 3 6-3v15l-6 3-6-3Z" strokeLinejoin="round" />
              <path d="M9 3v15M15 6v15" />
            </svg>
          </NotionSticker>
        }
        rightSticker={
          <NotionSticker tone="orange">
            <svg viewBox="0 0 24 24" className="h-7 w-7" fill="none" stroke="currentColor" strokeWidth="1.6">
              <circle cx="12" cy="10" r="3" />
              <path d="M12 2a8 8 0 0 0-8 8c0 5.4 8 12 8 12s8-6.6 8-12a8 8 0 0 0-8-8Z" />
            </svg>
          </NotionSticker>
        }
      >
        {mode === 'care' ? t.careDesc : t.gatesDesc(fmtNum(lang, rows), formatHour(lang, hour))}
      </SectionHead>

      <BentoBox>
        {/* 상단 Notion 스타일 모드 탭 + 실시간 위치 버튼 */}
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-3">
            <BentoHeader
              icon={
                <svg viewBox="0 0 20 20" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="1.8">
                  <path d="M10 2.5a5.5 5.5 0 0 0-5.5 5.5c0 4 5.5 9.5 5.5 9.5s5.5-5.5 5.5-9.5A5.5 5.5 0 0 0 10 2.5Z" />
                  <circle cx="10" cy="8" r="1.8" />
                </svg>
              }
              title={mode === 'care' ? '공원 내 위치 기반 편의·응급 시설 찾기' : '목적지별 빠른 출입문 · 내 위치 확인'}
            />
          </div>
        </div>

        <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
          <div
            className="inline-flex flex-wrap rounded-[10px] border border-black/10 bg-white p-1 shadow-xs"
            role="tablist"
            aria-label="Park guide mode"
          >
            <button
              type="button"
              role="tab"
              aria-selected={mode === 'gates'}
              onClick={() => setMode('gates')}
              className={`rounded-[7px] px-3 py-1.5 text-[13px] font-medium transition-colors ${
                mode === 'gates' ? 'bg-[#191918] text-white' : 'text-ink-2 hover:bg-sunk hover:text-ink'
              }`}
            >
              {t.modeGates}
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={mode === 'care'}
              onClick={() => setMode('care')}
              className={`inline-flex items-center gap-1.5 rounded-[7px] px-3 py-1.5 text-[13px] font-medium transition-colors ${
                mode === 'care' ? 'bg-[#191918] text-white' : 'text-ink-2 hover:bg-sunk hover:text-ink'
              }`}
            >
              <span className={`h-2 w-2 rounded-full ${mode === 'care' ? 'bg-[#68b5ff]' : 'bg-[#0075de]'}`} aria-hidden />
              {t.modeCare}
            </button>
          </div>

          <button
            type="button"
            onClick={toggleLocation}
            aria-pressed={watching}
            className={`inline-flex items-center gap-1.5 rounded-[8px] border px-3.5 py-1.5 text-[13px] font-medium transition-colors ${
              watching
                ? 'border-[#0075de] bg-[#0075de] text-white'
                : 'border-black/12 bg-white text-ink shadow-xs hover:border-black/25 hover:bg-[#fbfbfa]'
            }`}
          >
            <span
              className={`h-2 w-2 rounded-full ${watching ? 'animate-pulse bg-white' : 'bg-[#0075de]'}`}
              aria-hidden
            />
            {watching ? (userLoc ? t.locTracking : t.locFinding) : t.locWatch}
          </button>
        </div>

        {mode === 'gates' ? (
          <>
            <div className="mb-4 flex flex-wrap gap-1.5" role="group" aria-label="Destination selector">
              {VENUES_GUIDE.map((v) => {
                const on = v.id === venueId
                const hasEvent = eventVenues.has(v.id)
                return (
                  <button
                    key={v.id}
                    type="button"
                    onClick={() => onVenue(v.id)}
                    aria-pressed={on}
                    className={`inline-flex items-center gap-1.5 rounded-[8px] border px-3 py-1.5 text-[13px] font-medium transition-colors ${
                      on
                        ? 'border-[#191918] bg-[#191918] text-white'
                        : 'border-black/10 bg-white text-ink-2 hover:border-black/20 hover:text-ink'
                    }`}
                  >
                    {venueGuideText(lang, v.id).label}
                    {hasEvent && <span className={`h-1.5 w-1.5 rounded-full ${on ? 'bg-[#68b5ff]' : 'bg-[#0075de]'}`} />}
                  </button>
                )
              })}
            </div>

            <div className="grid items-start gap-4 lg:grid-cols-[1.45fr_1fr]">
              <div className="notion-window self-start overflow-hidden rounded-[12px] bg-white p-2 sm:p-3 lg:sticky lg:top-20">
                <ParkMap loads={loads} best={best} highlightVenue={guide.mapName} nearGates={guide.gates} userLoc={userLoc} />
                {userLoc && dists && near && gateProj ? (
                  <div className="mx-1 mt-2 rounded-[8px] border border-[#0075de]/20 bg-[#e8f4fc] px-3 py-2 text-[12px] leading-relaxed text-ink-2">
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
                  <p className="px-2 pb-1 pt-2 text-[12px] text-[#eb5757]">{locError}</p>
                ) : (
                  <p className="px-2 pb-1 pt-2 text-[12px] text-ink-3">{t.mapDefaultCaveat}</p>
                )}
              </div>

              <div className="notion-card flex flex-col justify-between rounded-[12px] bg-white p-4 sm:p-5">
                <div>
                  <div className="flex items-center justify-between gap-3">
                    <p className="text-[15px] font-bold text-ink">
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
                          <span className={`truncate text-[13px] sm:text-[14px] ${g.gate === best.gate ? 'font-bold text-ink' : 'text-ink-2'}`}>
                            {gateName(lang, g.gate)}
                          </span>
                          <span className="flex flex-col gap-1.5">
                            <span className="h-1.5 rounded-full bg-sunk">
                              <span
                                className="block h-full rounded-full transition-[width] duration-500 ease-[var(--ease-out-soft)]"
                                style={{
                                  width: `${(g.share / maxShare) * 100}%`,
                                  background: g.gate === best.gate ? '#191918' : '#7bc49d',
                                }}
                              />
                            </span>
                            <span className="flex flex-wrap items-center gap-1.5 text-[12px] text-ink-3">
                              <span>{relativeText(g.relative)}</span>
                              {isNear && <span className="rounded bg-sunk px-1.5 py-px text-[11px] font-medium text-ink-2">{t.nearBadge}</span>}
                              {distM !== undefined && <span className="num font-medium text-[#0075de]">{t.distApprox(formatDistance(distM))}</span>}
                            </span>
                          </span>
                          <span className="num text-right text-[14px] font-medium text-ink-2">{(g.share * 100).toFixed(1)}%</span>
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

                <div className="mt-4 rounded-[10px] border border-line bg-[#fbfbfa] p-3.5 text-[12px] leading-relaxed text-ink-2">
                  <p className="font-semibold text-ink">{fees.title}</p>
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
              </div>
            </div>
          </>
        ) : (
          <>
            {/* 시설 카테고리 필터 */}
            <div className="mb-4 flex flex-wrap gap-1.5" role="group" aria-label="Facility category selector">
              {careCategories.map((c) => {
                const on = careFilter === c.id
                return (
                  <button
                    key={c.id}
                    type="button"
                    onClick={() => onChangeCareFilter(c.id)}
                    aria-pressed={on}
                    className={`inline-flex items-center gap-1.5 rounded-[8px] border px-3 py-1.5 text-[13px] font-medium transition-colors ${
                      on
                        ? 'border-[#191918] bg-[#191918] text-white'
                        : 'border-black/10 bg-white text-ink-2 hover:border-black/20 hover:text-ink'
                    }`}
                  >
                    {c.color && <span className="h-2 w-2 rounded-full" style={{ backgroundColor: on ? '#ffffff' : c.color }} aria-hidden />}
                    <span>{c.label}</span>
                    <span className={`num text-[11px] ${on ? 'text-white/75' : 'text-ink-3'}`}>{c.count}</span>
                  </button>
                )
              })}
            </div>

            <div className="grid items-start gap-4 lg:grid-cols-[1.45fr_1fr]">
              <div className="notion-window self-start overflow-hidden rounded-[12px] bg-white p-2 sm:p-3 lg:sticky lg:top-20">
                <ParkMap
                  loads={loads}
                  best={best}
                  mode="care"
                  careFilter={careFilter}
                  facilities={sortedFacilities}
                  selectedFacilityId={selectedFac?.id ?? null}
                  onSelectFacility={setSelectedFacId}
                  routePoints={activeRoute?.points ?? null}
                  userLoc={effectiveLoc}
                  isDemoLoc={isDemoLoc}
                />

                {/* 위치 및 길 안내 상태 바 */}
                {effectiveProj?.inside && activeRoute && selectedFac ? (
                  <div className="mx-1 mt-2 rounded-[10px] border border-[#0075de]/25 bg-[#e8f4fc] px-3 py-2.5 text-[12px] leading-relaxed text-ink">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <span
                          className={`rounded-[5px] px-2 py-0.5 text-[11px] font-semibold text-white ${
                            isDemoLoc ? 'bg-[#d97706]' : 'bg-[#0075de]'
                          }`}
                        >
                          {isDemoLoc ? t.routeDemoBadge : t.routeActiveBadge}
                        </span>
                        <span className="font-bold text-ink">
                          {t.routeSummary(formatDistance(activeRoute.distanceM), activeRoute.walkMin, activeRoute.wheelchairMin)}
                        </span>
                        <span className="text-ink-2">· {t.routeDirLabel(t.compassDirs[activeRoute.bearing])}</span>
                      </div>
                      {isDemoLoc && (
                        <button
                          type="button"
                          onClick={() => setDemoLocKey(null)}
                          className="rounded-[6px] border border-black/12 bg-white px-2 py-0.5 text-[11px] font-medium text-ink hover:bg-sunk"
                        >
                          {t.demoStop}
                        </button>
                      )}
                    </div>
                    <p className="mt-1.5 text-[12px] text-ink-2">
                      <span className="font-semibold text-ink">{t.routeWaypointsLabel}:</span> {t.routeFromMe}
                      {activeRoute.waypoints.map((w) => ` → ${w}`).join('')}
                      {' → '}
                      <span className="font-semibold text-ink">{selectedFac.text[lang].name}</span>
                    </p>
                    <p className="mt-1 text-[11px] text-ink-3">{t.careCaveat}</p>
                  </div>
                ) : (
                  <div className="mx-1 mt-2 rounded-[10px] border border-line bg-[#fbfbfa] px-3 py-2.5 text-[12px] leading-relaxed text-ink-2">
                    {locError ? (
                      <p className="font-medium text-[#eb5757]">{locError}</p>
                    ) : effectiveProj && !effectiveProj.inside ? (
                      <p className="font-medium text-ink">{t.routeOutsideHint(formatDistance(effectiveProj.centerDistM))}</p>
                    ) : (
                      <p>{t.routeOffHint}</p>
                    )}
                    <div className="mt-2 flex flex-wrap items-center gap-1.5">
                      <span className="text-[11px] font-medium text-ink-3">{t.demoStartLabel}:</span>
                      <button
                        type="button"
                        onClick={() => startDemo('kspo')}
                        className="rounded-[6px] border border-black/12 bg-white px-2.5 py-0.5 text-[11px] font-medium text-ink hover:bg-sunk"
                      >
                        {t.demoKspo}
                      </button>
                      <button
                        type="button"
                        onClick={() => startDemo('peace')}
                        className="rounded-[6px] border border-black/12 bg-white px-2.5 py-0.5 text-[11px] font-medium text-ink hover:bg-sunk"
                      >
                        {t.demoPeace}
                      </button>
                    </div>
                  </div>
                )}
              </div>

              <div className="notion-card flex flex-col justify-between gap-4 rounded-[12px] bg-white p-4 sm:p-5">
                {/* 선택된 시설 상세 */}
                {selectedFac && (
                  <div className="rounded-[10px] border border-line bg-[#fbfbfa] p-3.5">
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <span
                          className="inline-block rounded-[5px] px-1.5 py-0.5 text-[10px] font-semibold text-white"
                          style={{ backgroundColor: FACILITY_CAT_META[selectedFac.primary].color }}
                        >
                          {selectedFac.primary === 'restroom'
                            ? t.facRestroom
                            : selectedFac.primary === 'nursing'
                              ? t.facNursing
                              : selectedFac.primary === 'wheelchair'
                                ? t.facWheelchair
                                : t.facEmergency}
                        </span>
                        <h3 className="mt-1.5 text-[15px] font-bold leading-snug text-ink">{selectedFac.text[lang].name}</h3>
                      </div>
                      {activeRoute ? (
                        <span className="num shrink-0 rounded-[6px] bg-[#0075de] px-2.5 py-0.5 text-[11px] font-semibold text-white">
                          {t.distApprox(formatDistance(activeRoute.distanceM))}
                        </span>
                      ) : selectedDistM !== undefined ? (
                        <span className="num shrink-0 rounded-[6px] bg-sunk px-2.5 py-0.5 text-[11px] font-medium text-ink-2">
                          {t.distApprox(formatDistance(selectedDistM))}
                        </span>
                      ) : null}
                    </div>

                    <p className="mt-1 text-[12px] font-medium text-ink-2">{selectedFac.text[lang].spot}</p>
                    <p className="mt-1.5 text-[12px] leading-relaxed text-ink-2">{selectedFac.text[lang].detail}</p>

                    {/* 접근성·편의 배지 */}
                    <div className="mt-2.5 flex flex-wrap gap-1.5">
                      {selectedFac.hasAccessibleRestroom && (
                        <span className="rounded-[5px] bg-white px-2 py-0.5 text-[11px] font-medium text-ink-2 ring-1 ring-black/8">
                          ♿ {t.badgeAccessibleWc}
                        </span>
                      )}
                      {selectedFac.hasNursing && (
                        <span className="rounded-[5px] bg-[#fce7f3] px-2 py-0.5 text-[11px] font-medium text-[#9d174d]">
                          {t.badgeNursing}
                        </span>
                      )}
                      {selectedFac.hasWheelchairRental && (
                        <span className="rounded-[5px] bg-[#e8f4fc] px-2 py-0.5 text-[11px] font-medium text-[#0075de]">
                          {t.badgeWheelchairRental}
                        </span>
                      )}
                      {selectedFac.hasAedOrMedical && (
                        <span className="rounded-[5px] bg-[#fdeceb] px-2 py-0.5 text-[11px] font-medium text-[#d44040]">
                          {t.badgeAed}
                        </span>
                      )}
                    </div>

                    <p className="mt-2 text-[11px] text-ink-3">
                      {selectedFac.text[lang].hours} · {selectedFac.nearGates.map((g) => gateName(lang, g)).join('·')}
                    </p>

                    <div className="mt-3 flex flex-wrap gap-2">
                      <a
                        href={externalMapUrl(selectedFac, effectiveLoc)}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1 rounded-[7px] bg-[#191918] px-3 py-1.5 text-[12px] font-medium text-white transition-colors hover:bg-[#31302e]"
                      >
                        {t.openExternalMap} ↗
                      </a>
                      {selectedFac.phone && (
                        <a
                          href={`tel:${selectedFac.phone}`}
                          className="inline-flex items-center gap-1 rounded-[7px] border border-black/12 bg-white px-3 py-1.5 text-[12px] font-medium text-ink hover:bg-sunk"
                        >
                          {t.callAction} {selectedFac.phone}
                        </a>
                      )}
                    </div>
                  </div>
                )}

                {/* 시설 목록 */}
                <div>
                  <p className="mb-2 text-[12px] font-semibold text-ink-3">{t.facilityListCount(sortedFacilities.length)}</p>
                  <ul className="max-h-[250px] overflow-y-auto pr-1">
                    {sortedFacilities.map((f, idx) => {
                      const active = f.id === selectedFac?.id
                      const r = routeById.get(f.id)
                      const d = directDistById.get(f.id)
                      const cat = (careFilter !== 'all' ? careFilter : f.primary) as FacilityCategory
                      return (
                        <li key={f.id} className="border-t border-line first:border-t-0">
                          <button
                            type="button"
                            onClick={() => setSelectedFacId(f.id)}
                            aria-pressed={active}
                            className={`flex w-full items-center justify-between gap-2 rounded-[7px] px-2 py-2 text-left transition-colors ${
                              active ? 'bg-sunk font-semibold text-ink' : 'text-ink-2 hover:bg-[#fbfbfa]'
                            }`}
                          >
                            <span className="flex min-w-0 items-center gap-2">
                              <span
                                className="h-2.5 w-2.5 shrink-0 rounded-full"
                                style={{ backgroundColor: FACILITY_CAT_META[cat].color }}
                                aria-hidden
                              />
                              <span className="truncate text-[13px] text-ink">{f.text[lang].name}</span>
                              {effectiveProj?.inside && idx === 0 && (
                                <span className="shrink-0 rounded-[4px] bg-[#e8f4fc] px-1.5 py-px text-[10px] font-semibold text-[#0075de]">
                                  {t.nearestBadge}
                                </span>
                              )}
                            </span>
                            {(r || d !== undefined) && (
                              <span className="num shrink-0 text-[12px] font-medium text-[#0075de]">
                                {t.distApprox(formatDistance(r ? r.distanceM : (d ?? 0)))}
                              </span>
                            )}
                          </button>
                        </li>
                      )
                    })}
                  </ul>
                </div>

                {/* 응급·안내 바로 연결 */}
                <div className="rounded-[10px] border border-[#eb5757]/20 bg-[#fdeceb]/60 p-3 text-[12px]">
                  <p className="font-bold text-[#c93838]">{t.emergencyBarTitle}</p>
                  <div className="mt-2 flex flex-wrap gap-1.5">
                    {EMERGENCY_CONTACTS.map((c) => (
                      <a
                        key={c.id}
                        href={`tel:${c.tel}`}
                        className={`inline-flex items-center gap-1 rounded-[7px] px-2.5 py-1 text-[11px] font-semibold transition-opacity hover:opacity-90 ${
                          c.urgent ? 'bg-[#eb5757] text-white' : 'border border-black/10 bg-white text-ink'
                        }`}
                      >
                        <span>{c.label[lang]}</span>
                        <span className="num">{c.display}</span>
                      </a>
                    ))}
                  </div>
                  <p className="mt-1.5 text-[11px] leading-relaxed text-[#9e3030]">{t.emergencyAedNote}</p>
                </div>
              </div>
            </div>
          </>
        )}
      </BentoBox>
    </section>
  )
}
