import { FACILITY_CAT_META, type Facility, type FacilityCategory, type FacilityFilter } from '../lib/facilities'
import { formatDistance, projectUserLocation, type UserLocation } from '../lib/geo'
import { T, gateMapLabel, gateShort, translatePlace, useLang } from '../lib/i18n'
import type { GateLoad } from '../lib/model'
import { ParkMapViewport } from './ParkMapViewport'

// 올림픽공원 약도. 한국체육산업개발 공원 주차 안내도의 배치를 따라 직접 그렸어요(정북 방향 아님, 축척 없음).
// 좌표계는 1100×780. 출입문은 차량 출입문(입출차 데이터에 있는 7곳)만 표시
const W = 1100
const H = 780

const GATES: Record<string, { x: number; y: number }> = {
  북2: { x: 590, y: 60 },
  동2: { x: 1040, y: 430 },
  남2: { x: 730, y: 720 },
  남3: { x: 480, y: 720 },
  남4: { x: 320, y: 720 },
  서1: { x: 60, y: 590 },
  서2: { x: 60, y: 470 },
}

const VENUES: { name: string; x: number; y: number; rx: number; ry: number; rect?: boolean; main?: boolean; ly?: number }[] = [
  { name: '올림픽수영경기장', x: 648, y: 218, rx: 60, ry: 32 },
  { name: 'KSPO DOME', x: 790, y: 310, rx: 78, ry: 46, main: true },
  { name: '티켓링크 라이브 아레나', x: 770, y: 440, rx: 58, ry: 34 },
  { name: '우리금융아트홀', x: 610, y: 470, rx: 44, ry: 24, rect: true },
  { name: '벨로드롬', x: 600, y: 600, rx: 66, ry: 30 },
  { name: '올림픽홀', x: 875, y: 612, rx: 44, ry: 28 },
  { name: '올림픽테니스경기장', x: 965, y: 505, rx: 46, ry: 26, rect: true },
  { name: '소마미술관', x: 420, y: 650, rx: 50, ry: 22, rect: true, ly: -34 },
  { name: '올림픽파크텔', x: 150, y: 390, rx: 26, ry: 44, rect: true, ly: -58 },
]

const STATIONS: { name: string; x: number; y: number; lines: { n: string; c: string }[]; anchor: 'start' | 'end' | 'middle'; lx: number; ly: number }[] = [
  // 노선 색은 서울 지하철 노선 표준색
  { name: '올림픽공원역', x: 1070, y: 330, lines: [{ n: '5', c: '#996CAC' }, { n: '9', c: '#BDB092' }], anchor: 'end', lx: -46, ly: 8 },
  { name: '한성백제역', x: 205, y: 750, lines: [{ n: '9', c: '#BDB092' }], anchor: 'end', lx: -26, ly: 8 },
  { name: '몽촌토성역', x: 30, y: 700, lines: [{ n: '8', c: '#E6186C' }], anchor: 'start', lx: 26, ly: 8 },
]

function Venue({ v, label, active }: { v: (typeof VENUES)[number]; label: string; active: boolean }) {
  const common = {
    fill: active ? '#edf4f0' : v.main ? '#ffffff' : '#f8f6f0',
    stroke: active ? 'var(--color-park)' : v.main ? 'var(--color-sign)' : '#cbc5b6',
    strokeWidth: active ? 3.5 : v.main ? 3 : 2,
  }
  return (
    <g>
      {v.rect ? (
        <rect x={v.x - v.rx} y={v.y - v.ry + 6} width={v.rx * 2} height={v.ry * 2} rx={8} fill="rgb(28 32 29 / 0.07)" />
      ) : (
        <ellipse cx={v.x} cy={v.y + 6} rx={v.rx} ry={v.ry} fill="rgb(28 32 29 / 0.07)" />
      )}
      {v.rect ? (
        <rect x={v.x - v.rx} y={v.y - v.ry} width={v.rx * 2} height={v.ry * 2} rx={8} {...common} />
      ) : (
        <>
          <ellipse cx={v.x} cy={v.y} rx={v.rx} ry={v.ry} {...common} />
          <ellipse cx={v.x} cy={v.y - 4} rx={v.rx * 0.62} ry={v.ry * 0.5} fill="none" stroke={common.stroke} strokeWidth={1.5} opacity={0.6} />
        </>
      )}
      <text
        className={v.main || active ? undefined : 'map-minor'}
        x={v.x}
        y={v.y + (v.ly ?? v.ry + 26)}
        textAnchor="middle"
        fontSize={active || v.main ? 23 : 18}
        fontWeight={active || v.main ? 700 : 500}
        fill={active ? 'var(--color-park)' : v.main ? 'var(--color-sign)' : 'var(--color-ink-2)'}
      >
        {label}
      </text>
    </g>
  )
}

