"""Build a bounded, attributed OSM vector map and pedestrian graph; no tile downloads.

Refresh the source with --fetch. Rebuilding without --fetch is deterministic.
The derived database is ODbL-1.0; application code keeps its existing licence.
"""
import argparse
import collections
import datetime
import hashlib
import json
import math
from pathlib import Path
import urllib.request
import urllib.parse

ROOT = Path(__file__).resolve().parents[1]
SOURCE = ROOT / 'data/osm/olpark-source.json'
OUTPUT = ROOT / 'web/public/data/park-map.json'
QUERY = '[out:json][timeout:45];(way(37.511,127.111,37.527,127.138);node["amenity"="toilets"](37.511,127.111,37.527,127.138);node["name"](37.511,127.111,37.527,127.138);rel(id:6185423,6185424,6968154,8679966,16563734););(._;>;);out body;'
SOURCE_URL = 'https://overpass.kumi.systems/api/interpreter?' + urllib.parse.urlencode({'data': QUERY})


def inside(point, ring):
    x, y = point
    result = False
    for (ax, ay), (bx, by) in zip(ring, ring[1:] + ring[:1]):
        if (ay > y) != (by > y) and x < (bx - ax) * (y - ay) / (by - ay) + ax:
            result = not result
    return result


def distance(a, b):
    lat = math.radians((a[1] + b[1]) / 2)
    return math.hypot((a[0] - b[0]) * math.cos(lat), a[1] - b[1]) * 111195


