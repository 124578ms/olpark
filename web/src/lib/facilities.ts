import { bearingOctant, distanceMeters, unprojectFromMap, type Octant, type UserLocation } from './geo'
import type { Lang } from './i18n'

export type FacilityCategory = 'restroom' | 'nursing' | 'wheelchair' | 'emergency'
export type FacilityFilter = 'all' | FacilityCategory

export type Facility = {
  id: string
  primary: FacilityCategory
  categories: FacilityCategory[]
  x: number
  y: number
  lat: number
  lng: number
  nearGates: string[]
  phone?: string
  hasAccessibleRestroom?: boolean
  hasNursing?: boolean
  hasWheelchairRental?: boolean
  hasAedOrMedical?: boolean
  text: Record<Lang, { name: string; spot: string; detail: string; hours: string }>
}

export const FACILITY_CAT_META: Record<FacilityCategory, { color: string; bgSoft: string; short: string }> = {
  restroom: { color: '#0f766e', bgSoft: '#e6f4f1', short: 'WC' },
  nursing: { color: '#be185d', bgSoft: '#fce7f3', short: '수유' },
  wheelchair: { color: '#2563eb', bgSoft: '#e8f0fe', short: '♿' },
  emergency: { color: '#c2410c', bgSoft: '#ffedd5', short: '+' },
}

type RawFacility = Omit<Facility, 'lat' | 'lng'>

function buildFacility(raw: RawFacility): Facility {
  const { lat, lng } = unprojectFromMap(raw.x, raw.y)
  return { ...raw, lat, lng }
}

