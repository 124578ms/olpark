import { bearingDegrees, distanceMeters, type UserLocation } from './geo'
import { insidePark, type GeoPoint, type ParkData } from './parkData'
import { createRoutePlanner, type ParkRoute, type RouteProfile } from './parkRouting'

export function pointAlongRoute(points: GeoPoint[], meters: number): GeoPoint | null {
  if (!points.length) return null
  let remaining = Math.max(0, Number.isFinite(meters) ? meters : 0)
  for (let i = 1; i < points.length; i++) {
    const a = points[i - 1], b = points[i]
    const length = distanceMeters(a.lat, a.lng, b.lat, b.lng)
    if (length < 0.001) continue
    if (remaining <= length) {
      const fraction = remaining / length
      return { lat: a.lat + (b.lat - a.lat) * fraction, lng: a.lng + (b.lng - a.lng) * fraction }
    }
    remaining -= length
  }
  return { ...points[points.length - 1] }
}

export function headingAlongRoute(points: GeoPoint[], meters: number): number | null {
  const current = pointAlongRoute(points, meters)
  const next = pointAlongRoute(points, meters + 5)
  const previous = pointAlongRoute(points, Math.max(0, meters - 5))
  if (!current || !next || !previous) return null
  if (distanceMeters(current.lat, current.lng, next.lat, next.lng) > .1) return bearingDegrees(current, next)
  if (distanceMeters(previous.lat, previous.lng, current.lat, current.lng) > .1) return bearingDegrees(previous, current)
  return null
}

function distanceToRoute(point: GeoPoint, points: GeoPoint[]) {
  const cos = Math.cos(point.lat * Math.PI / 180)
  let nearest = Infinity
  for (let i = 1; i < points.length; i++) {
    const a = points[i - 1], b = points[i]
    const ax = (a.lng - point.lng) * cos, ay = a.lat - point.lat
    const dx = (b.lng - a.lng) * cos, dy = b.lat - a.lat
    const denominator = dx * dx + dy * dy
    const fraction = denominator > 0 ? Math.max(0, Math.min(1, -(ax * dx + ay * dy) / denominator)) : 0
    nearest = Math.min(nearest, Math.hypot(ax + dx * fraction, ay + dy * fraction) * 111195)
  }
  return nearest
}

/** Move to a different real, connected path, rather than inventing a point in a lake. */
export function detourLocation(data: ParkData, current: GeoPoint, route: ParkRoute, target: GeoPoint, profile: RouteProfile): UserLocation | null {
  const candidates = data.nodes.map(([lat, lng]) => ({ lat, lng, distance: distanceMeters(current.lat, current.lng, lat, lng) }))
    .filter((point) => point.distance >= 40 && point.distance <= 220 && insidePark(data, point) && distanceToRoute(point, route.points) >= 25)
    .sort((a, b) => a.distance - b.distance)
  for (const candidate of candidates.slice(0, 16)) {
    if (createRoutePlanner(data, candidate, profile)?.routeTo(target)) return { lat: candidate.lat, lng: candidate.lng, accuracy: 10 }
  }
  return null
}

export function outsideLocation(data: ParkData): UserLocation {
  return { lat: Math.min(...data.boundary.map((point) => point[0])) - .006, lng: Math.min(...data.boundary.map((point) => point[1])) - .006, accuracy: 10 }
}
