import { useEffect, useId, useRef, useState } from 'react'
import * as L from 'leaflet'
import 'leaflet/dist/leaflet.css'
import { Camera, Compass, LocateFixed, Maximize2, Minus, Plus, X } from 'lucide-react'
import { T, gateName, useLang } from '../lib/i18n'
import type { UserLocation } from '../lib/geo'
import { GATE_COORDS } from '../lib/geo'
import { formatDistance } from '../lib/geo'
import { PARK_COPY } from '../lib/parkCopy'
import { MAP_VIEW_COPY } from '../lib/mapViewCopy'
import type { DeviceHeading, Facing } from '../lib/deviceHeading'
import { normalizeHeading } from '../lib/geo'
import { FACILITY_CAT_META, type FacilityCategory } from '../lib/facilities'
import { landmarkName, type MappedFacility } from '../lib/mappedFacilities'
import { insidePark, type ParkData } from '../lib/parkData'
import type { ParkRoute } from '../lib/parkRouting'
import type { GateLoad } from '../lib/model'

type Props = { data: ParkData; facilities: MappedFacility[]; selectedFacilityId: string | null; onSelectFacility: (id: string) => void; userLoc: UserLocation | null; watching?: boolean; onToggleLocation?: () => void; route: ParkRoute | null; following: boolean; onStopNavigation?: () => void; facing: Facing | null; compass: DeviceHeading } & (
  | { mode: 'gates'; best: GateLoad; highlightVenue: string | null; viewMode?: never; overviewNonce?: never; activeCategory?: never }
  | { mode: 'care'; viewMode?: 'overview' | 'single'; overviewNonce?: number; activeCategory?: FacilityCategory; best?: never; highlightVenue?: never }
)
const COPY = {
  ko: { title: '올림픽공원 지도', zoomIn: '지도 확대', zoomOut: '지도 축소', all: '전체', fit: '공원 전체 보기', target: '선택한 목적지로 이동', location: '내 위치로 이동', expand: '지도 크게 보기', close: '지도 닫기', hint: '두 손가락으로 확대 · 밀어서 이동', north: '북', region: '확대 가능한 올림픽공원 지도', recommendation: '추천', locationLabel: '내 위치', demo: '체험 위치' },
  en: { title: 'Olympic Park map', zoomIn: 'Zoom in', zoomOut: 'Zoom out', all: 'All', fit: 'View whole park', target: 'Center on destination', location: 'Center on my location', expand: 'Expand map', close: 'Close map', hint: 'Pinch to zoom · Drag to move', north: 'N', region: 'Interactive Olympic Park map', recommendation: 'Recommended', locationLabel: 'My location', demo: 'Demo location' },
  ja: { title: 'オリンピック公園の地図', zoomIn: '地図を拡大', zoomOut: '地図を縮小', all: '全体', fit: '公園全体を表示', target: '目的地を表示', location: '現在地を表示', expand: '地図を大きく表示', close: '地図を閉じる', hint: 'ピンチで拡大 · スワイプで移動', north: '北', region: 'オリンピック公園のインタラクティブ地図', recommendation: 'おすすめ', locationLabel: '現在地', demo: '体験位置' },
  zh: { title: '奥林匹克公园地图', zoomIn: '放大地图', zoomOut: '缩小地图', all: '全图', fit: '显示整个公园', target: '移至目的地', location: '移至我的位置', expand: '展开地图', close: '关闭地图', hint: '双指缩放 · 滑动移动', north: '北', region: '奥林匹克公园交互地图', recommendation: '推荐', locationLabel: '我的位置', demo: '体验位置' },
}

const PIN_SVG = {
  restroom: '<path d="M7 5h10M9 9v10m6-10v10M6 9h12"/>',
  nursing: '<path d="M12 20S4 15 4 9a4 4 0 0 1 8-1 4 4 0 0 1 8 1c0 6-8 11-8 11Z"/>',
  wheelchair: '<circle cx="12" cy="5" r="2"/><path d="M11 9v6h6l2 5M8 11a6 6 0 1 0 8 8"/>',
  emergency: '<path d="M12 5v14M5 12h14"/>',
}
function label(text: string, className: string) {
  const element = document.createElement('span')
  element.className = className
  element.textContent = text
  return element
}