function PinIcon({ cat }: { cat: FacilityCategory }) {
  if (cat === 'emergency') {
    return (
      <svg viewBox="0 0 16 16" className="h-3.5 w-3.5" aria-hidden>
        <path d="M6.5 2.5h3v4h4v3h-4v4h-3v-4h-4v-3h4z" fill="currentColor" />
      </svg>
    )
  }
  if (cat === 'nursing') {
    return (
      <svg viewBox="0 0 16 16" className="h-3.5 w-3.5" aria-hidden>
        <path
          d="M8 13.4s-4.7-3-4.7-6.3A2.7 2.7 0 0 1 8 5.2a2.7 2.7 0 0 1 4.7 1.9c0 3.3-4.7 6.3-4.7 6.3Z"
          fill="currentColor"
        />
      </svg>
    )
  }
  if (cat === 'wheelchair') {
    return (
      <svg viewBox="0 0 16 16" className="h-3.5 w-3.5" fill="none" aria-hidden>
        <circle cx="8" cy="3.2" r="1.3" fill="currentColor" />
        <path d="M7.5 5.4v3.4h3.2l1.3 3.2" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
        <path d="M9.6 10.6a3 3 0 1 1-4.3-2.7" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
      </svg>
    )
  }
  return (
    <span className="text-[9px] font-bold tracking-tighter leading-none" aria-hidden>
      WC
    </span>
  )
}

