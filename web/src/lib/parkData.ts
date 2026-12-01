import { useEffect, useState } from 'react'
import type { FeatureCollection } from 'geojson'

export type GeoPoint = { lat: number; lng: number }
export type ParkLandmark = GeoPoint & { id: string; name: string; names: Record<string, string>; osmRef: string }
export type ParkData = {
  metadata: { source: string; importedAt: string; attribution: string; license: string; licenseUrl: string; nodeCount: number; edgeCount: number; wayCount: number; components: number[] }
  boundary: [number, number][]
  features: FeatureCollection
  nodes: [number, number][]
  nodeIds: number[]
  edges: [number, number, number, number][]
  ways: { id: number; name: string; highway: string; surface: string; wheelchair: string; incline: string }[]
  landmarks: ParkLandmark[]
  toilets: (GeoPoint & { id: string; osmRef: string; name: string; nearLandmark: string; wheelchair: string; checkDate: string })[]
}

let pending: Promise<ParkData> | null = null
export function loadParkData(): Promise<ParkData> {
  if (!pending) {
    pending = fetch(`${import.meta.env.BASE_URL}data/park-map.json`).then(async (response) => {
      if (!response.ok) throw new Error(`Park map HTTP ${response.status}`)
      const data = await response.json() as ParkData
      if (!data.nodes?.length || !data.edges?.length || !data.boundary?.length || data.metadata?.license !== 'ODbL-1.0') throw new Error('Invalid park map')
      return data
    }).catch((error: unknown) => { pending = null; throw error })
  }
  return pending
}

export function useParkData() {
  const [data, setData] = useState<ParkData | null>(null)
  const [error, setError] = useState(false)
  const [attempt, setAttempt] = useState(0)
  useEffect(() => {
    let active = true
    setError(false)
    loadParkData().then((result) => { if (active) setData(result) }, () => { if (active) setError(true) })
    return () => { active = false }
  }, [attempt])
  return { data, error, retry: () => setAttempt((value) => value + 1) }
}

export function insidePark(data: ParkData, point: GeoPoint): boolean {
  let inside = false
  for (let i = 0, j = data.boundary.length - 1; i < data.boundary.length; j = i++) {
    const [ay, ax] = data.boundary[i]
    const [by, bx] = data.boundary[j]
    if ((ay > point.lat) !== (by > point.lat) && point.lng < (bx - ax) * (point.lat - ay) / (by - ay) + ax) inside = !inside
  }
  return inside
}