function MapSurface({ expanded = false, onExpand, mapStyle, onMapStyle, ...props }: Props & { expanded?: boolean; onExpand?: () => void; mapStyle: 'street' | 'park'; onMapStyle: (style: 'street' | 'park') => void }) {
  const { data, facilities, selectedFacilityId, onSelectFacility, userLoc, watching = false, onToggleLocation, route, mode, best, highlightVenue, viewMode, overviewNonce, activeCategory, following, facing, compass } = props
  const { lang } = useLang()
  const copy = COPY[lang]
  const t = T[lang]
  const view = MAP_VIEW_COPY[lang]
  const containerRef = useRef<HTMLDivElement>(null)
  const [map, setMap] = useState<L.Map | null>(null)
  const [follow, setFollow] = useState(following)
  const pendingLocateRef = useRef(false)
  const [tileError, setTileError] = useState(false)
  const [zoomLimits, setZoomLimits] = useState({ minimum: false, maximum: false })
  const vectorRef = useRef<L.GeoJSON | null>(null)
  const directionRef = useRef<L.Marker | null>(null)
  const rotationRef = useRef<number | null>(null)
  const locationRef = useRef<{ group: L.LayerGroup; accuracy: L.Circle; dot: L.CircleMarker; tooltip: L.Tooltip; text: HTMLElement } | null>(null)
  const followStartedRef = useRef(false)
  const zoomingRef = useRef(false)
  const selected = facilities.find((facility) => facility.id === selectedFacilityId)
  const venueId = highlightVenue === 'KSPO DOME' ? 'kspo' : highlightVenue === '올림픽홀' ? 'hall' : highlightVenue === '우리금융아트홀' ? 'woori' : highlightVenue === '소마미술관' ? 'soma' : 'arena'
  const venue = highlightVenue ? data.landmarks.find((landmark) => landmark.id === venueId) : null

  useEffect(() => {
    if (!containerRef.current) return
    const bounds = L.latLngBounds(data.boundary)
    const movementBounds = bounds.pad(0.12)
    const instance = L.map(containerRef.current, { zoomControl: false, minZoom: 14, maxZoom: 20, zoomSnap: 0.1, zoomDelta: 0.5, maxBounds: movementBounds, maxBoundsViscosity: 1, attributionControl: true, scrollWheelZoom: false })
    instance.attributionControl.setPrefix(false)
    instance.attributionControl.addAttribution('<a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener noreferrer">© OpenStreetMap contributors</a> · <a href="https://opendatacommons.org/licenses/odbl/1-0/" target="_blank" rel="noopener noreferrer">ODbL</a>')
    vectorRef.current = L.geoJSON(data.features, { interactive: false, style: (feature) => {
      const { kind, highway } = feature?.properties ?? {}
      if (kind === 'park') return { color: '#c1d8c8', weight: 1.5, fillColor: '#edf5ef', fillOpacity: 1 }
      if (kind === 'water') return { color: '#c4deec', weight: 1, fillColor: '#d5e9f3', fillOpacity: 1 }
      if (kind === 'green') return { color: '#cde0ce', weight: 1, fillColor: '#dcebdd', fillOpacity: 0.8 }
      if (kind === 'building') return { color: '#bdc5c9', weight: 1.2, fillColor: '#fff', fillOpacity: 1 }
      if (kind === 'pitch') return { color: '#c8d6ce', weight: 1, fillColor: '#e3ede7', fillOpacity: 0.8 }
      if (kind === 'plaza') return { color: '#dddcd6', weight: 1, fillColor: '#f2f0e9', fillOpacity: 0.9 }
      if (['footway', 'pedestrian', 'path', 'track', 'steps'].includes(highway)) return { color: highway === 'steps' ? '#a4a198' : '#b0c4b7', weight: 2.2, dashArray: highway === 'steps' ? '2 3' : undefined, opacity: 0.9 }
      return { color: '#d9dde0', weight: ['primary', 'secondary', 'tertiary'].includes(highway) ? 6 : 3, opacity: 0.65 }
    } })
    instance.fitBounds(bounds, { padding: [12, 12], animate: false })
    const onDrag = () => setFollow(false)
    instance.on('dragstart', onDrag)
    const updateViewport = () => {
      instance.invalidateSize({ pan: false })
      const size = instance.getSize()
      if (size.x <= 32 || size.y <= 32) return
      // Recalculate from world pixels, so a previous minimum cannot clamp a smaller viewport.
      const extent = L.bounds(instance.project(movementBounds.getSouthWest(), 0), instance.project(movementBounds.getNorthEast(), 0)).getSize()
      const scale = Math.min((size.x - 32) / extent.x, (size.y - 32) / extent.y)
      const minimum = Math.max(14, Math.min(20, Math.floor(Math.log2(scale) * 10) / 10))
      if (instance.getZoom() < minimum) instance.setView(instance.getCenter(), minimum, { animate: false })
      instance.setMinZoom(minimum)
      instance.panInsideBounds(movementBounds, { animate: false })
    }
    updateViewport()
    const observer = new ResizeObserver(updateViewport)
    observer.observe(containerRef.current)
    setMap(instance)
    return () => { observer.disconnect(); instance.off('dragstart', onDrag); instance.remove(); vectorRef.current = null; setMap(null) }
  }, [data])

  useEffect(() => {
    if (!map) return
    const update = () => setZoomLimits({ minimum: map.getZoom() <= map.getMinZoom() + .0001, maximum: map.getZoom() >= map.getMaxZoom() - .0001 })
    update()
    map.on('zoomend zoomlevelschange', update)
    return () => { map.off('zoomend zoomlevelschange', update) }
  }, [map])

  useEffect(() => {
    if (!map) return
    zoomingRef.current = false
    const start = () => { zoomingRef.current = true }
    const end = () => { zoomingRef.current = false }
    map.on('zoomstart', start)
    map.on('zoomend', end)
    return () => { map.off('zoomstart', start); map.off('zoomend', end) }
  }, [map])

  useEffect(() => {
    if (!map) return
    const vector = vectorRef.current
    setTileError(false)
    if (mapStyle === 'park') {
      vector?.addTo(map)
      return () => { vector?.remove() }
    }
    let loaded = false
    // Request the whole visible viewport; clipping tiles to the park bbox creates blank edges.
    const tiles = L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', { maxNativeZoom: 19, maxZoom: 20, keepBuffer: 0, updateWhenIdle: true, updateWhenZooming: false }).addTo(map)
    tiles.on('tileerror', () => { setTileError(true); if (!loaded) vector?.addTo(map) })
    tiles.on('tileload', () => { loaded = true; setTileError(false); vector?.remove() })
    return () => { tiles.off('tileerror'); tiles.off('tileload'); tiles.remove(); vector?.remove() }
  }, [map, data, mapStyle])

  useEffect(() => {
    if (!map || mapStyle !== 'park') return
    const group = L.layerGroup().addTo(map)
    const refresh = () => {
      group.clearLayers()
      for (const landmark of data.landmarks) {
        if (landmark.id === 'info-peace' || (map.getZoom() < 16 && !['kspo', 'peace-gate', 'lake88', 'meeting'].includes(landmark.id))) continue
        L.marker([landmark.lat, landmark.lng], { icon: L.divIcon({ className: 'park-landmark-anchor', html: '', iconSize: [0, 0] }), interactive: false, keyboard: false }).bindTooltip(label(landmarkName(landmark, lang), `park-landmark-name ${landmark.id === 'kspo' ? 'park-landmark-major' : ''}`), { permanent: true, direction: 'center', className: 'park-landmark-tooltip' }).addTo(group)
      }
    }
    refresh(); map.on('zoomend', refresh)
    return () => { map.off('zoomend', refresh); group.remove() }
  }, [map, data, lang, mapStyle])

  useEffect(() => {
    if (!map || mode !== 'care') return
    const group = L.layerGroup().addTo(map)
    for (const facility of facilities) {
      const pinCat = activeCategory ?? facility.primary
      const active = viewMode !== 'overview' && facility.id === selectedFacilityId
      const icon = L.divIcon({ className: `park-facility-marker ${active ? 'is-selected' : ''}`, iconSize: [44, 44], iconAnchor: [22, 22], html: `<span class="park-facility-dot" style="--pin-color:${active ? '#1b6b4b' : FACILITY_CAT_META[pinCat].color}"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${PIN_SVG[pinCat]}</svg></span>` })
      const marker = L.marker([facility.lat, facility.lng], { icon, title: facility.text[lang].name, alt: facility.text[lang].name, keyboard: true, zIndexOffset: active ? 1000 : 100 }).addTo(group)
      marker.bindTooltip(label(facility.text[lang].name, 'park-pin-label'), { permanent: active, direction: 'top', offset: [0, -17], className: 'park-pin-tooltip' })
      marker.on('click', () => onSelectFacility(facility.id))
      marker.getElement()?.setAttribute('aria-pressed', String(active))
    }
    return () => { group.remove() }
  }, [map, facilities, selectedFacilityId, mode, viewMode, activeCategory, lang, onSelectFacility])

  useEffect(() => {
    if (!map || mode !== 'gates' || !best) return
    const group = L.layerGroup().addTo(map)
    for (const [gate, point] of Object.entries(GATE_COORDS)) {
      const active = gate === best.gate
      const content = label(`${gateName(lang, gate)}${active ? ` · ${copy.recommendation}` : ''}`, `park-gate-marker ${active ? 'is-recommended' : ''}`)
      L.marker(point, { icon: L.divIcon({ html: content, className: 'park-gate-anchor', iconSize: [100, 36], iconAnchor: [50, 18] }), interactive: false, keyboard: false }).addTo(group)
    }
    return () => { group.remove() }
  }, [map, mode, best?.gate, copy.recommendation, lang])

  useEffect(() => {
    if (!map || !route || route.points.length < 2) return
    const points = route.points.map((point): L.LatLngTuple => [point.lat, point.lng])
    const group = L.layerGroup().addTo(map)
    L.polyline(points, { color: '#fff', weight: 9, opacity: 1, interactive: false }).addTo(group)
    L.polyline(points, { color: '#1b6b4b', weight: 5, opacity: 1, interactive: false, className: 'park-live-route' }).addTo(group)
    L.circleMarker(points[points.length - 1], { radius: 5, color: '#fff', weight: 2, fillColor: '#1b6b4b', fillOpacity: 1, interactive: false }).addTo(group)
    return () => { group.remove() }
  }, [map, route])

  useEffect(() => {
    if (!map) return
    const accuracy = L.circle([0, 0], { radius: 1, weight: 1, fillOpacity: .08, interactive: false })
    const dot = L.circleMarker([0, 0], { radius: 8, color: '#fff', weight: 3, fillOpacity: 1, interactive: false, className: 'park-gps-dot' })
    const text = label('', 'park-location-label')
    // Keep the label independent of the SVG dot's redraws and retain its DOM node.
    const tooltip = L.tooltip({ permanent: true, direction: 'top', offset: [0, -9], opacity: 1, className: 'park-location-tooltip' }).setLatLng([0, 0]).setContent(text)
    const group = L.layerGroup([accuracy, dot, tooltip])
    locationRef.current = { group, accuracy, dot, tooltip, text }
    return () => { group.remove(); locationRef.current = null }
  }, [map])
  useEffect(() => {
    const layers = locationRef.current
    if (!map || !layers) return
    if (!userLoc) { layers.group.remove(); return }
    const update = () => {
      const point: L.LatLngTuple = [userLoc.lat, userLoc.lng]
      const color = '#3182f6'
      const caption = copy.locationLabel
      if (layers.text.textContent !== caption) layers.text.textContent = caption
      layers.accuracy.setLatLng(point).setRadius(Math.max(1, userLoc.accuracy)).setStyle({ color, fillColor: color })
      layers.dot.setLatLng(point).setStyle({ fillColor: color })
      layers.tooltip.setLatLng(point)
      if (!map.hasLayer(layers.group)) layers.group.addTo(map)
    }
    // Let Leaflet finish animating the existing position, then apply the latest fix.
    if (!zoomingRef.current) update()
    map.on('zoomend', update)
    return () => { map.off('zoomend', update) }
  }, [map, userLoc, copy.locationLabel])

  useEffect(() => {
    if (!map) return
    const marker = L.marker([0, 0], { icon: L.divIcon({ className: 'park-heading-anchor', html: '<div class="park-heading-pointer"><svg viewBox="0 0 96 96" aria-hidden="true"><path d="M48 48 22 5Q48-4 74 5Z" class="park-heading-cone"/><path d="m48 20-5 10 5-2 5 2Z" class="park-heading-tip"/></svg></div>', iconSize: [96, 96], iconAnchor: [48, 48] }), interactive: false, keyboard: false, zIndexOffset: 500 })
    directionRef.current = marker
    rotationRef.current = null
    return () => { marker.remove(); directionRef.current = null; rotationRef.current = null }
  }, [map])
  useEffect(() => {
    const marker = directionRef.current
    if (!map || !marker) return
    if (!userLoc || !facing) { marker.remove(); rotationRef.current = null; return }
    marker.setLatLng([userLoc.lat, userLoc.lng])
    if (!map.hasLayer(marker)) marker.addTo(map)
    const element = marker.getElement()
    const pointer = element?.querySelector<HTMLElement>('.park-heading-pointer')
    if (pointer) {
      const previous = rotationRef.current
      const degrees = previous === null ? facing.degrees : previous + ((facing.degrees - normalizeHeading(previous) + 540) % 360) - 180
      pointer.style.transform = `rotate(${degrees}deg)`
      pointer.style.setProperty('--heading-color', '#3182f6')
      pointer.dataset.heading = String(Math.round(facing.degrees))
      pointer.dataset.headingSource = facing.source
      rotationRef.current = degrees
    }
  }, [map, userLoc, facing])

  useEffect(() => { setFollow(following) }, [following])
  useEffect(() => { followStartedRef.current = false }, [map, follow])
  useEffect(() => {
    if (!watching) {
      pendingLocateRef.current = false
      return
    }
    if (pendingLocateRef.current && map && userLoc) {
      pendingLocateRef.current = false
      if (insidePark(data, userLoc)) {
        setFollow(true)
        map.setView([userLoc.lat, userLoc.lng], 18, { animate: false })
      } else {
        map.fitBounds(data.boundary, { padding: [16, 16], animate: false })
      }
    }
  }, [watching, map, userLoc, data])
  useEffect(() => {
    if (!map || !follow || !userLoc || !insidePark(data, userLoc) || zoomingRef.current) return
    if (!followStartedRef.current) {
      map.setView([userLoc.lat, userLoc.lng], Math.max(17.5, map.getZoom()), { animate: false })
      followStartedRef.current = true
    } else map.panTo([userLoc.lat, userLoc.lng], { animate: false })
  }, [map, userLoc, follow, data])
  useEffect(() => {
    if (mode !== 'care' || viewMode !== 'overview') return
    setFollow(false)
  }, [mode, viewMode, overviewNonce])
  useEffect(() => {
    if (!map) return
    if (following || follow) return
    if (mode === 'care') {
      if (viewMode === 'overview') {
        map.fitBounds(data.boundary, { padding: [16, 16], animate: false })
        return
      }
      if (selected) map.setView([selected.lat, selected.lng], 17, { animate: false })
      return
    }
    if (venue) map.setView([venue.lat, venue.lng], 17, { animate: false })
  }, [map, data.boundary, selected?.id, selected?.lat, selected?.lng, venue?.id, venue?.lat, venue?.lng, mode, viewMode, overviewNonce, following, follow])

  const button = 'inline-flex h-11 min-w-11 shrink-0 items-center justify-center rounded-[8px] text-ink hover:bg-sunk disabled:text-ink-3'
  const roadviewPoint = userLoc && insidePark(data, userLoc) ? userLoc : selected ?? venue ?? { lat: 37.5192, lng: 127.1225 }
  const headingLabel = facing ? facing.source === 'virtual' ? view.virtual : facing.source === 'travel' ? view.travel : facing.reference === 'magnetic' ? view.magnetic : view.device : compass.status === 'waiting' ? view.waiting : compass.status === 'denied' ? view.denied : compass.status === 'unavailable' ? view.unavailable : view.noHeading
  return <div className={`geographic-map-shell ${expanded ? 'is-expanded' : ''}`}>
    <div className="flex flex-wrap items-center justify-between gap-1 border-b border-line bg-white px-2 py-1">
      <select aria-label={view.mapType} className="min-h-11 max-w-[45%] rounded-[8px] bg-sunk px-2 text-[13px] font-medium text-ink" value={mapStyle} onChange={(event) => onMapStyle(event.target.value as 'street' | 'park')}>
        <option value="street">{view.streetMap}</option><option value="park">{view.parkMap}</option>
      </select>
      <div className="flex items-center gap-1">
        <a className={`${button} gap-1.5 px-2 text-[13px] font-medium`} aria-label={view.roadviewTitle} title={`${view.roadviewTitle} · ${view.roadviewNote}`} href={`https://map.kakao.com/link/roadview/${roadviewPoint.lat.toFixed(7)},${roadviewPoint.lng.toFixed(7)}`} target="_blank" rel="noopener noreferrer"><Camera size={17} aria-hidden />{view.roadview}<span className="text-[11px]" aria-hidden>↗</span></a>
        {onExpand && <button type="button" className={button} aria-label={copy.expand} title={copy.expand} onClick={onExpand}><Maximize2 size={18} aria-hidden /></button>}
      </div>
    </div>
    <div className="flex flex-wrap items-center justify-between gap-1 border-b border-line bg-white p-1" role="group" aria-label={copy.title}>
      <div className="flex">
        <button type="button" className={button} aria-label={copy.zoomOut} title={copy.zoomOut} disabled={!map || zoomLimits.minimum} onClick={() => map?.zoomOut()}><Minus size={18} aria-hidden /></button>
        <button type="button" className={button} aria-label={copy.zoomIn} title={copy.zoomIn} disabled={!map || zoomLimits.maximum} onClick={() => map?.zoomIn()}><Plus size={18} aria-hidden /></button>
        <button type="button" className={`${button} px-2 text-[13px] font-semibold`} aria-label={copy.fit} onClick={() => { setFollow(false); map?.fitBounds(data.boundary, { padding: [16, 16], animate: false }) }}>{copy.all}</button>
      </div>
      <div className="flex">
        <button
          type="button"
          data-map-locate-btn=""
          className={`${button} ${(watching || follow) ? 'bg-[#3182f6] text-white hover:bg-[#1b64da]' : ''}`}
          aria-label={watching ? (userLoc ? t.locTracking : t.locFinding) : t.locWatch}
          title={watching ? (userLoc ? t.locTracking : t.locFinding) : t.locWatch}
          aria-pressed={watching || follow}
          disabled={!onToggleLocation && !userLoc}
          onClick={() => {
            if (!watching) {
              pendingLocateRef.current = true
              onToggleLocation?.()
              return
            }
            if (userLoc && insidePark(data, userLoc) && !follow) {
              setFollow(true)
              map?.setView([userLoc.lat, userLoc.lng], 18, { animate: false })
              return
            }
            pendingLocateRef.current = false
            setFollow(false)
            if (onToggleLocation) onToggleLocation()
            else map?.fitBounds(data.boundary, { animate: false })
          }}
        >
          <LocateFixed size={19} aria-hidden />
        </button>
      </div>
    </div>
    <div className="geographic-map-frame">
      <div ref={containerRef} className="geographic-map" role="region" aria-label={copy.region} />
      {expanded && following && route ? <div className="park-map-guidance" aria-live="polite">
        <p className="text-[18px] font-semibold leading-snug text-ink">{userLoc && userLoc.accuracy > 35 ? PARK_COPY[lang].gpsLowAccuracy : PARK_COPY[lang].routeTurn(route.nextTurn.kind, formatDistance(route.nextTurn.distanceM))}</p>
        <p className="mt-1 text-[13px] text-ink-2">{PARK_COPY[lang].routeSummary(formatDistance(route.distanceM), route.walkMin)}</p>
      </div> : <span className="park-north-label" aria-hidden>↑ {copy.north}</span>}
    </div>
    {tileError && mapStyle === 'street' && <p role="status" className="bg-[#fff8e8] px-3 py-2 text-[12px] text-[#875313]">{view.tileError}</p>}
    <div className="flex flex-wrap items-center justify-between gap-2 border-t border-line bg-white px-3 py-1 text-[12px] text-ink-2">
      <span data-facing-label>{headingLabel}{facing ? ` ${Math.round(facing.degrees) % 360}°` : ''}</span>
      {facing?.source === 'travel' && (compass.status === 'denied' || compass.status === 'unavailable') && <span role="status" className="text-[#875313]">{compass.status === 'denied' ? view.denied : view.unavailable}</span>}
      <button type="button" aria-label={view.compass} aria-pressed={compass.status === 'active' || compass.status === 'waiting'} className={`${button} gap-1 px-2 text-[12px] ${compass.status === 'active' ? 'bg-[#e8f5ee] text-[#1b6b4b]' : ''}`} disabled={!userLoc} onClick={() => void compass.toggle()}><Compass size={17} aria-hidden />{compass.status === 'active' ? view.device : view.enable}</button>
      <span className="text-ink-3">{copy.hint}</span>
    </div>
  </div>
}

