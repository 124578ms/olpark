import { bearingOctant, distanceMeters } from './geo'
import type { GeoPoint, ParkData } from './parkData'

export type RouteProfile = 'walk' | 'avoid-steps'
export type ParkRoute = {
  points: GeoPoint[]
  distanceM: number
  walkMin: number
  waypoints: string[]
  bearing: ReturnType<typeof bearingOctant>
  steps: boolean
  originOffsetM: number
  targetOffsetM: number
  nextTurn: { kind: 'left' | 'right' | 'straight' | 'arrive'; distanceM: number }
}
type Snap = { edge: number; t: number; point: GeoPoint; offset: number }
type Neighbor = { node: number; cost: number; length: number; way: number }
type Graph = { adjacency: Neighbor[][]; allowed: number[] }
const graphCache = new WeakMap<ParkData, Map<RouteProfile, Graph>>()

function graphFor(data: ParkData, profile: RouteProfile): Graph {
  let cache = graphCache.get(data)
  if (!cache) { cache = new Map(); graphCache.set(data, cache) }
  const existing = cache.get(profile)
  if (existing) return existing
  const adjacency: Neighbor[][] = data.nodes.map(() => [])
  const allowed: number[] = []
  data.edges.forEach(([a, b, wayIndex, length], edge) => {
    const way = data.ways[wayIndex]
    if (profile === 'avoid-steps' && (way.highway === 'steps' || way.wheelchair === 'no')) return
    const cost = length * (way.highway === 'steps' ? 1.2 : 1)
    adjacency[a].push({ node: b, cost, length, way: wayIndex })
    adjacency[b].push({ node: a, cost, length, way: wayIndex })
    allowed.push(edge)
  })
  const graph = { adjacency, allowed }
  cache.set(profile, graph)
  return graph
}

function snapToNetwork(data: ParkData, point: GeoPoint, allowed: number[]): Snap | null {
  const cos = Math.cos(point.lat * Math.PI / 180)
  let best: Snap | null = null
  for (const edge of allowed) {
    const [ai, bi] = data.edges[edge]
    const [alat, alng] = data.nodes[ai]
    const [blat, blng] = data.nodes[bi]
    const ax = (alng - point.lng) * cos, ay = alat - point.lat
    const dx = (blng - alng) * cos, dy = blat - alat
    const t = Math.max(0, Math.min(1, -(ax * dx + ay * dy) / (dx * dx + dy * dy)))
    const projected = { lat: alat + (blat - alat) * t, lng: alng + (blng - alng) * t }
    const offset = distanceMeters(point.lat, point.lng, projected.lat, projected.lng)
    if (!best || offset < best.offset) best = { edge, t, point: projected, offset }
  }
  return best
}

class MinHeap {
  private items: [number, number][] = []
  push(node: number, cost: number) {
    const items = this.items
    items.push([node, cost])
    let i = items.length - 1
    while (i > 0) {
      const parent = (i - 1) >> 1
      if (items[parent][1] <= cost) break
      items[i] = items[parent]; i = parent
    }
    items[i] = [node, cost]
  }
  pop(): [number, number] | undefined {
    const first = this.items[0], last = this.items.pop()
    if (!this.items.length || !last) return first
    let i = 0
    while (i * 2 + 1 < this.items.length) {
      let child = i * 2 + 1
      if (child + 1 < this.items.length && this.items[child + 1][1] < this.items[child][1]) child++
      if (this.items[child][1] >= last[1]) break
      this.items[i] = this.items[child]; i = child
    }
    this.items[i] = last
    return first
  }
}

function nextTurn(points: GeoPoint[], total: number): ParkRoute['nextTurn'] {
  if (total < 25) return { kind: 'arrive', distanceM: total }
  let traveled = 0
  let anchor = points[0]
  for (let i = 1; i < points.length - 1; i++) {
    traveled += distanceMeters(points[i - 1].lat, points[i - 1].lng, points[i].lat, points[i].lng)
    if (distanceMeters(anchor.lat, anchor.lng, points[i].lat, points[i].lng) < 18) continue
    let next = i + 1
    while (next < points.length - 1 && distanceMeters(points[i].lat, points[i].lng, points[next].lat, points[next].lng) < 18) next++
    const angle = (a: GeoPoint, b: GeoPoint) => Math.atan2((b.lng - a.lng) * Math.cos(a.lat * Math.PI / 180), b.lat - a.lat) * 180 / Math.PI
    const turn = ((angle(points[i], points[next]) - angle(anchor, points[i]) + 540) % 360) - 180
    if (Math.abs(turn) >= 50 && Math.abs(turn) < 155 && traveled >= 12) return { kind: turn > 0 ? 'right' : 'left', distanceM: traveled }
    anchor = points[i]
  }
  return { kind: 'straight', distanceM: total }
}

