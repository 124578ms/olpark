import { lazy, Suspense, useEffect, useMemo, useRef, useState } from 'react'
import { Accessibility, Volume2, VolumeX } from 'lucide-react'
import { EMERGENCY_CONTACTS, FACILITY_CAT_META, externalMapUrl, type FacilityCategory, type FacilityFilter } from '../lib/facilities'
import { distanceMeters, formatDistance, PARK_CENTER, type UserLocation } from '../lib/geo'
import { T, gateName, useLang } from '../lib/i18n'
import { mappedFacilities } from '../lib/mappedFacilities'
import { insidePark, useParkData } from '../lib/parkData'
import { PARK_COPY } from '../lib/parkCopy'
import { createRoutePlanner, type ParkRoute, type RouteProfile } from '../lib/parkRouting'
import { useDeviceHeading, type Facing } from '../lib/deviceHeading'
import { Card, WidgetHead } from './ui'
const GeographicParkMap = lazy(() => import('./GeographicParkMap'))

const FACILITY_FILTERS: { id: FacilityFilter; activeBg: string; dot?: string }[] = [
  { id: 'all', activeBg: 'bg-ink text-white' },
  { id: 'restroom', activeBg: 'bg-[#0f766e] text-white', dot: FACILITY_CAT_META.restroom.color },
  { id: 'nursing', activeBg: 'bg-[#be185d] text-white', dot: FACILITY_CAT_META.nursing.color },
  { id: 'wheelchair', activeBg: 'bg-[#3182f6] text-white', dot: FACILITY_CAT_META.wheelchair.color },
  { id: 'emergency', activeBg: 'bg-[#f04452] text-white', dot: FACILITY_CAT_META.emergency.color },
]

