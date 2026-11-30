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
import { Card, GateChip, WidgetHead } from './ui'

export type MapTab = 'gates' | FacilityFilter

const QUICK_TABS: { id: MapTab; label: string; activeBg: string; dot?: string }[] = [
  { id: 'gates', label: '출입문', activeBg: 'bg-[#1b6b4b] text-white' },
  { id: 'restroom', label: '화장실', activeBg: 'bg-[#0f766e] text-white', dot: FACILITY_CAT_META.restroom.color },
  { id: 'nursing', label: '수유실', activeBg: 'bg-[#be185d] text-white', dot: FACILITY_CAT_META.nursing.color },
  { id: 'wheelchair', label: '휠체어', activeBg: 'bg-[#3182f6] text-white', dot: FACILITY_CAT_META.wheelchair.color },
  { id: 'emergency', label: '응급·119', activeBg: 'bg-[#f04452] text-white', dot: FACILITY_CAT_META.emergency.color },
]

/** Row 2 우측 위젯 (42%): 1탭 퀵 전환 바 + 공원 지도 + 출입문/편의·응급 길안내 */
export function Gates({
  loads,
  hour,
  best,
  rows,
  venueId,
  onVenue,
  events,
  mapTab,
  onMapTab,
  userLoc,
  watching,
  locError,
  onToggleLocation,
}: {
  loads: GateLoad[]
  hour: number
  best: GateLoad
  rows: number
  venueId: VenueId
  onVenue: (id: VenueId) => void
  events: ParkEvent[]
  mapTab: MapTab
  onMapTab: (tab: MapTab) => void
  userLoc: UserLocation | null
  watching: boolean
  locError: string | null
  onToggleLocation: () => void
}) {
  const { lang } = useLang()
  const t = T[lang]
  const fees = parkingFeesText(lang)
  const maxShare = Math.max(...loads.map((g) => g.share))
  const guide = VENUES_GUIDE.find((v) => v.id === venueId) ?? VENUES_GUIDE[0]
  const guideTxt = venueGuideText(lang, guide.id)
  const eventVenues = new Set(events.map((e) => venueFromPlace(e.place)).filter((v): v is VenueId => v !== null))

  const [selectedFacId, setSelectedFacId] = useState<string>('info-peace')
  const [demoLocKey, setDemoLocKey] = useState<'kspo' | 'peace' | null>(null)
  const prevInsideRef = useRef(false)

  // 실제 GPS가 수신되면 체험 위치 해제
  useEffect(() => {
    if (userLoc) setDemoLocKey(null)
  }, [userLoc])

  const effectiveLoc = userLoc ?? (demoLocKey ? DEMO_LOCATIONS[demoLocKey] : null)
  const isDemoLoc = !userLoc && demoLocKey !== null
  const isCareMode = mapTab !== 'gates'
  const careFilter: FacilityFilter = mapTab === 'gates' ? 'all' : mapTab

  const dists = useMemo(() => (userLoc ? gateDistances(userLoc.lat, userLoc.lng) : null), [userLoc])
  const near = useMemo(() => (dists ? nearestGate(dists) : null), [dists])
  const gateProj = useMemo(() => (userLoc ? projectUserLocation(userLoc.lat, userLoc.lng) : null), [userLoc])
  const effectiveProj = useMemo(
    () => (effectiveLoc ? projectUserLocation(effectiveLoc.lat, effectiveLoc.lng) : null),
    [effectiveLoc],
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

  // 공원 안 진입 또는 필터 변경 시 가장 가까운 시설 자동 선택
  useEffect(() => {
    const inside = Boolean(effectiveProj?.inside)
    if (inside && !prevInsideRef.current && sortedFacilities.length > 0) {
      setSelectedFacId(sortedFacilities[0].id)
    } else if (!sortedFacilities.some((f) => f.id === selectedFacId) && sortedFacilities.length > 0) {
      setSelectedFacId(sortedFacilities[0].id)
    }
    prevInsideRef.current = inside
  }, [effectiveProj?.inside, sortedFacilities, selectedFacId])

  const selectTab = (next: MapTab) => {
    onMapTab(next)
    if (next !== 'gates') {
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
    <Card className="p-4 sm:p-6">
      <div id="gates">
        <WidgetHead
          title={isCareMode ? '가까운 편의·응급시설' : t.gatesTitle}
          subtitle={
            isCareMode
              ? '1탭으로 화장실·수유실·휠체어·응급실을 찾고, 공원 안에서는 바로 길 안내를 받아요'
              : `${formatHour(lang, hour)} 추천 문과 2025년 ${fmtNum(lang, rows)}대 입차 비율`
          }
          right={
            <button
              type="button"
              onClick={onToggleLocation}
              aria-pressed={watching}
              className={`inline-flex items-center gap-1.5 rounded-[10px] px-2.5 py-1 text-[12px] font-semibold transition-colors ${
                watching ? 'bg-[#3182f6] text-white' : 'bg-[#f2f4f6] text-ink hover:bg-[#e5e8eb]'
              }`}
            >
              <span className={`h-1.5 w-1.5 rounded-full ${watching ? 'animate-pulse bg-white' : 'bg-[#3182f6]'}`} aria-hidden />
              {watching ? (userLoc ? '추적 중' : '찾는 중') : t.locWatch}
            </button>
          }
        />
      </div>

      {/* 상시 노출 1탭 퀵 버튼 바 (카카오맵 스타일) */}
      <div className="mt-3.5 flex flex-wrap items-center gap-1.5" role="tablist" aria-label="지도 빠른 모드 선택">
        {QUICK_TABS.map((tab) => {
          const active = mapTab === tab.id
          return (
            <button
              key={tab.id}
              type="button"
              role="tab"
              aria-selected={active}
              onClick={() => selectTab(tab.id)}
              className={`inline-flex items-center gap-1.5 rounded-[10px] px-3 py-1.5 text-[12.5px] font-semibold transition-colors ${
                active ? tab.activeBg : 'bg-[#f2f4f6] text-ink-2 hover:bg-[#e5e8eb] hover:text-ink'
              }`}
            >
              {tab.dot && (
                <span
                  className="h-2 w-2 rounded-full"
                  style={{ backgroundColor: active ? '#ffffff' : tab.dot }}
                  aria-hidden
                />
              )}
              <span>{tab.label}</span>
            </button>
          )
        })}
        {isCareMode && (
          <button
            type="button"
            role="tab"
            aria-selected={mapTab === 'all'}
            onClick={() => selectTab('all')}
            className={`inline-flex items-center gap-1 rounded-[10px] px-2.5 py-1.5 text-[12px] font-semibold transition-colors ${
              mapTab === 'all' ? 'bg-ink text-white' : 'bg-[#f2f4f6] text-ink-3 hover:bg-[#e5e8eb] hover:text-ink'
            }`}
          >
            {t.facAll} {FACILITIES.length}
          </button>
        )}
      </div>

      {/* 출입문 모드일 때 목적지 칩 */}
      {!isCareMode && (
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
      )}

      {/* 지도 본체 */}
      <div className="mt-3 overflow-hidden rounded-[14px] border border-line bg-[#fafbfc] p-1.5">
        <ParkMap
          loads={loads}
          best={best}
          highlightVenue={isCareMode ? null : guide.mapName}
          nearGates={isCareMode ? null : guide.gates}
          mode={isCareMode ? 'care' : 'gates'}
          careFilter={careFilter}
          facilities={sortedFacilities}
          selectedFacilityId={selectedFac?.id ?? null}
          onSelectFacility={setSelectedFacId}
          routePoints={activeRoute?.points ?? null}
          userLoc={isCareMode ? effectiveLoc : userLoc}
          isDemoLoc={isCareMode && isDemoLoc}
        />
      </div>

      {/* 지도 하단 정보 영역 */}
      {!isCareMode ? (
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
      ) : (
        <div className="mt-3 flex flex-col gap-3">
          {/* 실시간 길 안내 또는 체험/공원 밖 안내 바 */}
          {effectiveProj?.inside && activeRoute && selectedFac ? (
            <div className="rounded-[12px] bg-[#eff6ff] px-3.5 py-2.5 text-[12px] leading-relaxed text-ink">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex flex-wrap items-center gap-1.5">
                  <span
                    className={`rounded-[6px] px-2 py-0.5 text-[11px] font-semibold text-white ${
                      isDemoLoc ? 'bg-[#d97706]' : 'bg-[#3182f6]'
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
                    className="rounded-[7px] bg-white px-2 py-0.5 text-[11px] font-semibold text-ink shadow-xs hover:bg-sunk"
                  >
                    {t.demoStop}
                  </button>
                )}
              </div>
              <p className="mt-1 text-[12px] text-ink-2">
                <span className="font-semibold text-ink">{t.routeWaypointsLabel}:</span> {t.routeFromMe}
                {activeRoute.waypoints.map((w) => ` → ${w}`).join('')}
                {' → '}
                <span className="font-semibold text-ink">{selectedFac.text[lang].name}</span>
              </p>
              <p className="mt-0.5 text-[11px] text-ink-3">{t.careCaveat}</p>
            </div>
          ) : (
            <div className="rounded-[12px] bg-[#f2f4f6] px-3.5 py-2.5 text-[12px] leading-relaxed text-ink-2">
              {locError ? (
                <p className="font-semibold text-[#f04452]">{locError}</p>
              ) : effectiveProj && !effectiveProj.inside ? (
                <p className="font-semibold text-ink">{t.routeOutsideHint(formatDistance(effectiveProj.centerDistM))}</p>
              ) : (
                <p>{t.routeOffHint}</p>
              )}
              <div className="mt-2 flex flex-wrap items-center gap-1.5">
                <span className="text-[11px] font-medium text-ink-3">{t.demoStartLabel}:</span>
                <button
                  type="button"
                  onClick={() => startDemo('kspo')}
                  className="rounded-[8px] bg-white px-2.5 py-1 text-[11px] font-semibold text-ink shadow-xs hover:bg-[#e5e8eb]"
                >
                  {t.demoKspo}
                </button>
                <button
                  type="button"
                  onClick={() => startDemo('peace')}
                  className="rounded-[8px] bg-white px-2.5 py-1 text-[11px] font-semibold text-ink shadow-xs hover:bg-[#e5e8eb]"
                >
                  {t.demoPeace}
                </button>
              </div>
            </div>
          )}

          {/* 선택된 시설 상세 카드 */}
          {selectedFac && (
            <div className="rounded-[14px] border border-line bg-[#fafbfc] p-3.5">
              <div className="flex items-start justify-between gap-2">
                <div className="min-w-0">
                  <span
                    className="inline-block rounded-[6px] px-1.5 py-0.5 text-[10px] font-bold text-white"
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
                  <h3 className="mt-1 text-[15px] font-bold leading-snug text-ink">{selectedFac.text[lang].name}</h3>
                </div>
                {activeRoute ? (
                  <span className="num shrink-0 rounded-[8px] bg-[#3182f6] px-2.5 py-0.5 text-[11px] font-bold text-white">
                    {t.distApprox(formatDistance(activeRoute.distanceM))}
                  </span>
                ) : selectedDistM !== undefined ? (
                  <span className="num shrink-0 rounded-[8px] bg-[#f2f4f6] px-2.5 py-0.5 text-[11px] font-semibold text-ink-2">
                    {t.distApprox(formatDistance(selectedDistM))}
                  </span>
                ) : null}
              </div>

              <p className="mt-1 text-[12px] font-medium text-ink-2">{selectedFac.text[lang].spot}</p>
              <p className="mt-1 text-[12px] leading-relaxed text-ink-2">{selectedFac.text[lang].detail}</p>

              <div className="mt-2 flex flex-wrap gap-1.5">
                {selectedFac.hasAccessibleRestroom && (
                  <span className="rounded-[6px] bg-white px-2 py-0.5 text-[11px] font-medium text-ink-2 ring-1 ring-black/6">
                    ♿ {t.badgeAccessibleWc}
                  </span>
                )}
                {selectedFac.hasNursing && (
                  <span className="rounded-[6px] bg-[#fce7f3] px-2 py-0.5 text-[11px] font-semibold text-[#9d174d]">
                    {t.badgeNursing}
                  </span>
                )}
                {selectedFac.hasWheelchairRental && (
                  <span className="rounded-[6px] bg-[#eff6ff] px-2 py-0.5 text-[11px] font-semibold text-[#1d4ed8]">
                    {t.badgeWheelchairRental}
                  </span>
                )}
                {selectedFac.hasAedOrMedical && (
                  <span className="rounded-[6px] bg-[#fee2e2] px-2 py-0.5 text-[11px] font-semibold text-[#d92d3a]">
                    {t.badgeAed}
                  </span>
                )}
              </div>

              <p className="mt-2 text-[11px] text-ink-3">
                {selectedFac.text[lang].hours} · {selectedFac.nearGates.map((g) => gateName(lang, g)).join('·')}
              </p>

              <div className="mt-2.5 flex flex-wrap gap-2">
                <a
                  href={externalMapUrl(selectedFac, effectiveLoc)}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1 rounded-[8px] bg-ink px-3 py-1.5 text-[12px] font-semibold text-white transition-opacity hover:opacity-90"
                >
                  {t.openExternalMap} ↗
                </a>
                {selectedFac.phone && (
                  <a
                    href={`tel:${selectedFac.phone}`}
                    className="inline-flex items-center gap-1 rounded-[8px] bg-[#f2f4f6] px-3 py-1.5 text-[12px] font-semibold text-ink hover:bg-[#e5e8eb]"
                  >
                    {t.callAction} {selectedFac.phone}
                  </a>
                )}
              </div>
            </div>
          )}

          {/* 시설 목록 */}
          <div>
            <p className="mb-1.5 text-[12px] font-semibold text-ink-3">{t.facilityListCount(sortedFacilities.length)}</p>
            <ul className="max-h-[190px] overflow-y-auto pr-1">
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
                      className={`flex w-full items-center justify-between gap-2 rounded-[8px] px-2 py-2 text-left transition-colors ${
                        active ? 'bg-[#f2f4f6] font-semibold text-ink' : 'text-ink-2 hover:bg-[#fafbfc]'
                      }`}
                    >
                      <span className="flex min-w-0 items-center gap-2">
                        <span
                          className="h-2 w-2 shrink-0 rounded-full"
                          style={{ backgroundColor: FACILITY_CAT_META[cat].color }}
                          aria-hidden
                        />
                        <span className="truncate text-[13px] text-ink">{f.text[lang].name}</span>
                        {effectiveProj?.inside && idx === 0 && (
                          <span className="shrink-0 rounded-[5px] bg-[#eff6ff] px-1.5 py-px text-[10px] font-bold text-[#3182f6]">
                            {t.nearestBadge}
                          </span>
                        )}
                      </span>
                      {(r || d !== undefined) && (
                        <span className="num shrink-0 text-[12px] font-semibold text-[#3182f6]">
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
          <div className="rounded-[12px] bg-[#fff1f2] p-3 text-[12px]">
            <p className="font-bold text-[#d92d3a]">{t.emergencyBarTitle}</p>
            <div className="mt-2 flex flex-wrap gap-1.5">
              {EMERGENCY_CONTACTS.map((c) => (
                <a
                  key={c.id}
                  href={`tel:${c.tel}`}
                  className={`inline-flex items-center gap-1 rounded-[8px] px-2.5 py-1 text-[11px] font-semibold transition-opacity hover:opacity-90 ${
                    c.urgent ? 'bg-[#f04452] text-white' : 'bg-white text-ink shadow-xs'
                  }`}
                >
                  <span>{c.label[lang]}</span>
                  <span className="num">{c.display}</span>
                </a>
              ))}
            </div>
          </div>
        </div>
      )}
    </Card>
  )
}