const RAW_FACILITIES: RawFacility[] = [
  {
    id: 'info-peace',
    primary: 'nursing',
    categories: ['nursing', 'wheelchair', 'emergency'],
    x: 174,
    y: 596,
    nearGates: ['서1', '남4'],
    phone: '02-2180-3564',
    hasNursing: true,
    hasWheelchairRental: true,
    hasAedOrMedical: true,
    text: {
      ko: {
        name: '평화의광장 안내센터 (안내센터1)',
        spot: '세계평화의문 지나 평화의광장 왼편',
        detail: '수유실·전자레인지(1대), 휠체어 무상 대여(3대·신분증 지참 최대 3시간), 물품보관함, AED·응급 지원',
        hours: '09:00~19:00 (휴게 12:00~13:00)',
      },
      en: {
        name: 'Peace Plaza Info Center (Center 1)',
        spot: 'Left of Peace Plaza past World Peace Gate',
        detail: 'Nursing room & microwave, free wheelchair rental (3 units, ID required, up to 3h), lockers, AED & first-aid support',
        hours: '09:00–19:00 (Break 12:00–13:00)',
      },
      ja: {
        name: '平和の広場 案内センター (第1案内所)',
        spot: '世界平和の門を通過後、平和の広場左側',
        detail: '授乳室・電子レンジ(1台)、車いす無料貸出(3台・身分証要・最大3時間)、ロッカー、AED・救急対応',
        hours: '09:00〜19:00 (休憩 12:00〜13:00)',
      },
      zh: {
        name: '和平广场问询处 (第1问询中心)',
        spot: '过世界和平之门后，和平广场左侧',
        detail: '母婴哺乳室与微波炉(1台)、免费轮椅租借(3辆·需身份证·最长3小时)、储物柜、AED及急救支持',
        hours: '09:00–19:00 (午休 12:00–13:00)',
      },
    },
  },
  {
    id: 'info-meeting',
    primary: 'wheelchair',
    categories: ['wheelchair', 'emergency'],
    x: 924,
    y: 386,
    nearGates: ['동2'],
    phone: '02-2180-3566',
    hasWheelchairRental: true,
    hasAedOrMedical: true,
    text: {
      ko: {
        name: '만남의광장 안내센터 (안내센터2)',
        spot: '올림픽공원역 3·4번 출구 만남의광장 인근',
        detail: '휠체어 무상 대여(3대·신분증 지참 최대 3시간), AED·응급 지원, 보조배터리 유료 대여 및 분실물 안내',
        hours: '09:00~19:00 (휴게 12:00~13:00)',
      },
      en: {
        name: 'Meeting Plaza Info Center (Center 2)',
        spot: 'Near Olympic Park Stn. Exits 3 & 4, Meeting Plaza',
        detail: 'Free wheelchair rental (3 units, ID required, up to 3h), AED & first-aid support, lost & found',
        hours: '09:00–19:00 (Break 12:00–13:00)',
      },
      ja: {
        name: '出会いの広場 案内センター (第2案内所)',
        spot: 'オリンピック公園駅3・4番出口 出会いの広場付近',
        detail: '車いす無料貸出(3台・身分証要・最大3時間)、AED・救急対応、遺失物案内',
        hours: '09:00〜19:00 (休憩 12:00〜13:00)',
      },
      zh: {
        name: '相聚广场问询处 (第2问询中心)',
        spot: '奥林匹克公园站3·4号出口相聚广场附近',
        detail: '免费轮椅租借(3辆·需身份证·最长3小时)、AED及急救支持、失物招领',
        hours: '09:00–19:00 (午休 12:00–13:00)',
      },
    },
  },
  {
    id: 'soma-care',
    primary: 'nursing',
    categories: ['nursing', 'wheelchair', 'restroom'],
    x: 420,
    y: 622,
    nearGates: ['남4', '남3'],
    phone: '02-425-1077',
    hasNursing: true,
    hasAccessibleRestroom: true,
    text: {
      ko: {
        name: '소마미술관 (수유실·장애인 화장실)',
        spot: '남4문·남3문 사이 소마미술관 내부',
        detail: '유아휴게실(수유실·기저귀 교환대), 남녀 장애인 화장실, 엘리베이터·경사로 무장애 동선',
        hours: '10:00~18:00 (월요일 휴관)',
      },
      en: {
        name: 'SOMA Museum (Nursing & Accessible WC)',
        spot: 'Inside SOMA Museum between South Gates 3 & 4',
        detail: 'Nursing room & diaper changing table, accessible restrooms, elevator & barrier-free ramp',
        hours: '10:00–18:00 (Closed Mon)',
      },
      ja: {
        name: 'ソマ美術館 (授乳室・多目的トイレ)',
        spot: '南4門・南3門の間、ソマ美術館館内',
        detail: '授乳室・おむつ交換台、バリアフリートイレ、エレベーター・スロープ完備',
        hours: '10:00〜18:00 (月曜休館)',
      },
      zh: {
        name: 'SOMA美术馆 (母婴室·无障碍卫生间)',
        spot: '南4门与南3门之间，SOMA美术馆馆内',
        detail: '母婴休息室(哺乳室·尿布台)、男女无障碍卫生间、电梯及无障碍坡道',
        hours: '10:00–18:00 (周一闭馆)',
      },
    },
  },
  {
    id: 'swim-med',
    primary: 'emergency',
    categories: ['emergency', 'wheelchair'],
    x: 674,
    y: 214,
    nearGates: ['북2'],
    phone: '02-2180-3711',
    hasAedOrMedical: true,
    hasAccessibleRestroom: true,
    text: {
      ko: {
        name: '올림픽수영경기장 의무실 · AED',
        spot: '북2문 방면 올림픽수영경기장 1층 내부',
        detail: '건물 내 의무실 및 AED(자동심장충격기) 비치, 장애인 주차구역·경사로·장애인 화장실',
        hours: '06:00~22:00 (운영시간 내)',
      },
      en: {
        name: 'Olympic Swimming Pool Medical Room & AED',
        spot: '1F inside Olympic Swimming Pool (near North Gate 2)',
        detail: 'In-building first-aid room & AED, accessible parking, ramp, and accessible restrooms',
        hours: '06:00–22:00 (Facility hours)',
      },
      ja: {
        name: 'オリンピック水泳場 医務室・AED',
        spot: '北2門方面 オリンピック水泳場1階内部',
        detail: '館内医務室・AED設置、障がい者用駐車場・スロープ・バリアフリートイレ',
        hours: '06:00〜22:00 (施設営業時間内)',
      },
      zh: {
        name: '奥林匹克游泳馆 医务室·AED',
        spot: '北2门方向奥林匹克游泳馆1层内',
        detail: '馆内设医务室及AED(自动体外除颤器)、无障碍停车区、坡道与无障碍卫生间',
        hours: '06:00–22:00 (场馆开放时间内)',
      },
    },
  },
  {
    id: 'kspo-med',
    primary: 'emergency',
    categories: ['emergency', 'wheelchair'],
    x: 834,
    y: 294,
    nearGates: ['동2', '북2'],
    phone: '02-410-1114',
    hasAedOrMedical: true,
    hasAccessibleRestroom: true,
    text: {
      ko: {
        name: 'KSPO DOME 안내 · AED · 무장애',
        spot: 'KSPO DOME(체조경기장) 정면 출입 동선',
        detail: '실내 AED 비치, 공연 시 의무실·현장 요원 지원, 장애인 전용 좌석·화장실·경사로',
        hours: '공연·행사 운영시간 내 (대표문의 09:00~18:00)',
      },
      en: {
        name: 'KSPO DOME First-Aid, AED & Access',
        spot: 'Main entrance plaza of KSPO DOME',
        detail: 'Indoor AED, event-day medical room & staff aid, wheelchair seating, accessible WC & ramps',
        hours: 'During events (Park desk 09:00–18:00)',
      },
      ja: {
        name: 'KSPO DOME 救護・AED・バリアフリー',
        spot: 'KSPO DOME(体操競技場) 正面動線',
        detail: '館内AED設置、公演時の医務支援、車いす席・多目的トイレ・スロープ完備',
        hours: '公演・イベント開催時間内',
      },
      zh: {
        name: 'KSPO DOME 急救·AED·无障碍',
        spot: 'KSPO DOME(体操馆) 正门入口通道',
        detail: '馆内配备AED，演出期间设医务室及现场人员支援，提供轮椅席、无障碍卫生间与坡道',
        hours: '演出及活动开放时间内',
      },
    },
  },
  {
    id: 'handball-med',
    primary: 'emergency',
    categories: ['emergency', 'wheelchair'],
    x: 774,
    y: 428,
    nearGates: ['동2', '남2'],
    phone: '02-410-1114',
    hasAedOrMedical: true,
    hasAccessibleRestroom: true,
    text: {
      ko: {
        name: '티켓링크 라이브 아레나 · AED',
        spot: '한얼광장 앞 핸드볼경기장 1층 로비·매표소 인근',
        detail: '실내 AED 비치, 공연 시 의무·안내 지원, 장애인 화장실 및 경사로 출입구',
        hours: '공연·행사 운영시간 내',
      },
      en: {
        name: 'Ticketlink Live Arena AED & Access',
        spot: '1F Lobby & Ticket area, Handball Arena (Haneol Plaza)',
        detail: 'Indoor AED, event-day medical & desk support, accessible restrooms & barrier-free ramp',
        hours: 'During events',
      },
      ja: {
        name: 'チケットリンクライブアリーナ・AED',
        spot: 'ハノル広場前 ハンドボール競技場1階ロビー',
        detail: '館内AED設置、公演時の救護・案内支援、多目的トイレ・スロープ対応',
        hours: '公演・イベント開催時間内',
      },
      zh: {
        name: 'Ticketlink Live Arena · AED',
        spot: '韩厄尔广场前 手球馆1层大厅',
        detail: '馆内配备AED，演出期间提供医务与问询支援，配无障碍卫生间及坡道',
        hours: '演出及活动开放时间内',
      },
    },
  },
  {
    id: 'olympichall-med',
    primary: 'emergency',
    categories: ['emergency', 'wheelchair'],
    x: 875,
    y: 594,
    nearGates: ['동2', '남2'],
    phone: '02-410-1114',
    hasAedOrMedical: true,
    hasAccessibleRestroom: true,
    text: {
      ko: {
        name: '올림픽홀 · 뮤즈라이브 AED',
        spot: '동2문·남2문 인근 올림픽홀 정면 로비',
        detail: '실내 AED 비치, 공연 시 의무실·현장 안내, 장애인 화장실·엘리베이터·경사로',
        hours: '공연·행사 운영시간 내',
      },
      en: {
        name: 'Olympic Hall & Muse Live AED',
        spot: 'Olympic Hall main lobby near East 2 & South 2 Gates',
        detail: 'Indoor AED, event-day medical room & staff support, accessible restrooms, lift & ramps',
        hours: 'During events',
      },
      ja: {
        name: 'オリンピックホール・ミューズライブ AED',
        spot: '東2門・南2門付近 オリンピックホール正面ロビー',
        detail: '館内AED設置、公演時の救護対応、多目的トイレ・エレベーター・スロープ',
        hours: '公演・イベント開催時間内',
      },
      zh: {
        name: '奥林匹克厅 · Muse Live AED',
        spot: '东2门·南2门附近奥林匹克厅正门大厅',
        detail: '馆内配备AED，演出期间设医务室及工作人员支援，配无障碍卫生间、电梯及坡道',
        hours: '演出及活动开放时间内',
      },
    },
  },
  {
    id: 'wc-1',
    primary: 'restroom',
    categories: ['restroom'],
    x: 585,
    y: 118,
    nearGates: ['북2'],
    hasAccessibleRestroom: true,
    text: {
      ko: {
        name: '북2문 청룡교 화장실',
        spot: '북2문 진입 후 청룡교 근처 (화장실1)',
        detail: '남녀 화장실 및 장애인 화장실, 비상호출벨, 88호수·수영장 진입 동선',
        hours: '공원 개방시간 상시 개방',
      },
      en: {
        name: 'North Gate 2 / Cheongnyonggyo WC',
        spot: 'Near Cheongnyonggyo Bridge inside North Gate 2',
        detail: 'Public & accessible restrooms, emergency call bell, along 88 Lake & Swimming Pool path',
        hours: 'Open during park hours',
      },
      ja: {
        name: '北2門 青龍橋 トイレ',
        spot: '北2門入口 青龍橋付近 (トイレ1)',
        detail: '男女トイレ・バリアフリートイレ、非常呼出ボタン完備',
        hours: '公園開放時間中 常時開放',
      },
      zh: {
        name: '北2门青龙桥卫生间',
        spot: '北2门进入后青龙桥附近 (1号卫生间)',
        detail: '男女卫生间及无障碍卫生间，配紧急呼叫按钮，毗邻88湖与游泳馆通道',
        hours: '公园开放期间全天开放',
      },
    },
  },
  {
    id: 'wc-2',
    primary: 'restroom',
    categories: ['restroom', 'wheelchair'],
    x: 138,
    y: 622,
    nearGates: ['서1'],
    hasAccessibleRestroom: true,
    text: {
      ko: {
        name: '평화의광장 서편 화장실',
        spot: '세계평화의문 지나 광장 왼편·안내센터1 옆 (화장실2)',
        detail: '장애인 화장실(남녀 구분·경사로 평지 접근), 비상호출벨, 몽촌토성역 1번 출구 인근',
        hours: '공원 개방시간 상시 개방',
      },
      en: {
        name: 'Peace Plaza West Restroom',
        spot: 'Left of Peace Plaza next to Info Center 1 (WC 2)',
        detail: 'Accessible restrooms with level ramp access, emergency call bell, near Mongchontoseong Stn. Exit 1',
        hours: 'Open during park hours',
      },
      ja: {
        name: '平和の広場 西側トイレ',
        spot: '世界平和の門を通過後、案内センター1横 (トイレ2)',
        detail: 'バリアフリートイレ(スロープ段差なしアクセス)、非常呼出ボタン完備',
        hours: '公園開放時間中 常時開放',
      },
      zh: {
        name: '和平广场西侧卫生间',
        spot: '过世界和平之门后广场左侧·第1问询处旁 (2号卫生间)',
        detail: '男女无障碍卫生间(平地坡道无台阶直达)、配紧急呼叫按钮，近梦村土城站1号口',
        hours: '公园开放期间全天开放',
      },
    },
  },
  {
    id: 'wc-3',
    primary: 'restroom',
    categories: ['restroom', 'wheelchair'],
    x: 262,
    y: 634,
    nearGates: ['남4'],
    hasAccessibleRestroom: true,
    text: {
      ko: {
        name: '평화의광장 동편 화장실',
        spot: '세계평화의문 지나 광장 오른편·한성백제역 방면 (화장실3)',
        detail: '장애인 화장실, 몽촌호수·평화의광장 평지 산책 동선, 남4문 도보 3분',
        hours: '공원 개방시간 상시 개방',
      },
      en: {
        name: 'Peace Plaza East Restroom',
        spot: 'Right of Peace Plaza toward Hanseong Baekje Stn. (WC 3)',
        detail: 'Accessible restroom on level promenade along Mongchon Lake, 3 min from South Gate 4',
        hours: 'Open during park hours',
      },
      ja: {
        name: '平和の広場 東側トイレ',
        spot: '世界平和の門を通過後、広場右側 (トイレ3)',
        detail: 'バリアフリートイレ完備、夢村湖・平和の広場の平坦な遊歩道沿い',
        hours: '公園開放時間中 常時開放',
      },
      zh: {
        name: '和平广场东侧卫生间',
        spot: '过世界和平之门后广场右侧·汉城百济站方向 (3号卫生间)',
        detail: '配备无障碍卫生间，位于梦村湖与和平广场平缓步道旁，距南4门步行3分钟',
        hours: '公园开放期间全天开放',
      },
    },
  },
  {
    id: 'wc-4',
    primary: 'restroom',
    categories: ['restroom'],
    x: 460,
    y: 584,
    nearGates: ['남3'],
    hasAccessibleRestroom: true,
    text: {
      ko: {
        name: '조각공원 · 대화 화장실',
        spot: '소마미술관·조각공원 4경 "대화" 근처 (화장실4)',
        detail: '남녀 화장실 및 장애인 화장실, 남3문·소마미술관 산책로 인접',
        hours: '공원 개방시간 상시 개방',
      },
      en: {
        name: 'Sculpture Park Restroom',
        spot: 'Near SOMA Museum & Sculpture Park "Dialogue" (WC 4)',
        detail: 'Public & accessible restrooms near South Gate 3 and SOMA promenade',
        hours: 'Open during park hours',
      },
      ja: {
        name: '彫刻公園 トイレ',
        spot: 'ソマ美術館・彫刻公園「対話」付近 (トイレ4)',
        detail: '男女トイレ・バリアフリートイレ、南3門・ソマ美術館散策路近く',
        hours: '公園開放時間中 常時開放',
      },
      zh: {
        name: '雕塑公园卫生间',
        spot: 'SOMA美术馆与雕塑公园4景“对话”附近 (4号卫生间)',
        detail: '男女卫生间及无障碍卫生间，紧邻南3门与SOMA美术馆步道',
        hours: '公园开放期间全天开放',
      },
    },
  },
  {
    id: 'wc-5',
    primary: 'restroom',
    categories: ['restroom', 'wheelchair'],
    x: 978,
    y: 366,
    nearGates: ['동2'],
    hasAccessibleRestroom: true,
    text: {
      ko: {
        name: '만남의광장 · 올림픽공원역 화장실',
        spot: '올림픽공원역 3번 출구 왼편·안내센터2 옆 (화장실5)',
        detail: '장애인 화장실 및 평지 무장애 동선, 만남의광장·KSPO DOME 접근 가장 편리',
        hours: '공원 개방시간 상시 개방',
      },
      en: {
        name: 'Meeting Plaza / Olympic Park Stn. WC',
        spot: 'Left of Olympic Park Stn. Exit 3, next to Info Center 2 (WC 5)',
        detail: 'Accessible restroom with flat barrier-free access, closest plaza WC for KSPO DOME',
        hours: 'Open during park hours',
      },
      ja: {
        name: '出会いの広場・オリンピック公園駅トイレ',
        spot: 'オリンピック公園駅3番出口左側 (トイレ5)',
        detail: 'バリアフリートイレ、段差のない平坦動線でKSPO DOME方面へのアクセス良好',
        hours: '公園開放時間中 常時開放',
      },
      zh: {
        name: '相聚广场 · 奥林匹克公园站卫生间',
        spot: '奥林匹克公园站3号口左侧·第2问询处旁 (5号卫生间)',
        detail: '配无障碍卫生间及平坦无障碍通道，前往KSPO DOME最便捷',
        hours: '公园开放期间全天开放',
      },
    },
  },
  {
    id: 'wc-6',
    primary: 'restroom',
    categories: ['restroom'],
    x: 930,
    y: 624,
    nearGates: ['동2', '남2'],
    hasAccessibleRestroom: true,
    text: {
      ko: {
        name: '올림픽홀 · 장미광장 화장실',
        spot: '올림픽홀·뮤즈라이브 앞/오른편 (화장실6·7)',
        detail: '장애인 화장실 설치, 올림픽홀·장미광장·테니스장 공연 관람객 이용 편리',
        hours: '공원 개방시간 상시 개방',
      },
      en: {
        name: 'Olympic Hall / Rose Plaza Restroom',
        spot: 'Right/front of Olympic Hall & Muse Live (WC 6/7)',
        detail: 'Accessible restroom serving Olympic Hall, Rose Plaza, and Tennis Center visitors',
        hours: 'Open during park hours',
      },
      ja: {
        name: 'オリンピックホール・バラ広場トイレ',
        spot: 'オリンピックホール・ミューズライブ前/右側 (トイレ6・7)',
        detail: 'バリアフリートイレ完備、オリンピックホール・バラ広場利用時に便利',
        hours: '公園開放時間中 常時開放',
      },
      zh: {
        name: '奥林匹克厅 · 玫瑰广场卫生间',
        spot: '奥林匹克厅·Muse Live正前/右侧 (6·7号卫生间)',
        detail: '设无障碍卫生间，方便奥林匹克厅、玫瑰广场及网球中心访客使用',
        hours: '公园开放期间全天开放',
      },
    },
  },
  {
    id: 'wc-8',
    primary: 'restroom',
    categories: ['restroom'],
    x: 766,
    y: 658,
    nearGates: ['남2'],
    hasAccessibleRestroom: true,
    text: {
      ko: {
        name: '남2문 · 공단 방면 화장실',
        spot: '남2문 진입 동선·국민체육진흥공단 왼편 (화장실8)',
        detail: '남녀 화장실 및 장애인 화장실, 남2문 주차장 인근',
        hours: '공원 개방시간 상시 개방',
      },
      en: {
        name: 'South Gate 2 Restroom',
        spot: 'Near South Gate 2 & KSPO Building west side (WC 8)',
        detail: 'Public & accessible restrooms near South Gate 2 parking lot',
        hours: 'Open during park hours',
      },
      ja: {
        name: '南2門 方面トイレ',
        spot: '南2門入口動線・KSPO本館左側 (トイレ8)',
        detail: '男女トイレ・バリアフリートイレ、南2門駐車場付近',
        hours: '公園開放時間中 常時開放',
      },
      zh: {
        name: '南2门方向卫生间',
        spot: '南2门入口动线·KSPO公团左侧 (8号卫生间)',
        detail: '男女卫生间及无障碍卫生间，靠近南2门停车场',
        hours: '公园开放期间全天开放',
      },
    },
  },
  {
    id: 'wc-11',
    primary: 'restroom',
    categories: ['restroom', 'wheelchair'],
    x: 576,
    y: 526,
    nearGates: ['남3', '남2'],
    hasAccessibleRestroom: true,
    text: {
      ko: {
        name: '우리금융아트홀 · 벨로드롬 화장실',
        spot: '우리금융아트홀과 벨로드롬 사이 중앙 광장 (화장실9·11)',
        detail: '장애인 화장실 설치, 공원 중앙부 광장 평지 동선으로 이동 편리',
        hours: '공원 개방시간 상시 개방',
      },
      en: {
        name: 'Woori Art Hall / Velodrome Restroom',
        spot: 'Central plaza between Woori Art Hall & Velodrome (WC 9/11)',
        detail: 'Accessible restroom on central flat plaza serving Woori Art Hall & Velodrome',
        hours: 'Open during park hours',
      },
      ja: {
        name: 'ウリ金融アートホール・ベロドロームトイレ',
        spot: 'ウリ金融アートホールとベロドロームの間 (トイレ9・11)',
        detail: 'バリアフリートイレ完備、公園中央部の平坦広場でアクセスしやすい立地',
        hours: '公園開放時間中 常時開放',
      },
      zh: {
        name: '友利金融艺术厅 · 自行车馆卫生间',
        spot: '友利金融艺术厅与自行车馆之间中央广场 (9·11号卫生间)',
        detail: '设无障碍卫生间，位于公园中部平坦广场，通达性佳',
        hours: '公园开放期间全天开放',
      },
    },
  },
  {
    id: 'wc-12',
    primary: 'restroom',
    categories: ['restroom'],
    x: 598,
    y: 258,
    nearGates: ['북2'],
    hasAccessibleRestroom: true,
    text: {
      ko: {
        name: '올림픽수영장 · 88호수 화장실',
        spot: '올림픽수영장 왼편·88호수 수변무대 방면 (화장실12)',
        detail: '남녀 화장실 및 장애인 화장실, 음수대 인접',
        hours: '공원 개방시간 상시 개방',
      },
      en: {
        name: 'Olympic Pool / 88 Lake Restroom',
        spot: 'Left of Olympic Pool toward 88 Lake Stage (WC 12)',
        detail: 'Public & accessible restrooms near drinking fountain and 88 Lake',
        hours: 'Open during park hours',
      },
      ja: {
        name: 'オリンピック水泳場・88湖トイレ',
        spot: 'オリンピック水泳場左側・88湖方面 (トイレ12)',
        detail: '男女トイレ・バリアフリートイレ、水飲み場併設',
        hours: '公園開放時間中 常時開放',
      },
      zh: {
        name: '奥林匹克游泳馆 · 88湖卫生间',
        spot: '奥林匹克游泳馆左侧·88湖水边舞台方向 (12号卫生间)',
        detail: '男女卫生间及无障碍卫生间，邻近饮水台与88湖',
        hours: '公园开放期间全天开放',
      },
    },
  },
  {
    id: 'wc-13',
    primary: 'restroom',
    categories: ['restroom'],
    x: 342,
    y: 386,
    nearGates: ['서2'],
    hasAccessibleRestroom: true,
    text: {
      ko: {
        name: '몽촌토성 · 나홀로나무 화장실',
        spot: '몽촌토성 산책로 중간·나홀로나무 방면 (화장실13)',
        detail: '남녀 화장실 및 장애인 화장실, 산책로·가족놀이동산 이용객 편리',
        hours: '공원 개방시간 상시 개방',
      },
      en: {
        name: 'Mongchontoseong / Lone Tree Restroom',
        spot: 'Midway on Mongchontoseong trail toward Lone Tree (WC 13)',
        detail: 'Public & accessible restrooms along the earthen fortress walking trail',
        hours: 'Open during park hours',
      },
      ja: {
        name: '夢村土城・一本木トイレ',
        spot: '夢村土城散策路の途中・一本木方面 (トイレ13)',
        detail: '男女トイレ・バリアフリートイレ、散策路利用者に便利',
        hours: '公園開放時間中 常時開放',
      },
      zh: {
        name: '梦村土城 · 孤独树卫生间',
        spot: '梦村土城步道中段·孤独树方向 (13号卫生间)',
        detail: '男女卫生间及无障碍卫生间，方便步道散步游客使用',
        hours: '公园开放期间全天开放',
      },
    },
  },
  {
    id: 'wc-14',
    primary: 'restroom',
    categories: ['restroom'],
    x: 368,
    y: 146,
    nearGates: ['북2', '서2'],
    hasAccessibleRestroom: true,
    text: {
      ko: {
        name: '북1문 · 백제어린이박물관 화장실',
        spot: '북1문 무지개다리 지나 어린이박물관 앞 (화장실14)',
        detail: '남녀 화장실 및 장애인 화장실, 북1문·몽촌역사관 인근',
        hours: '공원 개방시간 상시 개방',
      },
      en: {
        name: 'North Gate 1 / Children Museum WC',
        spot: 'Past Rainbow Bridge inside North Gate 1 (WC 14)',
        detail: 'Public & accessible restrooms near North Gate 1 & Mongchon Museum',
        hours: 'Open during park hours',
      },
      ja: {
        name: '北1門・百済子ども博物館トイレ',
        spot: '北1門 ムジゲ橋通過後 子ども博物館前 (トイレ14)',
        detail: '男女トイレ・バリアフリートイレ、北1門付近',
        hours: '公園開放時間中 常時開放',
      },
      zh: {
        name: '北1门 · 百济儿童博物馆卫生间',
        spot: '过北1门彩虹桥后儿童博物馆前 (14号卫生间)',
        detail: '男女卫生间及无障碍卫生间，靠近北1门与梦村历史馆',
        hours: '公园开放期间全天开放',
      },
    },
  },
]