/** Facility filters update this page's map; they never navigate to the forecast. */
export function FacilityFinder({ careFilter, onFilter, userLoc, watching, locError, onToggleLocation, voiceEnabled = false, onToggleVoice, onSpeak }: {
  careFilter: FacilityFilter
  onFilter: (filter: FacilityFilter) => void
  userLoc: UserLocation | null
  watching: boolean
  locError: string | null
  onToggleLocation: () => void
  voiceEnabled?: boolean
  onToggleVoice?: () => void
  onSpeak?: (text: string) => void
}) {
  const { lang } = useLang()
  const t = { ...T[lang], ...PARK_COPY[lang] }
  const filterLabels: Record<FacilityFilter, string> = { all: t.facAll, restroom: t.facRestroom, nursing: t.facNursing, wheelchair: t.facWheelchair, emergency: t.facEmergency }
  const filterGroupLabel = { ko: '시설 종류', en: 'Facility categories', ja: '施設の種類', zh: '设施类型' }[lang]
  const [selectedFacId, setSelectedFacId] = useState<string>('info-peace')
  const [mapFocusMode, setMapFocusMode] = useState<'overview' | 'single'>('overview')
  const [overviewNonce, setOverviewNonce] = useState(0)
  const [routeProfile, setRouteProfile] = useState<RouteProfile>('walk')
  const [navigating, setNavigating] = useState(false)
  const { data: park, error: mapError, retry: retryMap } = useParkData()
  const allFacilities = useMemo(() => park ? mappedFacilities(park) : [], [park])
  const compass = useDeviceHeading(watching)
  const facing = useMemo<Facing | null>(() => {
    if (!watching) return null
    if (compass.heading) return compass.heading
    if (typeof userLoc?.heading === 'number' && (userLoc.speed ?? 0) >= .5) return { degrees: userLoc.heading, source: 'travel' }
    return null
  }, [watching, compass.heading, userLoc])
  const effectiveLoc = userLoc

  const effectiveProj = useMemo(
    () => effectiveLoc && park ? { inside: insidePark(park, effectiveLoc), centerDistM: distanceMeters(effectiveLoc.lat, effectiveLoc.lng, ...PARK_CENTER) } : null,
    [effectiveLoc, park],
  )

  const filteredFacilities = useMemo(
    () => (careFilter === 'all' ? allFacilities : allFacilities.filter((f) => f.categories.includes(careFilter))),
    [careFilter, allFacilities],
  )
  const planner = useMemo(() => park && effectiveLoc && effectiveProj?.inside ? createRoutePlanner(park, effectiveLoc, routeProfile) : null, [park, effectiveLoc, effectiveProj?.inside, routeProfile])

  const { sortedFacilities, routeById, directDistById } = useMemo(() => {
    const routes = new Map<string, ParkRoute>()
    const directs = new Map<string, number>()

    if (effectiveLoc && planner) {
      for (const f of filteredFacilities) {
        const r = planner.routeTo(f)
        if (r) routes.set(f.id, r)
        directs.set(f.id, distanceMeters(effectiveLoc.lat, effectiveLoc.lng, f.lat, f.lng))
      }
      const sorted = [...filteredFacilities].sort((a, b) => (routes.get(a.id)?.distanceM ?? Infinity) - (routes.get(b.id)?.distanceM ?? Infinity))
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
  }, [effectiveLoc, planner, filteredFacilities])

  // Preserve an explicitly chosen destination when the first GPS fix arrives.
  useEffect(() => {
    if (!sortedFacilities.some((f) => f.id === selectedFacId) && sortedFacilities.length > 0) {
      setSelectedFacId(sortedFacilities[0].id)
    }
  }, [sortedFacilities, selectedFacId])

  const chooseFacility = (id: string) => {
    setSelectedFacId(id)
    setMapFocusMode('single')
    if (voiceEnabled && onSpeak) {
      const target = allFacilities.find((item) => item.id === id)
      if (target) {
        const r = effectiveProj?.inside ? (routeById.get(id) ?? null) : null
        const d = directDistById.get(id)
        const base = buildFacilitySpeech(target, r, d)
        onSpeak(r ? `${base} ${buildFullRouteSpeech(target, r)}` : base)
      }
    }
  }

  const selectFilter = (next: FacilityFilter) => {
    onFilter(next)
    setMapFocusMode('overview')
    setOverviewNonce((n) => n + 1)
    const list = next === 'all' ? allFacilities : allFacilities.filter((facility) => facility.categories.includes(next))
    let chosen = list[0]
    if (planner) {
      const nearest = [...list].sort(
        (a, b) => (planner.routeTo(a)?.distanceM ?? Infinity) - (planner.routeTo(b)?.distanceM ?? Infinity),
      )[0]
      if (nearest) chosen = nearest
    }
    if (chosen) setSelectedFacId(chosen.id)
    if (voiceEnabled && onSpeak) {
      const catSummary = {
        ko: `${filterLabels[next]} ${list.length}곳을 공원 전체 지도에 표시했습니다.${chosen ? ` 현재 선택된 시설은 ${chosen.text.ko.name}이며, 목록이나 지도에서 시설을 고르거나 길안내 시작을 누르면 상세 보행 경로를 읽어드립니다.` : ''}`,
        en: `Showing all ${list.length} ${filterLabels[next]} locations on the whole park map.${chosen ? ` Currently selected: ${chosen.text.en.name}. Choose a place or start guidance to hear walking directions.` : ''}`,
        ja: `${filterLabels[next]}${list.length}か所を公園全体の地図に表示しました。${chosen ? `現在選択中は${chosen.text.ja.name}です。施設を選ぶか案内開始を押すと徒歩ルートを音声案内します。` : ''}`,
        zh: `已在全园地图上显示全部${list.length}处${filterLabels[next]}。${chosen ? `当前已选择${chosen.text.zh.name}，选择设施或开始导航即可收听详细步行指引。` : ''}`,
      }[lang]
      onSpeak(catSummary)
    }
  }

  const selectedFac = sortedFacilities.find((f) => f.id === selectedFacId) ?? sortedFacilities[0] ?? null
  const activeRoute = selectedFac && effectiveProj?.inside ? (routeById.get(selectedFac.id) ?? null) : null
  const selectedDistM = selectedFac ? directDistById.get(selectedFac.id) : undefined

  const buildFacilitySpeech = (fac: (typeof allFacilities)[number], r: ParkRoute | null, directDist?: number) => {
    const txt = fac.text[lang]
    const features = [
      fac.hasAccessibleRestroom ? t.badgeAccessibleWc : null,
      fac.hasNursing ? t.badgeNursing : null,
      fac.hasWheelchairRental ? t.badgeWheelchairRental : null,
      fac.hasAedOrMedical ? t.badgeAed : null,
    ].filter(Boolean)
    const distM = r?.distanceM ?? directDist
    const distPart = distM !== undefined ? t.distApprox(formatDistance(distM)) : ''
    const gatePart = fac.nearGates.length > 0 ? fac.nearGates.map((g) => gateName(lang, g)).join(', ') : ''
    return {
      ko: [
        `${txt.name}. ${txt.spot}.`,
        txt.detail,
        features.length ? `지원 편의: ${features.join(', ')}.` : '',
        txt.hours ? `이용 시간: ${txt.hours}.` : '',
        gatePart ? `가까운 출입문: ${gatePart}.` : '',
        distPart ? `예상 거리: ${distPart}.` : '',
        fac.phone ? `전화번호 ${fac.phone}.` : '',
      ].filter(Boolean).join(' '),
      en: [
        `${txt.name}. ${txt.spot}.`,
        txt.detail,
        features.length ? `Features: ${features.join(', ')}.` : '',
        txt.hours ? `Hours: ${txt.hours}.` : '',
        gatePart ? `Near gates: ${gatePart}.` : '',
        distPart ? `Distance: ${distPart}.` : '',
        fac.phone ? `Phone: ${fac.phone}.` : '',
      ].filter(Boolean).join(' '),
      ja: [
        `${txt.name}。${txt.spot}。`,
        txt.detail,
        features.length ? `設備: ${features.join('、')}。` : '',
        txt.hours ? `利用時間: ${txt.hours}。` : '',
        gatePart ? `最寄りゲート: ${gatePart}。` : '',
        distPart ? `予想距離: ${distPart}。` : '',
        fac.phone ? `電話番号 ${fac.phone}。` : '',
      ].filter(Boolean).join(' '),
      zh: [
        `${txt.name}。${txt.spot}。`,
        txt.detail,
        features.length ? `配备设施: ${features.join('、')}。` : '',
        txt.hours ? `开放时间: ${txt.hours}。` : '',
        gatePart ? `邻近入口: ${gatePart}。` : '',
        distPart ? `预计距离: ${distPart}。` : '',
        fac.phone ? `电话 ${fac.phone}。` : '',
      ].filter(Boolean).join(' '),
    }[lang]
  }

  const buildFullRouteSpeech = (fac: (typeof allFacilities)[number], r: ParkRoute) => {
    const dir = t.compassDirs[r.bearing]
    const wpChain = [t.routeFromMe, ...r.waypoints, fac.text[lang].name].join(', ')
    const turnMsg = effectiveLoc && effectiveLoc.accuracy > 35
      ? t.gpsLowAccuracy
      : t.routeTurn(r.nextTurn.kind, formatDistance(r.nextTurn.distanceM))
    const stepNote = routeProfile === 'avoid-steps'
      ? { ko: '계단 피하기 경로가 적용되었습니다.', en: 'Step-free route avoiding stairs is active.', ja: '階段を避けるルートが適用されています。', zh: '已启用避开台阶路线。' }[lang]
      : r.steps
        ? t.routeHasSteps
        : ''
    return {
      ko: `${fac.text.ko.name}까지 도보 길안내입니다. 총 거리 ${t.routeSummary(formatDistance(r.distanceM), r.walkMin)}, ${t.routeDirLabel(dir)}. ${stepNote} 다음 안내: ${turnMsg}. 전체 경유지: ${wpChain}.`,
      en: `Walking route to ${fac.text.en.name}. ${t.routeSummary(formatDistance(r.distanceM), r.walkMin)}, ${t.routeDirLabel(dir)}. ${stepNote} Next direction: ${turnMsg}. Waypoints: ${wpChain}.`,
      ja: `${fac.text.ja.name}までの徒歩ルート案内です。${t.routeSummary(formatDistance(r.distanceM), r.walkMin)}、${t.routeDirLabel(dir)}。${stepNote} 次の案内: ${turnMsg}。経由地: ${wpChain}。`,
      zh: `前往${fac.text.zh.name}的步行导航。${t.routeSummary(formatDistance(r.distanceM), r.walkMin)}，${t.routeDirLabel(dir)}。${stepNote} 下一步提示：${turnMsg}。途经点：${wpChain}。`,
    }[lang]
  }

  const startNavigation = () => {
    if (navigating && watching) {
      setNavigating(false)
      onToggleLocation()
      if (voiceEnabled && onSpeak) {
        onSpeak({
          ko: '도보 길안내를 종료했습니다.',
          en: 'Walking guidance ended.',
          ja: '徒歩ルート案内を終了しました。',
          zh: '已结束步行导航。',
        }[lang])
      }
    } else {
      setMapFocusMode('single')
      setNavigating(true)
      if (!watching) onToggleLocation()
      if (voiceEnabled && onSpeak && selectedFac) {
        if (activeRoute) {
          onSpeak(buildFullRouteSpeech(selectedFac, activeRoute))
        } else {
          onSpeak({
            ko: `${selectedFac.text.ko.name}까지 위치 확인 및 도보 길안내를 시작합니다. 현재 위치가 확인되면 회전 방향과 경유지를 바로 읽어드립니다.`,
            en: `Starting walking guidance to ${selectedFac.text.en.name}. Directions will be spoken as soon as GPS locks.`,
            ja: `${selectedFac.text.ja.name}への徒歩案内を開始します。現在地が確定すると経路を音声でお知らせします。`,
            zh: `正在开启前往${selectedFac.text.zh.name}的步行导航。定位成功后将立即语音播报路线。`,
          }[lang])
        }
      }
    }
  }

  const mapNode = (
    <div className="min-w-0">
      {selectedFac && (
        <label className="mb-3 block text-[13px] font-semibold text-ink-2">
          {t.mapDestinationLabel}
          <select aria-label={t.mapDestinationLabel} value={selectedFac.id} onChange={(event) => chooseFacility(event.target.value)} className="mt-1.5 block min-h-12 w-full rounded-[10px] border border-line-strong bg-white px-3 text-[15px] font-semibold text-ink">
            {sortedFacilities.map((facility) => <option key={facility.id} value={facility.id}>{facility.text[lang].name}</option>)}
          </select>
        </label>
      )}
      {selectedFac && <div className="mb-3 flex flex-wrap items-center justify-between gap-3">
        <label className="inline-flex min-h-11 items-center gap-2 text-[13px] font-medium text-ink-2">
          <input type="checkbox" className="h-4 w-4 accent-[#1b6b4b]" checked={routeProfile === 'avoid-steps'} onChange={(event) => setRouteProfile(event.target.checked ? 'avoid-steps' : 'walk')} />
          {t.avoidSteps}
        </label>
        <button type="button" className="min-h-12 rounded-[10px] bg-[#1b6b4b] px-5 py-3 text-[15px] font-semibold text-white hover:bg-[#15583e]" onClick={startNavigation}>{navigating && watching ? t.stopNavigation : t.startNavigation}</button>
      </div>}
      {park ? <Suspense fallback={<p role="status" className="py-16 text-center text-[14px] text-ink-2">{t.mapLoading}</p>}><GeographicParkMap
        data={park}
        mode="care"
        viewMode={mapFocusMode}
        overviewNonce={overviewNonce}
        activeCategory={careFilter !== 'all' ? careFilter : undefined}
        facilities={filteredFacilities}
        selectedFacilityId={selectedFac?.id ?? null}
        onSelectFacility={chooseFacility}
        route={activeRoute}
        userLoc={effectiveLoc}
        watching={watching}
        onToggleLocation={onToggleLocation}
        following={navigating && watching}
        facing={facing}
        compass={compass}
        onStopNavigation={startNavigation}
      /></Suspense> : <div role="status" className="rounded-[14px] border border-line bg-sunk px-4 py-16 text-center text-[14px] text-ink-2">{mapError ? <>{t.mapLoadError}<button type="button" className="ml-3 min-h-11 rounded-[8px] bg-white px-4 font-semibold" onClick={retryMap}>{t.retryMap}</button></> : t.mapLoading}</div>}
    </div>
  )

  const lastSpokenRouteKeyRef = useRef('')
  const lastSpokenTurnRef = useRef('')
  const lastSpokenAlertRef = useRef('')
  useEffect(() => {
    if (!voiceEnabled || !onSpeak) {
      lastSpokenRouteKeyRef.current = ''
      lastSpokenTurnRef.current = ''
      lastSpokenAlertRef.current = ''
      return
    }
    if (locError) {
      if (locError !== lastSpokenAlertRef.current) {
        lastSpokenAlertRef.current = locError
        onSpeak(locError)
      }
      return
    }
    if (effectiveProj && !effectiveProj.inside) {
      const outsideMsg = t.routeOutsideHint(formatDistance(effectiveProj.centerDistM))
      if (outsideMsg !== lastSpokenAlertRef.current) {
        lastSpokenAlertRef.current = outsideMsg
        onSpeak(outsideMsg)
      }
      return
    }
    lastSpokenAlertRef.current = ''
    if (!effectiveProj?.inside || !activeRoute || !selectedFac) {
      lastSpokenRouteKeyRef.current = ''
      lastSpokenTurnRef.current = ''
      return
    }
    const routeKey = `${selectedFac.id}:${routeProfile}`
    const accuracyLow = Boolean(effectiveLoc && effectiveLoc.accuracy > 35)
    const turnMsg = accuracyLow
      ? t.gpsLowAccuracy
      : t.routeTurn(activeRoute.nextTurn.kind, formatDistance(activeRoute.nextTurn.distanceM))
    if (routeKey !== lastSpokenRouteKeyRef.current) {
      lastSpokenRouteKeyRef.current = routeKey
      lastSpokenTurnRef.current = turnMsg
      onSpeak(buildFullRouteSpeech(selectedFac, activeRoute))
      return
    }
    if (turnMsg !== lastSpokenTurnRef.current) {
      lastSpokenTurnRef.current = turnMsg
      onSpeak(turnMsg)
    }
  }, [voiceEnabled, onSpeak, locError, effectiveProj?.inside, effectiveProj?.centerDistM, activeRoute, selectedFac, routeProfile, effectiveLoc, lang, t])

  const voiceBadgeLabel = { ko: voiceEnabled ? '음성 안내 켜짐' : '음성 안내 꺼짐', en: voiceEnabled ? 'Voice on' : 'Voice off', ja: voiceEnabled ? '音声オン' : '音声オフ', zh: voiceEnabled ? '语音开启' : '语音关闭' }[lang]
  const speakRouteBtnLabel = { ko: '경로 전체 듣기', en: 'Read full route', ja: '全ルートを聴く', zh: '朗读全程路线' }[lang]
  const speakCardBtnLabel = { ko: '시설 음성 듣기', en: 'Listen', ja: '音声で聴く', zh: '语音播报' }[lang]
  const routeStatusNode =
    effectiveProj?.inside && activeRoute && selectedFac ? (
      <div data-park-route-status className="rounded-[14px] border border-line bg-white p-4 text-[13px] leading-relaxed text-ink">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap items-center gap-1.5">
            <span className="rounded-[6px] bg-[#3182f6] px-2 py-0.5 text-[11px] font-semibold text-white">
              {navigating && watching ? t.routeActiveBadge : t.routePreviewBadge}
            </span>
            <span className="font-bold text-ink">
              {t.routeSummary(formatDistance(activeRoute.distanceM), activeRoute.walkMin)}
            </span>
            <span className="text-ink-2">· {t.routeDirLabel(t.compassDirs[activeRoute.bearing])}</span>
          </div>
          <div className="flex flex-wrap items-center gap-1.5">
            {onSpeak && (
              <button
                type="button"
                data-speak-route=""
                onClick={() => onSpeak(buildFullRouteSpeech(selectedFac, activeRoute))}
                className="inline-flex min-h-8 items-center gap-1 rounded-full bg-[#e8f5ee] px-2.5 py-1 text-[11.5px] font-semibold text-[#1b6b4b] transition-colors hover:bg-[#d7eee2]"
              >
                <Volume2 size={13} aria-hidden="true" />
                <span>{speakRouteBtnLabel}</span>
              </button>
            )}
            {onToggleVoice && (
              <button
                type="button"
                onClick={onToggleVoice}
                aria-pressed={voiceEnabled}
                className={`inline-flex min-h-8 items-center gap-1 rounded-full px-2.5 py-1 text-[11.5px] font-semibold transition-colors ${
                  voiceEnabled ? 'bg-[#1b6b4b] text-white' : 'bg-[#f2f4f6] text-ink-2 hover:text-ink'
                }`}
              >
                {voiceEnabled ? <Volume2 size={13} aria-hidden="true" /> : <VolumeX size={13} aria-hidden="true" />}
                <span>{voiceBadgeLabel}</span>
              </button>
            )}
          </div>
        </div>
        {locError && <p role="status" className="mt-2 font-semibold text-[#d92d3a]">{locError}</p>}
        <p className="mt-2 text-[18px] font-semibold leading-snug text-ink" aria-live="polite">
          {effectiveLoc && effectiveLoc.accuracy > 35 ? t.gpsLowAccuracy : t.routeTurn(activeRoute.nextTurn.kind, formatDistance(activeRoute.nextTurn.distanceM))}
        </p>
        <p className="mt-1 text-[13px] text-ink-2">
          <span className="font-semibold text-ink">{t.routeWaypointsLabel}:</span> {t.routeFromMe}
          {activeRoute.waypoints.map((w) => ` → ${w}`).join('')}
          {' → '}
          <span className="font-semibold text-ink">{selectedFac.text[lang].name}</span>
        </p>
        {effectiveLoc && <p className="mt-1 text-[12px] text-ink-2">{t.gpsAccuracy(Math.round(effectiveLoc.accuracy))}{activeRoute.steps ? ` · ${t.routeHasSteps}` : ''}</p>}
        <p className="mt-2 text-[12px] text-ink-2">{t.careCaveat}</p>
      </div>
    ) : (
      <div className="rounded-[12px] bg-[#f2f4f6] px-3.5 py-2.5 text-[12px] leading-relaxed text-ink-2">
        {locError ? (
          <p className="font-semibold text-[#f04452]">{locError}</p>
        ) : effectiveProj && !effectiveProj.inside ? (
          <p className="font-semibold text-ink">{t.routeOutsideHint(formatDistance(effectiveProj.centerDistM))}</p>
        ) : effectiveLoc ? (
          <p className="font-semibold text-ink">{t.routeUnavailable}</p>
        ) : (
          <p>{t.routeOffHint}</p>
        )}
      </div>
    )

  const careDetailsNode = (
    <div className="flex min-w-0 flex-col gap-3">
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
              <h3 className="mt-1 text-[18px] font-bold leading-snug text-ink">{selectedFac.text[lang].name}</h3>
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

          <p className="mt-2 text-[14px] font-medium text-ink-2">{selectedFac.text[lang].spot}</p>
          <p className="mt-1 text-[14px] leading-relaxed text-ink-2">{selectedFac.text[lang].detail}</p>

          <div className="mt-2 flex flex-wrap gap-1.5">
            {selectedFac.hasAccessibleRestroom && (
              <span className="inline-flex items-center gap-1 rounded-[6px] bg-white px-2 py-0.5 text-[11px] font-medium text-ink-2 ring-1 ring-black/6">
                <Accessibility size={14} aria-hidden /> {t.badgeAccessibleWc}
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

          <p className="mt-2 text-[12px] leading-relaxed text-ink-2">
            {selectedFac.text[lang].hours}{selectedFac.nearGates.length > 0 ? ` · ${selectedFac.nearGates.map((g) => gateName(lang, g)).join('·')}` : ''}
          </p>
          <p className="mt-2 text-[12px] text-ink-2">{selectedFac.positionKind === 'area' ? t.positionArea : selectedFac.positionKind === 'building' ? t.positionBuilding : t.positionOsm} · <a href={`https://www.openstreetmap.org/${selectedFac.osmRef}`} target="_blank" rel="noreferrer" className="underline underline-offset-2">{t.positionSource}</a></p>

          <div className="mt-2.5 flex flex-wrap gap-2">
            {onSpeak && (
              <button
                type="button"
                data-speak-card=""
                onClick={() => {
                  const base = buildFacilitySpeech(selectedFac, activeRoute, selectedDistM)
                  onSpeak(activeRoute ? `${base} ${buildFullRouteSpeech(selectedFac, activeRoute)}` : base)
                }}
                className="inline-flex min-h-11 items-center gap-1.5 rounded-[8px] bg-[#e8f5ee] px-3 py-2 text-[13px] font-semibold text-[#1b6b4b] transition-colors hover:bg-[#d7eee2]"
              >
                <Volume2 size={15} aria-hidden="true" />
                <span>{speakCardBtnLabel}</span>
              </button>
            )}
            <a
              href={externalMapUrl(selectedFac)}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex min-h-11 items-center gap-1 rounded-[8px] bg-ink px-3 py-2 text-[13px] font-semibold text-white transition-opacity hover:opacity-90"
            >
              {t.openExternalMap} ↗
            </a>
            {selectedFac.phone && (
              <a
                href={`tel:${selectedFac.phone}`}
                className="inline-flex min-h-11 items-center gap-1 rounded-[8px] bg-[#f2f4f6] px-3 py-2 text-[13px] font-semibold text-ink hover:bg-[#e5e8eb]"
              >
                {t.callAction} {selectedFac.phone}
              </a>
            )}
          </div>
        </div>
      )}

      <div>
        <p className="mb-1.5 text-[12px] font-semibold text-ink-3">{t.facilityListCount(sortedFacilities.length)}</p>
        <div className="relative">
          <ul className="max-h-[260px] overflow-y-auto pr-1 pb-4">
            {sortedFacilities.map((f, idx) => {
              const active = f.id === selectedFac?.id
              const r = routeById.get(f.id)
              const d = directDistById.get(f.id)
              const cat = (careFilter !== 'all' ? careFilter : f.primary) as FacilityCategory
              return (
                <li key={f.id} className="border-t border-line first:border-t-0">
                  <button
                    type="button"
                    onClick={() => chooseFacility(f.id)}
                    aria-pressed={active}
                    className={`flex min-h-12 w-full items-center justify-between gap-2 rounded-[8px] px-2 py-2 text-left transition-colors ${
                      active ? 'bg-[#f2f4f6] font-semibold text-ink' : 'text-ink-2 hover:bg-[#fafbfc]'
                    }`}
                  >
                    <span className="flex min-w-0 items-center gap-2">
                      <span
                        className="h-2 w-2 shrink-0 rounded-full"
                        style={{ backgroundColor: FACILITY_CAT_META[cat].color }}
                        aria-hidden
                      />
                      <span className="text-[14px] leading-snug text-ink">{f.text[lang].name}</span>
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
          {sortedFacilities.length > 5 && (
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-x-0 bottom-0 h-8 bg-gradient-to-t from-white via-white/85 to-transparent"
            />
          )}
        </div>
        {sortedFacilities.length > 5 && (
          <p data-facility-scroll-hint="" className="mt-1 text-center text-[11.5px] font-medium text-ink-3">
            {{
              ko: `아래로 스크롤해 전체 ${sortedFacilities.length}곳 보기`,
              en: `Scroll down to see all ${sortedFacilities.length} places`,
              ja: `下にスクロールして全${sortedFacilities.length}件を表示`,
              zh: `向下滚动查看全部${sortedFacilities.length}处`,
            }[lang]}
          </p>
        )}
      </div>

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
  )

  return <Card className="p-4 sm:p-6">
    <section data-facility-finder aria-labelledby="facility-finder-heading">
      <WidgetHead id="facility-finder-heading" title={t.careTitle} subtitle={t.careDesc} />
      <div className="mt-4 flex flex-wrap gap-2" role="group" aria-label={filterGroupLabel}>
        {FACILITY_FILTERS.map((filter) => {
          const active = careFilter === filter.id
          return <button key={filter.id} type="button" aria-pressed={active} onClick={() => selectFilter(filter.id)} className={`inline-flex min-h-11 items-center gap-1.5 rounded-[10px] px-3 py-2 text-[14px] font-semibold transition-colors ${active ? filter.activeBg : 'bg-[#f2f4f6] text-ink-2 hover:bg-[#e5e8eb] hover:text-ink'}`}>
            {filter.dot && <span className="h-2 w-2 rounded-full" style={{ backgroundColor: active ? '#ffffff' : filter.dot }} aria-hidden />}
            {filterLabels[filter.id]}{filter.id === 'all' ? ` ${allFacilities.length}` : ''}
          </button>
        })}
      </div>
      <div className="mt-4 grid grid-cols-1 items-start gap-5 lg:grid-cols-[minmax(0,1.45fr)_minmax(0,1fr)]">
        <div className="flex min-w-0 flex-col gap-3 lg:sticky lg:top-20">
          {(effectiveLoc || locError) && routeStatusNode}
          {mapNode}
          {!effectiveLoc && !locError && routeStatusNode}
          <details className="rounded-[10px] border border-line px-3 py-2 text-[12px] leading-relaxed text-ink-2">
            <summary className="min-h-8 cursor-pointer font-medium">{t.mapDataNotes}</summary>
            <p className="mt-2">{t.careCaveat} {t.stepFreeCaveat}</p>
            {park && <p className="mt-2">© OpenStreetMap contributors · {park.metadata.importedAt.slice(0, 10)} · <a href={`${import.meta.env.BASE_URL}data/park-map.json`} download className="underline underline-offset-2">{t.downloadMapData}</a> · <a href="https://opendatacommons.org/licenses/odbl/1-0/" target="_blank" rel="noreferrer" className="underline underline-offset-2">ODbL 1.0</a></p>}
          </details>
        </div>
        {careDetailsNode}
      </div>
    </section>
  </Card>
}
