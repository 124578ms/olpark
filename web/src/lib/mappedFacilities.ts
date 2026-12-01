import { FACILITIES, type Facility } from './facilities'
import type { Lang } from './i18n'
import type { ParkData, ParkLandmark } from './parkData'
import { bearingOctant } from './geo'

export type MappedFacility = Facility & { osmRef: string; positionKind: 'building' | 'area' | 'osm'; checkDate?: string }
const ANCHORS: Record<string, string> = { 'info-peace': 'info-peace', 'info-meeting': 'meeting', 'soma-care': 'soma', 'swim-med': 'swim', 'kspo-med': 'kspo', 'handball-med': 'arena', 'olympichall-med': 'hall' }
const ALIASES: Record<string, Record<Lang, string>> = {
  kspo: { ko: 'KSPO DOME', en: 'KSPO DOME', ja: 'KSPO DOME', zh: 'KSPO DOME' },
  arena: { ko: '티켓링크 라이브 아레나', en: 'Ticketlink Live Arena', ja: 'チケットリンク ライブアリーナ', zh: 'Ticketlink Live Arena' },
  soma: { ko: '소마미술관', en: 'SOMA Museum', ja: 'ソマ美術館', zh: 'SOMA美术馆' },
  meeting: { ko: '만남의광장', en: 'Meeting Plaza', ja: '出会いの広場', zh: '相聚广场' },
  peace: { ko: '평화의광장', en: 'Peace Plaza', ja: '平和の広場', zh: '和平广场' },
  'peace-gate': { ko: '세계평화의문', en: 'World Peace Gate', ja: '世界平和の門', zh: '世界和平之门' },
}
export function landmarkName(landmark: ParkLandmark, lang: Lang): string {
  return ALIASES[landmark.id]?.[lang] || landmark.names[lang] || landmark.name
}

export function mappedFacilities(data: ParkData): MappedFacility[] {
  const facilities: MappedFacility[] = []
  for (const facility of FACILITIES) {
    const anchor = data.landmarks.find((mark) => mark.id === ANCHORS[facility.id])
    if (!anchor) continue
    facilities.push({ ...facility, lat: anchor.lat, lng: anchor.lng, osmRef: anchor.osmRef, positionKind: facility.id === 'info-meeting' ? 'area' : 'building' })
  }
  for (const toilet of data.toilets) {
    const landmark = data.landmarks.find((mark) => mark.id === toilet.nearLandmark)
    const text = Object.fromEntries((['ko', 'en', 'ja', 'zh'] as const).map((lang) => {
      const near = landmark ? landmarkName(landmark, lang) : ''
      const direction = landmark ? bearingOctant(landmark.lat, landmark.lng, toilet.lat, toilet.lng) : 0
      const directions = { ko: ['북쪽', '북동쪽', '동쪽', '남동쪽', '남쪽', '남서쪽', '서쪽', '북서쪽'], en: ['north', 'northeast', 'east', 'southeast', 'south', 'southwest', 'west', 'northwest'], ja: ['北', '北東', '東', '南東', '南', '南西', '西', '北西'], zh: ['北', '东北', '东', '东南', '南', '西南', '西', '西北'] }
      const labels = {
        ko: { name: `${near} 인근 화장실`, spot: 'OpenStreetMap에 등록된 화장실 위치', detail: toilet.wheelchair === 'yes' ? 'OSM에 휠체어 접근 가능으로 등록되어 있어요. 현장 운영 상태를 확인해 주세요.' : '시설의 운영 시간과 무장애 이용 여부는 현장 확인이 필요해요.', hours: '운영 시간 정보 없음' },
        en: { name: `Restroom near ${near}`, spot: 'Restroom location recorded in OpenStreetMap', detail: toilet.wheelchair === 'yes' ? 'OSM records wheelchair access. Check current conditions on site.' : 'Opening hours and accessibility need on-site confirmation.', hours: 'Hours not recorded' },
        ja: { name: `${near}付近のトイレ`, spot: 'OpenStreetMapに登録されたトイレ位置', detail: '営業時間とバリアフリーの利用状況は現地でご確認ください。', hours: '営業時間情報なし' },
        zh: { name: `${near}附近卫生间`, spot: 'OpenStreetMap登记的卫生间位置', detail: '开放时间与无障碍使用情况需现场确认。', hours: '无开放时间信息' },
      }
      const names = { ko: `${near} ${directions.ko[direction]} 화장실`, en: `Restroom ${directions.en[direction]} of ${near}`, ja: `${near}の${directions.ja[direction]}のトイレ`, zh: `${near}${directions.zh[direction]}侧卫生间` }
      return [lang, { ...labels[lang], name: toilet.name || names[lang] }]
    })) as Facility['text']
    facilities.push({ id: toilet.id, primary: 'restroom', categories: ['restroom'], x: 0, y: 0, lat: toilet.lat, lng: toilet.lng, nearGates: [], hasAccessibleRestroom: toilet.wheelchair === 'yes', text, osmRef: toilet.osmRef, positionKind: 'osm', checkDate: toilet.checkDate })
  }
  return facilities
}
