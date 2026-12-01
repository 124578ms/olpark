import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import { build } from 'esbuild'

const bundle = await build({ stdin: { contents: "export * from './src/lib/parkRouting'; export * from './src/lib/mappedFacilities'; export * from './src/lib/virtualWalk'; export * from './src/lib/deviceHeading'; export { insidePark } from './src/lib/parkData'; export { distanceMeters } from './src/lib/geo';", resolveDir: process.cwd(), loader: 'ts' }, bundle: true, write: false, format: 'esm', platform: 'node' })
const { createRoutePlanner, demoLocation, mappedFacilities, distanceMeters, pointAlongRoute, headingAlongRoute, detourLocation, outsideLocation, insidePark, readDeviceHeading, smoothHeading } = await import(`data:text/javascript;base64,${Buffer.from(bundle.outputFiles[0].text).toString('base64')}`)
const data = JSON.parse(await readFile(new URL('../public/data/park-map.json', import.meta.url), 'utf8'))
const facilities = mappedFacilities(data)
assert.equal(facilities.length, 14)
assert.equal(facilities.filter((facility) => facility.positionKind === 'osm').length, 7)
assert(data.metadata.components[0] / data.nodes.length > .95)
const results = []

function onSegment(point, a, b) {
  const cos = Math.cos(point.lat * Math.PI / 180)
  const dx = (b[1] - a[1]) * cos, dy = b[0] - a[0]
  const px = (point.lng - a[1]) * cos, py = point.lat - a[0]
  const t = (px * dx + py * dy) / (dx * dx + dy * dy)
  return t >= -1e-5 && t <= 1.00001 && Math.hypot(px - t * dx, py - t * dy) * 111195 < .2
}

for (const source of ['kspo', 'peace']) {
  const origin = demoLocation(data, source)
  assert(origin)
  for (const profile of ['walk', 'avoid-steps']) {
    const planner = createRoutePlanner(data, origin, profile)
    assert(planner)
    for (const facility of facilities) {
      const route = planner.routeTo(facility)
      assert(route, `${source} → ${facility.id} (${profile}) must be connected`)
      assert(Number.isFinite(route.distanceM) && route.distanceM >= 0)
      assert(route.originOffsetM <= 80 && route.targetOffsetM <= 120)
      if (profile === 'avoid-steps') assert.equal(route.steps, false)
      for (let i = 1; i < route.points.length; i++) {
        assert(data.edges.some(([a, b, way]) => onSegment(route.points[i - 1], data.nodes[a], data.nodes[b]) && onSegment(route.points[i], data.nodes[a], data.nodes[b]) && (profile !== 'avoid-steps' || (data.ways[way].highway !== 'steps' && data.ways[way].wheelchair !== 'no'))), `Route must stay on OSM edges: ${source}/${facility.id}/${i}`)
      }
      results.push({ source, profile, destination: facility.id, meters: Math.round(route.distanceM), points: route.points.length, endpointOffset: Math.round(route.targetOffsetM) })
    }
  }
}

assert.equal(createRoutePlanner(data, { lat: 37.5, lng: 127.1 }), null)
const fixture = { ...data, nodes: [[37.52, 127.12], [37.52, 127.121], [37.521, 127.121], [37.521, 127.12], [37.524, 127.12], [37.524, 127.121]], ways: [{ highway: 'steps', name: '', wheelchair: '', incline: '', surface: '', id: 1 }, { highway: 'footway', name: '', wheelchair: '', incline: '', surface: '', id: 2 }], edges: [[0, 1, 0, 88], [0, 3, 1, 111], [3, 2, 1, 88], [2, 1, 1, 111], [4, 5, 1, 88]] }
const origin = { lat: fixture.nodes[0][0], lng: fixture.nodes[0][1] }
const end = { lat: fixture.nodes[1][0], lng: fixture.nodes[1][1] }
const walk = createRoutePlanner(fixture, origin).routeTo(end)
const avoid = createRoutePlanner(fixture, origin, 'avoid-steps').routeTo(end)
assert(walk.steps)
assert.equal(createRoutePlanner(fixture, origin).routeTo({ lat: 37.521, lng: 127.12 }).steps, false, 'Merely touching a stair junction must not count as walking on stairs')
assert(!avoid.steps && avoid.distanceM > walk.distanceM * 2)
assert.equal(createRoutePlanner(fixture, origin).routeTo({ lat: 37.524, lng: 127.12 }), null)
const same = createRoutePlanner(fixture, { lat: 37.521, lng: 127.1202 }).routeTo({ lat: 37.521, lng: 127.1207 })
assert(Math.abs(same.distanceM - distanceMeters(37.521, 127.1202, 37.521, 127.1207)) < .1)
const virtualStart = demoLocation(data, 'kspo')
const virtualTarget = facilities.find((facility) => facility.id === 'info-peace')
const virtualRoute = createRoutePlanner(data, virtualStart).routeTo(virtualTarget)
assert.deepEqual(pointAlongRoute([], 0), null)
assert.deepEqual(pointAlongRoute(virtualRoute.points, -10), virtualRoute.points[0])
assert.deepEqual(pointAlongRoute(virtualRoute.points, virtualRoute.distanceM + 100), virtualRoute.points.at(-1))
for (const percent of [0, 10, 25, 50, 75, 99, 100]) {
  const point = pointAlongRoute(virtualRoute.points, virtualRoute.distanceM * percent / 100)
  assert(data.edges.some(([a, b]) => onSegment(point, data.nodes[a], data.nodes[b])), 'Playback must stay on actual OSM segments')
  assert(createRoutePlanner(data, point)?.routeTo(virtualTarget), 'Playback position must remain routable')
}
const changed = detourLocation(data, virtualStart, virtualRoute, virtualTarget, 'walk')
assert(changed && distanceMeters(changed.lat, changed.lng, virtualStart.lat, virtualStart.lng) >= 40)
assert(createRoutePlanner(data, changed)?.routeTo(virtualTarget))
assert.equal(insidePark(data, outsideLocation(data)), false)
assert.equal(readDeviceHeading({ alpha: 90, absolute: false }), null)
assert.deepEqual(readDeviceHeading({ alpha: 270, absolute: true }), { degrees: 90, reference: 'true' })
assert.deepEqual(readDeviceHeading({ alpha: null, webkitCompassHeading: 0, webkitCompassAccuracy: 5 }), { degrees: 0, reference: 'magnetic' })
assert.deepEqual(readDeviceHeading({ alpha: null, webkitCompassHeading: 90, webkitCompassAccuracy: 5 }, 90), { degrees: 180, reference: 'magnetic' })
assert.equal(readDeviceHeading({ alpha: null, webkitCompassHeading: -1 }), null)
assert.equal(readDeviceHeading({ alpha: null, webkitCompassHeading: 30, webkitCompassAccuracy: -1 }), null)
assert.equal(smoothHeading(359, 1, .5), 0)
assert.equal(Math.round(headingAlongRoute([{ lat: 37, lng: 127 }, { lat: 37.001, lng: 127 }], 20)), 0)
assert.equal(Math.round(headingAlongRoute([{ lat: 37, lng: 127 }, { lat: 37, lng: 127.001 }], 20)), 90)
console.log(JSON.stringify({ pathsChecked: results.length, facilities: facilities.length, graphComponents: data.metadata.components, distanceRangeM: [Math.min(...results.map((r) => r.meters)), Math.max(...results.map((r) => r.meters))], maxEndpointOffsetM: Math.max(...results.map((r) => r.endpointOffset)), syntheticChecks: ['avoid stairs', 'disconnected graph', 'same edge', 'outside coverage'] }, null, 2))