export function ParkMap({
  loads,
  best,
  highlightVenue = null,
  nearGates = null,
  userLoc = null,
  mode = 'gates',
  careFilter = 'all',
  facilities = [],
  selectedFacilityId = null,
  onSelectFacility,
  routePoints = null,
  isDemoLoc = false,
}: {
  loads: GateLoad[]
  best: GateLoad
  highlightVenue?: string | null
  nearGates?: string[] | null
  userLoc?: UserLocation | null
  mode?: 'gates' | 'care'
  careFilter?: FacilityFilter
  facilities?: Facility[]
  selectedFacilityId?: string | null
  onSelectFacility?: (id: string) => void
  routePoints?: { x: number; y: number }[] | null
  isDemoLoc?: boolean
}) {
  const { lang } = useLang()
  const t = T[lang]
  const share = Object.fromEntries(loads.map((g) => [g.gate, g.share]))
  const maxShare = Math.max(...loads.map((g) => g.share))
  const proj = userLoc ? projectUserLocation(userLoc.lat, userLoc.lng) : null
  const polyPoints = routePoints && routePoints.length >= 2 ? routePoints.map((p) => `${p.x.toFixed(1)},${p.y.toFixed(1)}`).join(' ') : null
  const isCare = mode === 'care'
  const selected = isCare ? facilities.find((facility) => facility.id === selectedFacilityId) : null
  const venue = VENUES.find((item) => item.name === highlightVenue)
  const focusPoint = selected ?? venue ?? GATES[best.gate] ?? { x: W / 2, y: H / 2 }
  return (
    <ParkMapViewport focusPoint={focusPoint} focusKey={`${mode}:${selectedFacilityId}:${highlightVenue}:${best.gate}`} userPoint={proj?.inside ? proj : null}>
    <div className="relative">
      <svg viewBox={`0 0 ${W} ${H}`} className="block h-auto w-full" role="img" aria-label={t.mapAria}>
        {/* 둘레 도로 */}
        <rect width={W} height={H} rx={18} fill="var(--color-road)" />
        <text className="map-minor" x={W / 2 + 60} y={H - 20} textAnchor="middle" fontSize="18" fill="var(--color-ink-3)" letterSpacing="1.5">
          {translatePlace(lang, '위례성대로')}
        </text>
        <text className="map-minor" x={22} y={250} fontSize="18" fill="var(--color-ink-3)" letterSpacing="1.5" transform="rotate(-90 22 250)" textAnchor="middle">
          {translatePlace(lang, '올림픽로')}
        </text>

        {/* 공원 바닥 */}
        <rect x={60} y={60} width={W - 120} height={H - 120} rx={26} fill="var(--color-grass)" />
        {/* 동쪽 경기장 광장 */}
        <path
          d="M600 160 C 720 140, 880 190, 1040 240 L1040 694 Q1040 720 1014 720 L 500 720 C 500 650, 520 560, 585 505 C 660 440, 640 270, 600 160 Z"
          fill="var(--color-paved)"
        />
        {/* 성내천 */}
        <path d="M545 60 C 610 128, 720 158, 840 156 C 950 154, 1005 200, 1040 262" fill="none" stroke="var(--color-water)" strokeWidth="22" strokeLinecap="round" />

        {/* 몽촌토성 언덕과 등고선 */}
        <path
          d="M175 150 C 245 92, 455 82, 520 118 C 572 152, 600 250, 590 330 C 578 430, 540 505, 468 545 C 382 590, 288 560, 228 515 C 165 470, 145 382, 145 302 C 145 232, 146 186, 175 150 Z"
          fill="var(--color-hill)"
        />
        {[0.78, 0.56, 0.34].map((k) => (
          <path
            key={k}
            transform={`translate(${370 * (1 - k)} ${330 * (1 - k)}) scale(${k})`}
            d="M175 150 C 245 92, 455 82, 520 118 C 572 152, 600 250, 590 330 C 578 430, 540 505, 468 545 C 382 590, 288 560, 228 515 C 165 470, 145 382, 145 302 C 145 232, 146 186, 175 150 Z"
            fill="none"
            stroke="var(--color-hill-line)"
            strokeWidth={2 / k}
            opacity={0.8}
          />
        ))}
        {/* 나무 몇 그루 */}
        {[
          [250, 210],
          [300, 430],
          [470, 200],
          [520, 420],
          [420, 490],
          [960, 690],
          [1005, 630],
        ].map(([cx, cy]) => (
          <g key={`${cx}-${cy}`}>
            <circle cx={cx} cy={cy + 4} r={15} fill="rgb(28 32 29 / 0.06)" />
            <circle cx={cx} cy={cy} r={15} fill="#8fbd7f" />
            <circle cx={cx - 4} cy={cy - 4} r={6} fill="#a9d29a" />
          </g>
        ))}
        <text x={370} y={330} textAnchor="middle" fontSize="25" fontWeight="600" fill="var(--color-park)" opacity="0.85">
          {translatePlace(lang, '몽촌토성')}
        </text>

        {/* 몽촌호수(해자)와 88호수 */}
        <path d="M128 205 C 100 320, 118 470, 205 560 C 282 628, 420 648, 560 596" fill="none" stroke="var(--color-water)" strokeWidth="32" strokeLinecap="round" />
        <path d="M562 112 C 598 92, 640 124, 634 176 C 628 222, 600 254, 572 238 C 548 206, 544 144, 562 112 Z" fill="var(--color-water)" />
        <text className="map-minor" x={598} y={180} textAnchor="middle" fontSize="17" fill="var(--color-rain)">
          {translatePlace(lang, '88호수')}
        </text>
        <text className="map-minor" x={300} y={616} textAnchor="middle" fontSize="17" fill="var(--color-rain)">
          {translatePlace(lang, '몽촌호수')}
        </text>

        {/* 평화의문 */}
        <g transform="translate(190 660)">
          <path d="M-46 8 L-10 -22 L-10 8 Z M46 8 L10 -22 L10 8 Z" fill="#f8f6f0" stroke="#cbc5b6" strokeWidth="2" />
          <text className="map-minor" x={0} y={34} textAnchor="middle" fontSize="18" fontWeight="500" fill="var(--color-ink-2)">
            {translatePlace(lang, '평화의문')}
          </text>
        </g>

        {VENUES.map((v) => (
          <Venue key={v.name} v={v} label={translatePlace(lang, v.name)} active={highlightVenue === v.name} />
        ))}

        {/* 지하철역 */}
        {STATIONS.map((s) => (
          <g key={s.name}>
            {s.lines.map((l, i) => (
              <g key={l.n} transform={`translate(${s.x} ${s.y + (i - (s.lines.length - 1) / 2) * 38})`}>
                <circle r={17} fill={l.c} stroke="#fff" strokeWidth="3" />
                <text y={7} textAnchor="middle" fontSize="19" fontWeight="700" fill="#fff">
                  {l.n}
                </text>
              </g>
            ))}
            <text className="map-minor" x={s.x + s.lx} y={s.y + s.ly} textAnchor={s.anchor} fontSize="17" fontWeight="500" fill="var(--color-ink-2)">
              {translatePlace(lang, s.name)}
            </text>
          </g>
        ))}

        {/* 출입문 자리: 이용 비율만큼 퍼지는 원 */}
        {Object.entries(GATES).map(([g, p]) => {
          const r = 22 + ((share[g] ?? 0) / maxShare) * 46
          const isBest = !isCare && g === best.gate
          const dimmed = isCare || (nearGates && !nearGates.includes(g))
          return (
            <circle
              key={g}
              cx={p.x}
              cy={p.y}
              r={r}
              fill={isBest ? '#1b6b4b' : 'var(--color-lv1)'}
              opacity={isCare ? 0.06 : isBest ? 0.32 : dimmed ? 0.08 : 0.24}
            />
          )
        })}

        {/* 공원 안 도보 길 안내 경로 */}
        {isCare && polyPoints && routePoints && (
          <g pointerEvents="none">
            <polyline
              points={polyPoints}
              fill="none"
              stroke="#ffffff"
              strokeWidth={10}
              strokeLinecap="round"
              strokeLinejoin="round"
              opacity={0.94}
            />
            <polyline
              points={polyPoints}
              fill="none"
              stroke="#3182f6"
              strokeWidth={5.5}
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeDasharray="10 8"
              className="route-dash"
            />
            {routePoints.slice(1, -1).map((pt, i) => (
              <circle key={i} cx={pt.x} cy={pt.y} r={4.5} fill="#ffffff" stroke="#3182f6" strokeWidth={2.5} />
            ))}
          </g>
        )}

        {/* 실시간 내 위치 점 (공원 안) 또는 방향 화살표 (공원 밖) */}
        {proj && proj.inside && (
          <g transform={`translate(${proj.x} ${proj.y})`} pointerEvents="none">
            <circle r={18} fill={isDemoLoc ? '#f59e0b' : '#3182f6'} className="loc-halo" />
            <circle r={11} fill={isDemoLoc ? '#f59e0b' : '#3182f6'} stroke="#ffffff" strokeWidth="4" />
          </g>
        )}
        {proj && !proj.inside && (
          <g transform={`translate(${proj.edgeX} ${proj.edgeY})`} pointerEvents="none">
            <circle r={20} fill="#3182f6" opacity="0.16" />
            <g transform={`rotate(${proj.angleDeg})`}>
              <circle r={14} fill="#3182f6" stroke="#ffffff" strokeWidth="3" />
              <path d="M-4 -5 L6 0 L-4 5 L-1.5 0 Z" fill="#ffffff" />
            </g>
          </g>
        )}
      </svg>

      {/* 내 위치 말풍선 */}
      {proj && (
        <div
          className="pointer-events-none absolute z-20 -translate-x-1/2 -translate-y-full"
          style={{
            left: `${Math.min(86, Math.max(14, ((proj.inside ? proj.x : proj.edgeX) / W) * 100))}%`,
            top: `${Math.min(92, Math.max(12, (((proj.inside ? proj.y : proj.edgeY) - 22) / H) * 100))}%`,
          }}
        >
          <span
            className={`inline-flex items-center gap-1 whitespace-nowrap rounded-full px-2 py-0.5 text-[11px] font-semibold text-white shadow-sm ${
              isDemoLoc ? 'bg-[#d97706]' : 'bg-[#3182f6]'
            }`}
          >
            {proj.inside ? t.mapMyLoc : t.mapMyDir(formatDistance(proj.centerDistM))}
          </span>
        </div>
      )}

      {/* 편의·응급시설 핀 (시설 모드일 때 표시) */}
      {isCare &&
        facilities.map((f) => {
          const active = f.id === selectedFacilityId
          const pinCat = careFilter !== 'all' ? careFilter : f.primary
          const meta = FACILITY_CAT_META[pinCat]
          return (
            <button
              key={f.id}
              type="button"
              onClick={() => onSelectFacility?.(f.id)}
              aria-label={f.text[lang].name}
              aria-pressed={active}
              style={{
                left: `${(f.x / W) * 100}%`,
                top: `${(f.y / H) * 100}%`,
                backgroundColor: meta.color,
              }}
              className={`absolute flex h-11 w-11 -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full border-[7px] border-white/80 text-white shadow-sm transition-transform ${
                active ? 'z-30 scale-125 ring-4 ring-[#2563eb]/35' : 'z-10 hover:z-20 hover:scale-110'
              }`}
            >
              <PinIcon cat={pinCat} />
            </button>
          )
        })}

      {/* 선택된 시설 라벨 말풍선 */}
      {isCare &&
        selectedFacilityId &&
        (() => {
          const sel = facilities.find((f) => f.id === selectedFacilityId)
          if (!sel) return null
          const above = sel.y > 140
          return (
            <div
              className={`pointer-events-none absolute z-30 -translate-x-1/2 ${above ? '-translate-y-full' : ''}`}
              style={{
                left: `${Math.min(82, Math.max(18, (sel.x / W) * 100))}%`,
                top: `${Math.min(92, Math.max(8, ((sel.y + (above ? -24 : 26)) / H) * 100))}%`,
              }}
            >
              <span className="inline-flex max-w-[260px] items-center gap-1.5 truncate rounded-[8px] border border-line-strong bg-ink px-3 py-1.5 text-[14px] font-semibold text-paper shadow-md">
                <span className="text-[11px] opacity-75">{t.mapGoalBadge}</span>
                <span className="truncate">{sel.text[lang].name}</span>
              </span>
            </div>
          )
        })()}

      {/* 출입문 표지 */}
      {Object.entries(GATES).map(([g, p]) => {
        const isBest = !isCare && g === best.gate
        const s = share[g]
        return (
          <div
            key={g}
            className={`pointer-events-none absolute flex -translate-x-1/2 -translate-y-1/2 flex-col items-center ${
              isCare ? 'opacity-55' : ''
            }`}
            style={{ left: `${(p.x / W) * 100}%`, top: `${(p.y / H) * 100}%` }}
          >
            {isBest && (
              <span className="mb-0.5 rounded-[5px] bg-[#1b6b4b] px-1.5 py-px text-[10px] font-semibold text-white sm:text-[11px]">
                {t.mapRecBadge}
              </span>
            )}
            <span
              className={`inline-flex items-baseline gap-1 whitespace-nowrap rounded-md border shadow-[0_1px_2px_rgb(0_0_0/0.12)] ${
                isCare
                  ? 'border-black/15 bg-surface/95 px-2 py-1 text-[12px] font-semibold text-ink-2'
                  : isBest
                    ? 'border-[#1b6b4b] bg-[#1b6b4b] px-1.5 py-0.5 text-[11px] font-semibold text-white sm:px-2 sm:py-1 sm:text-[13px]'
                    : 'border-black/15 bg-surface px-1.5 py-0.5 text-[11px] font-semibold text-ink sm:px-2 sm:py-1 sm:text-[13px]'
              }`}
            >
              <span>
                <span className="sm:hidden">{gateShort(lang, g)}</span>
                <span className="hidden sm:inline">{gateMapLabel(lang, g)}</span>
              </span>
              {!isCare && s !== undefined && (
                <span className={`num hidden text-[11px] font-medium sm:inline ${isBest ? 'text-white/75' : 'text-ink-3'}`}>
                  {Math.round(s * 100)}%
                </span>
              )}
            </span>
          </div>
        )
      })}
    </div>
    </ParkMapViewport>
  )
}