export const FACILITIES: Facility[] = RAW_FACILITIES.map(buildFacility)

export const EMERGENCY_CONTACTS: {
  id: string
  tel: string
  display: string
  urgent?: boolean
  label: Record<Lang, string>
}[] = [
  {
    id: '119',
    tel: '119',
    display: '119',
    urgent: true,
    label: { ko: '응급·구급 신고', en: 'Emergency 119', ja: '救急 119', zh: '急救 119' },
  },
  {
    id: 'main',
    tel: '02-410-1114',
    display: '02-410-1114',
    label: { ko: '올림픽공원 대표', en: 'Park Main Desk', ja: '公園代表電話', zh: '公园总机' },
  },
  {
    id: 'peace',
    tel: '02-2180-3564',
    display: '02-2180-3564',
    label: { ko: '평화의광장 안내센터', en: 'Peace Plaza Info', ja: '平和広場案内所', zh: '和平广场问询处' },
  },
  {
    id: 'meeting',
    tel: '02-2180-3566',
    display: '02-2180-3566',
    label: { ko: '만남의광장 안내센터', en: 'Meeting Plaza Info', ja: '出会いの広場案内所', zh: '相聚广场问询处' },
  },
]

function makeDemoLoc(x: number, y: number): UserLocation {
  const { lat, lng } = unprojectFromMap(x, y)
  return { lat, lng, accuracy: 12 }
}