def build():
    source_bytes = SOURCE.read_bytes()
    source = json.loads(source_bytes)
    items = {(e['type'], e['id']): e for e in source['elements']}
    nodes = {e['id']: e for e in source['elements'] if e['type'] == 'node'}

    def coords(way):
        return [[nodes[n]['lon'], nodes[n]['lat']] for n in way.get('nodes', []) if n in nodes]

    boundary = coords(items[('way', 26254164)])
    assert len(boundary) > 20 and boundary[0] == boundary[-1], 'Incomplete park boundary'

    def geometry(item):
        if item['type'] == 'node':
            return {'type': 'Point', 'coordinates': [item['lon'], item['lat']]}
        if item['type'] == 'way':
            points = coords(item)
            if len(points) != len(item['nodes']) or len(points) < 2:
                return None
            closed = points[0] == points[-1]
            return {'type': 'Polygon' if closed else 'LineString', 'coordinates': [points] if closed else points}
        outers, inners = [], []
        for member in item.get('members', []):
            if member['type'] != 'way':
                continue
            way = items.get(('way', member['ref']))
            if not way:
                return None
            points = coords(way)
            if len(points) != len(way['nodes']) or points[0] != points[-1]:
                return None
            (inners if member['role'] == 'inner' else outers).append(points)
        if len(outers) == 1:
            return {'type': 'Polygon', 'coordinates': outers + inners}
        if outers and not inners:
            return {'type': 'MultiPolygon', 'coordinates': [[ring] for ring in outers]}
        return None

    def center(item):
        geo = geometry(item)
        if not geo:
            return None
        if geo['type'] == 'Point':
            return geo['coordinates']
        if geo['type'] == 'MultiPolygon':
            points = [point for polygon in geo['coordinates'] for point in polygon[0][:-1]]
        else:
            points = geo['coordinates'][0] if geo['type'] == 'Polygon' else geo['coordinates']
        points = points[:-1] if points[0] == points[-1] else points
        return [round(sum(p[k] for p in points) / len(points), 7) for k in [0, 1]]

    features = []
    refs_used = set()
    for item in source['elements']:
        tags = item.get('tags', {})
        if item['type'] == 'node':
            continue
        kind = None
        if item['id'] == 6185423 and item['type'] == 'relation':
            kind = 'park'
        elif tags.get('natural') == 'water' or tags.get('waterway'):
            kind = 'water'
        elif tags.get('building') and tags['building'] != 'no':
            kind = 'building'
        elif tags.get('landuse') in ['grass', 'forest'] or tags.get('natural') in ['wood', 'scrub']:
            kind = 'green'
        elif tags.get('leisure') in ['pitch', 'stadium', 'garden']:
            kind = 'pitch'
        elif tags.get('place') == 'square' or tags.get('amenity') == 'parking':
            kind = 'plaza'
        elif tags.get('highway'):
            kind = 'road'
        if not kind:
            continue
        geo = geometry(item)
        if not geo:
            continue
        centroid = center(item)
        if kind not in ['park', 'road', 'water'] and not inside(centroid, boundary):
            continue
        # Roads around the boundary provide orientation; none are used as shortcuts.
        if kind == 'road' and item['type'] == 'way' and item['nodes'][0] == item['nodes'][-1] and tags.get('area') != 'yes':
            geo = {'type': 'LineString', 'coordinates': coords(item)}
        feature = {'type': 'Feature', 'id': f"{item['type']}/{item['id']}", 'properties': {'kind': kind, 'name': tags.get('name', ''), 'highway': tags.get('highway', '')}, 'geometry': geo}
        features.append(feature)
        refs_used.add((item['type'], item['id']))

    graph_nodes, node_ids, indices, edges, ways = [], [], {}, [], []
    blocked = {'no', 'private'}
    walking = {'footway', 'path', 'pedestrian', 'steps', 'living_street', 'service', 'track'}
    def index(node_id):
        if node_id not in indices:
            indices[node_id] = len(graph_nodes)
            node = nodes[node_id]
            graph_nodes.append([node['lat'], node['lon']])
            node_ids.append(node_id)
        return indices[node_id]

    for item in source['elements']:
        tags = item.get('tags', {})
        highway = tags.get('highway')
        if item['type'] != 'way' or tags.get('area') == 'yes':
            continue
        if tags.get('indoor') in ['yes', 'corridor', 'room']:
            continue
        if highway not in walking and not (highway == 'cycleway' and tags.get('foot') in ['yes', 'designated', 'permissive']):
            continue
        if tags.get('foot') in blocked or (tags.get('access') in blocked and tags.get('foot') not in ['yes', 'designated', 'permissive']):
            continue
        way_index = len(ways)
        candidates = []
        for a, b in zip(item['nodes'], item['nodes'][1:]):
            if a not in nodes or b not in nodes:
                continue
            na, nb = nodes[a], nodes[b]
            pa, pb = [na['lon'], na['lat']], [nb['lon'], nb['lat']]
            midpoint = [(pa[0] + pb[0]) / 2, (pa[1] + pb[1]) / 2]
            if not inside(midpoint, boundary):
                continue
            if any(n.get('tags', {}).get('foot') in blocked or n.get('tags', {}).get('access') in blocked for n in [na, nb]):
                continue
            length = round(distance(pa, pb), 2)
            if length > 0.05:
                candidates.append([index(a), index(b), way_index, length])
        if candidates:
            ways.append({'id': item['id'], 'name': tags.get('name', ''), 'highway': highway, 'surface': tags.get('surface', ''), 'wheelchair': tags.get('wheelchair', ''), 'incline': tags.get('incline', '')})
            edges.extend(candidates)

    adjacency = collections.defaultdict(list)
    for a, b, _, _ in edges:
        adjacency[a].append(b)
        adjacency[b].append(a)
    components, visited = [], set()
    for node in range(len(graph_nodes)):
        if node in visited:
            continue
        component, stack = [], [node]
        visited.add(node)
        while stack:
            current = stack.pop()
            component.append(current)
            for neighbor in adjacency[current]:
                if neighbor not in visited:
                    visited.add(neighbor)
                    stack.append(neighbor)
        components.append(component)
    components.sort(key=len, reverse=True)

    landmarks = []
    landmark_refs = {
        'kspo': ('way', 75956855), 'arena': ('way', 75956853),
        'hall': ('way', 75956846), 'woori': ('way', 75956852),
        'swim': ('way', 75956856), 'velo': ('way', 75956859),
        'soma': ('relation', 6185424), 'peace': ('way', 473971980),
        'meeting': ('way', 923609911), 'info-peace': ('way', 75542641),
        'tennis': ('relation', 8679966), 'lake88': ('way', 222074696),
        'peace-gate': ('relation', 16563734),
    }
    for key, ref in landmark_refs.items():
        item = items.get(ref)
        if not item or not center(item):
            continue
        point = center(item)
        landmarks.append({'id': key, 'lat': point[1], 'lng': point[0], 'osmRef': f'{ref[0]}/{ref[1]}', 'name': item.get('tags', {}).get('name', key), 'names': {lang: item.get('tags', {}).get('name:' + lang, '') for lang in ['ko', 'en', 'ja', 'zh']}})

    toilets = []
    for item in source['elements']:
        tags = item.get('tags', {})
        if tags.get('amenity') != 'toilets' or tags.get('access') in blocked:
            continue
        point = center(item)
        if point and inside(point, boundary):
            near = min(landmarks, key=lambda mark: distance(point, [mark['lng'], mark['lat']]))
            toilets.append({'id': f"osm-{item['type']}-{item['id']}", 'lat': point[1], 'lng': point[0], 'osmRef': f"{item['type']}/{item['id']}", 'name': tags.get('name', ''), 'nearLandmark': near['id'], 'wheelchair': tags.get('wheelchair', ''), 'checkDate': tags.get('check_date', '')})

    actual_source = SOURCE_URL if 'Overpass' in source.get('generator', '') else 'https://api.openstreetmap.org/api/0.6/map.json?bbox=127.111,37.511,127.138,37.527'
    metadata = {'source': actual_source, 'sourceSha256': hashlib.sha256(source_bytes).hexdigest(), 'attribution': '© OpenStreetMap contributors', 'license': 'ODbL-1.0', 'licenseUrl': 'https://www.openstreetmap.org/copyright', 'boundaryRef': 'relation/6185423', 'importedAt': datetime.datetime.fromtimestamp(SOURCE.stat().st_mtime, datetime.timezone.utc).isoformat(), 'nodeCount': len(graph_nodes), 'edgeCount': len(edges), 'wayCount': len(ways), 'components': [len(c) for c in components], 'notes': ['OSM connectivity only; no artificial links across gaps.', 'Building/plaza anchors are not surveyed facility entrances.', 'No claim of step-free accessibility for untagged paths.']}
    order = {'park': 0, 'green': 1, 'water': 2, 'plaza': 3, 'pitch': 4, 'building': 5, 'road': 6}
    features.sort(key=lambda feature: order[feature['properties']['kind']])
    output = {'metadata': metadata, 'boundary': [[p[1], p[0]] for p in boundary], 'features': {'type': 'FeatureCollection', 'features': features}, 'nodes': graph_nodes, 'nodeIds': node_ids, 'edges': edges, 'ways': ways, 'landmarks': landmarks, 'toilets': toilets}
    OUTPUT.parent.mkdir(parents=True, exist_ok=True)
    OUTPUT.write_text(json.dumps(output, ensure_ascii=False, separators=(',', ':')) + '\n', encoding='utf-8')
    print(json.dumps({**metadata, 'features': len(features), 'toilets': len(toilets), 'landmarks': [{'id': l['id'], 'name': l['name'], 'lat': l['lat'], 'lng': l['lng']} for l in landmarks], 'bytes': OUTPUT.stat().st_size}, ensure_ascii=False, indent=2))


if __name__ == '__main__':
    parser = argparse.ArgumentParser()
    parser.add_argument('--fetch', action='store_true')
    args = parser.parse_args()
    if args.fetch:
        SOURCE.parent.mkdir(parents=True, exist_ok=True)
        request = urllib.request.Request(SOURCE_URL, headers={'User-Agent': 'OlparkContestPrototype/0.1 (bounded park map import)'})
        with urllib.request.urlopen(request, timeout=60) as response:
            downloaded = response.read()
        parsed = json.loads(downloaded)
        if parsed.get('remark') or not any(item.get('type') == 'way' and item.get('id') == 26254164 for item in parsed.get('elements', [])):
            raise ValueError('Incomplete OSM extract; existing cache and map were not replaced')
        SOURCE.write_bytes(downloaded)
    build()