/** One shortest-path search per GPS update, reused for every destination. */
export function createRoutePlanner(data: ParkData, origin: GeoPoint, profile: RouteProfile = 'walk') {
  const graph = graphFor(data, profile)
  const start = snapToNetwork(data, origin, graph.allowed)
  if (!start || start.offset > 80) return null
  const dist = new Float64Array(data.nodes.length).fill(Infinity)
  const previous = new Int32Array(data.nodes.length).fill(-1)
  const previousWay = new Int32Array(data.nodes.length).fill(-1)
  const heap = new MinHeap()
  const [startA, startB, startWay, startLength] = data.edges[start.edge]
  const factor = data.ways[startWay].highway === 'steps' ? 1.2 : 1
  for (const [node, cost] of [[startA, start.t * startLength * factor], [startB, (1 - start.t) * startLength * factor]]) {
    dist[node] = cost; heap.push(node, cost)
  }
  let entry: [number, number] | undefined
  while ((entry = heap.pop())) {
    const [node, cost] = entry
    if (cost > dist[node]) continue
    for (const neighbor of graph.adjacency[node]) {
      const nextCost = cost + neighbor.cost
      if (nextCost >= dist[neighbor.node]) continue
      dist[neighbor.node] = nextCost
      previous[neighbor.node] = node
      previousWay[neighbor.node] = neighbor.way
      heap.push(neighbor.node, nextCost)
    }
  }
  return {
    originOffsetM: start.offset,
    routeTo(target: GeoPoint): ParkRoute | null {
      const end = snapToNetwork(data, target, graph.allowed)
      if (!end || end.offset > 120) return null
      const [a, b, endWay, length] = data.edges[end.edge]
      const multiplier = data.ways[endWay].highway === 'steps' ? 1.2 : 1
      const fromA = dist[a] + end.t * length * multiplier
      const fromB = dist[b] + (1 - end.t) * length * multiplier
      const sameEdgeCost = start.edge === end.edge ? Math.abs(start.t - end.t) * length * multiplier : Infinity
      if (!Number.isFinite(Math.min(fromA, fromB, sameEdgeCost))) return null
      const points: GeoPoint[] = [start.point]
      const usedWays = new Set<number>()
      if (sameEdgeCost > Math.min(fromA, fromB)) {
        const chain: number[] = []
        let node = fromA <= fromB ? a : b
        while (node !== -1) {
          chain.push(node)
          if (previousWay[node] !== -1) usedWays.add(previousWay[node])
          node = previous[node]
        }
        for (const index of chain.reverse()) points.push({ lat: data.nodes[index][0], lng: data.nodes[index][1] })
        const firstNode = points[1]
        const lastNode = points[points.length - 1]
        if (distanceMeters(start.point.lat, start.point.lng, firstNode.lat, firstNode.lng) > 0.1) usedWays.add(startWay)
        if (distanceMeters(end.point.lat, end.point.lng, lastNode.lat, lastNode.lng) > 0.1) usedWays.add(endWay)
      } else if (distanceMeters(start.point.lat, start.point.lng, end.point.lat, end.point.lng) > 0.1) {
        usedWays.add(startWay)
      }
      points.push(end.point)
      const clean = points.filter((point, index) => index === 0 || distanceMeters(points[index - 1].lat, points[index - 1].lng, point.lat, point.lng) > 0.1)
      let distanceM = 0
      for (let i = 1; i < clean.length; i++) distanceM += distanceMeters(clean[i - 1].lat, clean[i - 1].lng, clean[i].lat, clean[i].lng)
      return { points: clean, distanceM, walkMin: Math.max(1, Math.round(distanceM / 67)), waypoints: [...usedWays].map((index) => data.ways[index].name).filter(Boolean).filter((name, index, names) => names.indexOf(name) === index).slice(0, 3), bearing: bearingOctant(origin.lat, origin.lng, target.lat, target.lng), steps: [...usedWays].some((index) => data.ways[index].highway === 'steps'), originOffsetM: start.offset, targetOffsetM: end.offset, nextTurn: nextTurn(clean, distanceM) }
    },
  }
}

export function demoLocation(data: ParkData, id: string) {
  const landmark = data.landmarks.find((item) => item.id === id)
  if (!landmark) return null
  const snapped = snapToNetwork(data, landmark, graphFor(data, 'walk').allowed)
  return snapped ? { ...snapped.point, accuracy: 10 } : null
}
