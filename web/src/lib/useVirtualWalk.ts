import { useEffect, useMemo, useState } from 'react'
import { normalizeHeading, type UserLocation } from './geo'
import type { MappedFacility } from './mappedFacilities'
import type { ParkData } from './parkData'
import { createRoutePlanner, demoLocation, type RouteProfile } from './parkRouting'
import { detourLocation, headingAlongRoute, outsideLocation, pointAlongRoute } from './virtualWalk'

export type VirtualOrigin = 'kspo' | 'peace' | 'meeting' | 'soma' | 'swim'
export function useVirtualWalk(data: ParkData | null, target: MappedFacility | null, profile: RouteProfile) {
  const [enabled, setEnabled] = useState(() => new URLSearchParams(window.location.search).get('simulate') === '1' && window.location.hash === '#care')
  const [originId, setOriginId] = useState<VirtualOrigin>('kspo')
  const [override, setOverride] = useState<UserLocation | null>(null)
  const [meters, setMeters] = useState(0)
  const [playing, setPlaying] = useState(false)
  const [speed, setSpeed] = useState(30)
  const [headingOffset, setHeadingOffset] = useState(0)
  const [inaccurate, setInaccurate] = useState(false)
  const [outside, setOutside] = useState(false)
  const [event, setEvent] = useState<'detour' | 'no-detour' | null>(null)
  const origin = useMemo(() => override ?? (data ? demoLocation(data, originId) : null), [data, originId, override])
  const trip = useMemo(() => enabled && data && origin && target ? createRoutePlanner(data, origin, profile)?.routeTo(target) ?? null : null, [enabled, data, origin, target, profile])

  useEffect(() => { setMeters(0); setPlaying(false); setHeadingOffset(0) }, [trip])
  const total = trip?.distanceM ?? 0
  const atEnd = Boolean(trip && meters >= total - 0.01)
  const travelHeading = useMemo(() => trip ? headingAlongRoute(trip.points, meters) : null, [trip, meters])
  const facingHeading = outside || travelHeading === null ? null : normalizeHeading(travelHeading + headingOffset)
  const position = useMemo<UserLocation | null>(() => {
    if (!enabled || !data || !origin) return null
    if (outside) return outsideLocation(data)
    const point = trip ? pointAlongRoute(trip.points, meters) : origin
    return point ? { ...point, accuracy: inaccurate ? 100 : 10, heading: travelHeading, speed: playing ? 1.25 : 0 } : null
  }, [enabled, data, origin, outside, trip, meters, inaccurate, travelHeading, playing])

  useEffect(() => {
    if (!enabled || !playing || !trip || outside || total < 0.01) return
    let last = performance.now()
    const timer = window.setInterval(() => {
      const now = performance.now()
      const elapsed = (now - last) / 1000
      last = now
      setMeters((value) => Math.min(total, value + elapsed * 1.25 * speed))
    }, 250)
    return () => window.clearInterval(timer)
  }, [enabled, playing, trip, total, speed, outside])
  useEffect(() => { if (atEnd) setPlaying(false) }, [atEnd])
  useEffect(() => {
    if (!enabled) return
    const pauseWhenHidden = () => { if (document.hidden) setPlaying(false) }
    document.addEventListener('visibilitychange', pauseWhenHidden)
    return () => document.removeEventListener('visibilitychange', pauseWhenHidden)
  }, [enabled])

  const reset = () => { setMeters(0); setPlaying(false); setOverride(null); setOutside(false); setInaccurate(false); setEvent(null); setHeadingOffset(0) }
  const activate = (id: VirtualOrigin = 'kspo') => { setOriginId(id); reset(); setEnabled(true) }
  const chooseOrigin = (id: VirtualOrigin) => { setOriginId(id); reset() }
  const togglePlay = () => {
    if (!trip || outside || total < .01) return
    if (atEnd) setMeters(0)
    setPlaying((value) => !value)
  }
  const seek = (percent: number) => { setMeters(Math.max(0, Math.min(1, percent / 100)) * total); setPlaying(false) }
  const detour = () => {
    if (!data || !position || !trip || !target) return
    const next = detourLocation(data, position, trip, target, profile)
    setPlaying(false)
    setOutside(false)
    if (next) { setOverride(next); setInaccurate(false); setEvent('detour') } else setEvent('no-detour')
  }
  return { enabled, originId, position, trip, meters, total, playing, speed, inaccurate, outside, event, atEnd, facingHeading, customOrigin: Boolean(override), percent: total > 0 ? Math.min(100, meters / total * 100) : atEnd ? 100 : 0,
    activate, chooseOrigin, exit: () => { setPlaying(false); setEnabled(false) }, pause: () => setPlaying(false), reset, togglePlay, seek, detour, setSpeed,
    toggleAccuracy: () => setInaccurate((value) => !value),
    toggleOutside: () => { setPlaying(false); setOutside((value) => !value) },
    normal: () => { setInaccurate(false); setOutside(false); setEvent(null) },
    rotateHeading: (delta: number) => setHeadingOffset((value) => normalizeHeading(value + delta)),
    alignHeading: () => setHeadingOffset(0),
  }
}
export type VirtualWalk = ReturnType<typeof useVirtualWalk>