export const DEMO_LOCATIONS: Record<'kspo' | 'peace', UserLocation> = {
  kspo: makeDemoLoc(790, 342),
  peace: makeDemoLoc(206, 620),
}

type WalkNode = {
  id: string
  x: number
  y: number
  lat: number
  lng: number
  name: Record<Lang, string>
}

const RAW_WALK_NODES: { id: string; x: number; y: number; name: Record<Lang, string> }[] = [
  { id: 'n-peace-gate', x: 190, y: 646, name: { ko: '평화의문', en: 'Peace Gate', ja: '平和の門', zh: '和平之门' } },
  { id: 'n-peace-plaza', x: 185, y: 588, name: { ko: '평화의광장', en: 'Peace Plaza', ja: '平和の広場', zh: '和平广场' } },
  { id: 'n-west1', x: 82, y: 590, name: { ko: '서1문 방면', en: 'West Gate 1', ja: '西1門方面', zh: '西1门方向' } },
  { id: 'n-west2', x: 95, y: 470, name: { ko: '서2문·곰말다리', en: 'West Gate 2 Bridge', ja: '西2門・コムマル橋', zh: '西2门·熊村桥' } },
  { id: 'n-south4', x: 320, y: 692, name: { ko: '남4문 방면', en: 'South Gate 4', ja: '南4門方面', zh: '南4门方向' } },
  { id: 'n-soma', x: 420, y: 636, name: { ko: '소마미술관', en: 'SOMA Museum', ja: 'ソマ美術館', zh: 'SOMA美术馆' } },
  { id: 'n-sculpture', x: 468, y: 578, name: { ko: '조각공원', en: 'Sculpture Park', ja: '彫刻公園', zh: '雕塑公园' } },
  { id: 'n-south3', x: 485, y: 695, name: { ko: '남3문 방면', en: 'South Gate 3', ja: '南3門方面', zh: '南3门方向' } },
  { id: 'n-velo', x: 580, y: 560, name: { ko: '벨로드롬 광장', en: 'Velodrome Plaza', ja: 'ベロドローム広場', zh: '自行车馆广场' } },
  { id: 'n-woori', x: 605, y: 502, name: { ko: '우리금융아트홀', en: 'Woori Art Hall', ja: 'ウリ金融アートホール', zh: '友利金融艺术厅' } },
  { id: 'n-88madang', x: 650, y: 392, name: { ko: '88마당', en: '88 Madang Lawn', ja: '88マダン', zh: '88草坪广场' } },
  { id: 'n-haneol', x: 775, y: 382, name: { ko: '한얼광장', en: 'Haneol Plaza', ja: 'ハノル広場', zh: '韩厄尔广场' } },
  { id: 'n-kspo', x: 810, y: 315, name: { ko: 'KSPO DOME', en: 'KSPO DOME', ja: 'KSPO DOME', zh: 'KSPO DOME' } },
  { id: 'n-meeting', x: 935, y: 390, name: { ko: '만남의광장', en: 'Meeting Plaza', ja: '出会いの広場', zh: '相聚广场' } },
  { id: 'n-east2', x: 1015, y: 430, name: { ko: '동2문 방면', en: 'East Gate 2', ja: '東2門方面', zh: '东2门方向' } },
  { id: 'n-tennis', x: 915, y: 515, name: { ko: '테니스장 앞', en: 'Tennis Center', ja: 'テニス場前', zh: '网球中心前' } },
  { id: 'n-ohall', x: 885, y: 610, name: { ko: '올림픽홀', en: 'Olympic Hall', ja: 'オリンピックホール', zh: '奥林匹克厅' } },
  { id: 'n-south2', x: 745, y: 690, name: { ko: '남2문 방면', en: 'South Gate 2', ja: '南2門方面', zh: '南2门方向' } },
  { id: 'n-swim', x: 635, y: 245, name: { ko: '수영장·88호수', en: 'Pool & 88 Lake', ja: '水泳場・88湖', zh: '游泳馆·88湖' } },
  { id: 'n-north2', x: 590, y: 105, name: { ko: '북2문·청룡교', en: 'North Gate 2 Bridge', ja: '北2門・青龍橋', zh: '北2门·青龙桥' } },
  { id: 'n-mongchon', x: 350, y: 370, name: { ko: '몽촌토성 산책로', en: 'Mongchontoseong Trail', ja: '夢村土城散策路', zh: '梦村土城步道' } },
  { id: 'n-north1', x: 375, y: 160, name: { ko: '북1문·무지개다리', en: 'North Gate 1 Bridge', ja: '北1門・ムジゲ橋', zh: '北1门·彩虹桥' } },
]

