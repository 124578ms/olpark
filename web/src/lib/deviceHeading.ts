import { useEffect, useRef, useState } from 'react'
import { normalizeHeading } from './geo'

type OrientationSample = { alpha: number | null; absolute?: boolean; webkitCompassHeading?: number; webkitCompassAccuracy?: number }
export type Facing = { degrees: number; source: 'device' | 'travel' | 'virtual'; reference?: 'magnetic' | 'true' }
export type CompassStatus = 'off' | 'waiting' | 'active' | 'denied' | 'unavailable'
export function readDeviceHeading(event: OrientationSample, screenAngle = 0): Omit<Facing, 'source'> | null {
  if (typeof event.webkitCompassHeading === 'number' && Number.isFinite(event.webkitCompassHeading) && event.webkitCompassHeading >= 0 && (event.webkitCompassAccuracy === undefined || event.webkitCompassAccuracy >= 0)) return { degrees: normalizeHeading(event.webkitCompassHeading + screenAngle), reference: 'magnetic' }
  if (event.absolute && typeof event.alpha === 'number' && Number.isFinite(event.alpha)) return { degrees: normalizeHeading(360 - event.alpha + screenAngle), reference: 'true' }
  return null
}
export function smoothHeading(previous: number, next: number, factor = .3): number {
  const delta = ((next - previous + 540) % 360) - 180
  return normalizeHeading(previous + delta * factor)
}

export function useDeviceHeading(available: boolean) {
  const [enabled, setEnabled] = useState(false)
  const [attempt, setAttempt] = useState(0)
  const [heading, setHeading] = useState<Facing | null>(null)
  const [status, setStatus] = useState<CompassStatus>('off')
  const last = useRef<{ degrees: number; time: number } | null>(null)
  useEffect(() => {
    if (!available || !enabled) {
      setHeading(null)
      if (!available) { setEnabled(false); setStatus('off') }
      return
    }
    last.current = null
    let received = false
    const timeout = window.setTimeout(() => { if (!received) setStatus('unavailable') }, 4000)
    const onOrientation = (raw: DeviceOrientationEvent) => {
      const angle = window.screen.orientation?.angle ?? (typeof window.orientation === 'number' ? window.orientation : 0)
      const value = readDeviceHeading(raw, angle)
      if (!value) return
      received = true
      const now = performance.now()
      if (last.current && now - last.current.time < 100) return
      const degrees = last.current ? smoothHeading(last.current.degrees, value.degrees) : value.degrees
      last.current = { degrees, time: now }
      setHeading({ ...value, degrees, source: 'device' })
      setStatus('active')
    }
    window.addEventListener('deviceorientationabsolute', onOrientation)
    window.addEventListener('deviceorientation', onOrientation)
    return () => { window.clearTimeout(timeout); window.removeEventListener('deviceorientationabsolute', onOrientation); window.removeEventListener('deviceorientation', onOrientation) }
  }, [available, enabled, attempt])

  const toggle = async () => {
    if (enabled && (status === 'active' || status === 'waiting')) { setEnabled(false); setStatus('off'); setHeading(null); return }
    if (!available || !window.isSecureContext || typeof DeviceOrientationEvent === 'undefined') { setStatus('unavailable'); return }
    try {
      const constructor = DeviceOrientationEvent as unknown as { requestPermission?: (absolute?: boolean) => Promise<string> }
      if (constructor.requestPermission && await constructor.requestPermission(true) !== 'granted') { setStatus('denied'); return }
      setHeading(null); setStatus('waiting'); setEnabled(true); setAttempt((value) => value + 1)
    } catch { setStatus('denied') }
  }
  return { heading, status, toggle }
}
export type DeviceHeading = ReturnType<typeof useDeviceHeading>