export default function GeographicParkMap(props: Props) {
  const { lang } = useLang()
  const copy = COPY[lang]
  const dialogRef = useRef<HTMLDialogElement>(null)
  const id = useId()
  const [expanded, setExpanded] = useState(false)
  const [mapStyle, setMapStyle] = useState<'street' | 'park'>('street')
  const hasRoute = Boolean(props.route)
  useEffect(() => {
    if (props.following && hasRoute && window.matchMedia('(max-width: 767px)').matches) setExpanded(true)
  }, [props.following, hasRoute])
  useEffect(() => {
    if (!expanded || !dialogRef.current) return
    const dialog = dialogRef.current
    const overflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    dialog.showModal()
    return () => { dialog.close(); document.body.style.overflow = overflow }
  }, [expanded])
  return <>
    <MapSurface {...props} mapStyle={mapStyle} onMapStyle={setMapStyle} onExpand={() => setExpanded(true)} />
    <dialog ref={dialogRef} aria-labelledby={id} className="park-map-dialog" onClose={() => setExpanded(false)}>
      {expanded && <div className="flex h-full min-h-0 flex-col">
        <header className="flex shrink-0 items-center justify-between border-b border-line px-4 py-2">
          <h2 id={id} className="text-[18px] font-semibold">{copy.title}</h2>
          <div className="flex shrink-0 items-center gap-1">
            {props.following && props.onStopNavigation && <button type="button" className="min-h-11 rounded-[8px] bg-sunk px-3 text-[13px] font-medium" onClick={() => { props.onStopNavigation?.(); setExpanded(false) }}>{PARK_COPY[lang].stopNavigation}</button>}
            <button type="button" autoFocus className="inline-flex h-11 w-11 items-center justify-center rounded-[8px] hover:bg-sunk" aria-label={copy.close} onClick={() => setExpanded(false)}><X size={22} aria-hidden /></button>
          </div>
        </header>
        <MapSurface {...props} mapStyle={mapStyle} onMapStyle={setMapStyle} expanded />
      </div>}
    </dialog>
  </>
}