const WALK_NODES: WalkNode[] = RAW_WALK_NODES.map((n) => ({ ...n, ...unprojectFromMap(n.x, n.y) }))
const WALK_NODE_MAP = Object.fromEntries(WALK_NODES.map((n) => [n.id, n]))

const WALK_EDGES: [string, string][] = [
  ['n-west1', 'n-peace-gate'],
  ['n-peace-gate', 'n-peace-plaza'],
  ['n-peace-plaza', 'n-west2'],
  ['n-peace-gate', 'n-south4'],
  ['n-south4', 'n-soma'],
  ['n-soma', 'n-sculpture'],
  ['n-soma', 'n-south3'],
  ['n-sculpture', 'n-south3'],
  ['n-sculpture', 'n-velo'],
  ['n-south3', 'n-velo'],
  ['n-velo', 'n-woori'],
  ['n-velo', 'n-south2'],
  ['n-woori', 'n-south2'],
  ['n-woori', 'n-88madang'],
  ['n-88madang', 'n-haneol'],
  ['n-88madang', 'n-swim'],
  ['n-haneol', 'n-kspo'],
  ['n-haneol', 'n-meeting'],
  ['n-haneol', 'n-tennis'],
  ['n-kspo', 'n-swim'],
  ['n-kspo', 'n-meeting'],
  ['n-meeting', 'n-east2'],
  ['n-meeting', 'n-tennis'],
  ['n-tennis', 'n-ohall'],
  ['n-ohall', 'n-south2'],
  ['n-swim', 'n-north2'],
  ['n-west2', 'n-mongchon'],
  ['n-mongchon', 'n-sculpture'],
  ['n-mongchon', 'n-88madang'],
  ['n-mongchon', 'n-north1'],
  ['n-north1', 'n-north2'],
]

