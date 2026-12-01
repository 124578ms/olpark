/** GPS 위경도(WGS84)를 ParkMap(1100×780) 약도 좌표로 변환하고 7개 출입문까지 거리를 계산한다. */

const LAT0 = 37.519
const LNG0 = 127.122

export const PARK_CENTER: [number, number] = [37.5192, 127.1225]

/** 약도 내 출입문 위치에 대응하는 실제 WGS84 근사 좌표 */
export const GATE_COORDS: Record<string, [number, number]> = {
  북2: [37.5240952, 127.1280411],
  동2: [37.5156, 127.12975],
  남2: [37.51449, 127.12197],
  남3: [37.515, 127.11902],
  남4: [37.5163896, 127.1159883],
  서1: [37.52017, 127.11602],
  서2: [37.52211, 127.11776],
}

export type UserLocation = {
  lat: number
  lng: number
  accuracy: number
  heading?: number | null
  speed?: number | null
}

export type MapProjection = {
  inside: boolean
  x: number
  y: number
  edgeX: number
  edgeY: number
  angleDeg: number
  centerDistM: number
}

export function projectToMap(lat: number, lng: number): { x: number; y: number } {
  const dlat = lat - LAT0
  const dlng = lng - LNG0
  return {
    x: 446.533 - 49273.871 * dlat + 54929.221 * dlng,
    y: 487.817 - 39528.33 * dlat - 24820.041 * dlng,
  }
}

export function unprojectFromMap(x: number, y: number): { lat: number; lng: number } {
  const dx = x - 446.533
  const dy = y - 487.817
  const det = -49273.871 * -24820.041 - 54929.221 * -39528.33
  const dlat = (-24820.041 * dx - 54929.221 * dy) / det
  const dlng = (39528.33 * dx - 49273.871 * dy) / det
  return { lat: LAT0 + dlat, lng: LNG0 + dlng }
}

export type Octant = 0 | 1 | 2 | 3 | 4 | 5 | 6 | 7

export function normalizeHeading(degrees: number): number { return ((degrees % 360) + 360) % 360 }
export function bearingDegrees(from: { lat: number; lng: number }, to: { lat: number; lng: number }): number {
  const radians = Math.PI / 180
  const a = from.lat * radians, b = to.lat * radians, delta = (to.lng - from.lng) * radians
  return normalizeHeading(Math.atan2(Math.sin(delta) * Math.cos(b), Math.cos(a) * Math.sin(b) - Math.sin(a) * Math.cos(b) * Math.cos(delta)) / radians)
}

export function bearingOctant(lat1: number, lng1: number, lat2: number, lng2: number): Octant {
  const dLng = (lng2 - lng1) * Math.cos(((lat1 + lat2) / 2) * (Math.PI / 180))
  const dLat = lat2 - lat1
  const deg = ((Math.atan2(dLng, dLat) * 180) / Math.PI + 360) % 360
  return (Math.round(deg / 45) % 8) as Octant
}

export function distanceMeters(lat1: number, lng1: number, lat2: number, lng2: number): number {
  const R = 6371000
  const toRad = (deg: number) => (deg * Math.PI) / 180
  const dLat = toRad(lat2 - lat1)
  const dLng = toRad(lng2 - lng1)
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLng / 2) ** 2
  return 2 * R * Math.asin(Math.sqrt(a))
}

export function formatDistance(meters: number): string {
  if (meters < 1000) return `${Math.max(10, Math.round(meters / 10) * 10)}m`
  return `${(meters / 1000).toFixed(1)}km`
}

export function projectUserLocation(lat: number, lng: number): MapProjection {
  const { x, y } = projectToMap(lat, lng)
  const centerDistM = distanceMeters(lat, lng, PARK_CENTER[0], PARK_CENTER[1])
  const inside = x >= 20 && x <= 1080 && y >= 20 && y <= 760
  if (inside) {
    return { inside: true, x, y, edgeX: x, edgeY: y, angleDeg: 0, centerDistM }
  }
  const cx = 550
  const cy = 390
  const dx = x - cx
  const dy = y - cy
  const angleDeg = (Math.atan2(dy, dx) * 180) / Math.PI
  const maxX = 504 // [46..1054]
  const maxY = 344 // [46..734]
  const tx = dx !== 0 ? maxX / Math.abs(dx) : Infinity
  const ty = dy !== 0 ? maxY / Math.abs(dy) : Infinity
  const t = Math.min(1, tx, ty)
  return {
    inside: false,
    x,
    y,
    edgeX: cx + dx * t,
    edgeY: cy + dy * t,
    angleDeg,
    centerDistM,
  }
}

export function gateDistances(lat: number, lng: number): Record<string, number> {
  return Object.fromEntries(
    Object.entries(GATE_COORDS).map(([gate, [glat, glng]]) => [gate, distanceMeters(lat, lng, glat, glng)]),
  )
}

export function nearestGate(dists: Record<string, number>): { gate: string; meters: number } {
  const entries = Object.entries(dists)
  entries.sort((a, b) => a[1] - b[1])
  return { gate: entries[0][0], meters: entries[0][1] }
}