export type ParkRoute = {
  points: { x: number; y: number }[]
  distanceM: number
  walkMin: number
  wheelchairMin: number
  waypoints: string[]
  bearing: Octant
}

function nearestWalkNodes(x: number, y: number, count: number): WalkNode[] {
  return [...WALK_NODES]
    .sort((a, b) => Math.hypot(a.x - x, a.y - y) - Math.hypot(b.x - x, b.y - y))
    .slice(0, count)
}

export function computeParkRoute(
  from: { x: number; y: number; lat: number; lng: number },
  target: Facility,
  lang: Lang,
): ParkRoute {
  const bearing = bearingOctant(from.lat, from.lng, target.lat, target.lng)
  const svgDist = Math.hypot(from.x - target.x, from.y - target.y)
  if (svgDist < 95) {
    const distanceM = distanceMeters(from.lat, from.lng, target.lat, target.lng)
    return {
      points: [
        { x: from.x, y: from.y },
        { x: target.x, y: target.y },
      ],
      distanceM,
      walkMin: Math.max(1, Math.round(distanceM / 67)),
      wheelchairMin: Math.max(1, Math.round(distanceM / 50)),
      waypoints: [],
      bearing,
    }
  }

  const adj = new Map<string, { to: string; w: number }[]>()
  const addEdge = (a: string, b: string, w: number) => {
    const listA = adj.get(a) ?? []
    listA.push({ to: b, w })
    adj.set(a, listA)
    const listB = adj.get(b) ?? []
    listB.push({ to: a, w })
    adj.set(b, listB)
  }

  for (const [a, b] of WALK_EDGES) {
    const na = WALK_NODE_MAP[a]
    const nb = WALK_NODE_MAP[b]
    addEdge(a, b, distanceMeters(na.lat, na.lng, nb.lat, nb.lng))
  }
  for (const n of nearestWalkNodes(from.x, from.y, 2)) {
    addEdge('__start', n.id, distanceMeters(from.lat, from.lng, n.lat, n.lng))
  }
  for (const n of nearestWalkNodes(target.x, target.y, 2)) {
    addEdge('__end', n.id, distanceMeters(target.lat, target.lng, n.lat, n.lng))
  }

  const dist = new Map<string, number>([['__start', 0]])
  const prev = new Map<string, string>()
  const visited = new Set<string>()

  while (true) {
    let cur: string | null = null
    let bestD = Infinity
    for (const [id, d] of dist.entries()) {
      if (!visited.has(id) && d < bestD) {
        bestD = d
        cur = id
      }
    }
    if (!cur || cur === '__end') break
    visited.add(cur)
    for (const edge of adj.get(cur) ?? []) {
      if (visited.has(edge.to)) continue
      const nd = bestD + edge.w
      if (nd < (dist.get(edge.to) ?? Infinity)) {
        dist.set(edge.to, nd)
        prev.set(edge.to, cur)
      }
    }
  }

  const chain: string[] = []
  let p: string | undefined = '__end'
  while (p && p !== '__start') {
    chain.unshift(p)
    p = prev.get(p)
  }

  const geoPoints: { x: number; y: number; lat: number; lng: number }[] = [{ ...from }]
  const waypoints: string[] = []
  for (const id of chain) {
    if (id === '__end') continue
    const node = WALK_NODE_MAP[id]
    if (!node) continue
    geoPoints.push({ x: node.x, y: node.y, lat: node.lat, lng: node.lng })
    if (
      waypoints.length < 4 &&
      Math.hypot(node.x - from.x, node.y - from.y) > 45 &&
      Math.hypot(node.x - target.x, node.y - target.y) > 45
    ) {
      waypoints.push(node.name[lang])
    }
  }
  geoPoints.push({ x: target.x, y: target.y, lat: target.lat, lng: target.lng })

  let distanceM = 0
  for (let i = 1; i < geoPoints.length; i++) {
    distanceM += distanceMeters(geoPoints[i - 1].lat, geoPoints[i - 1].lng, geoPoints[i].lat, geoPoints[i].lng)
  }

  return {
    points: geoPoints.map(({ x, y }) => ({ x, y })),
    distanceM,
    walkMin: Math.max(1, Math.round(distanceM / 67)),
    wheelchairMin: Math.max(1, Math.round(distanceM / 50)),
    waypoints,
    bearing,
  }
}

export function externalMapUrl(target: Facility, from?: { lat: number; lng: number } | null): string {
  const dest = `${target.lat.toFixed(5)},${target.lng.toFixed(5)}`
  const orig = from ? `&origin=${from.lat.toFixed(5)},${from.lng.toFixed(5)}` : ''
  return `https://www.google.com/maps/dir/?api=1&destination=${dest}${orig}&travelmode=walking`
}
