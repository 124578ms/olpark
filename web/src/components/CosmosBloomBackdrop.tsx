import type { CSSProperties } from 'react'
import { motion } from 'motion/react'

const EASE_STEM = [0.22, 1, 0.36, 1] as const
const EASE_BLOOM = [0.34, 1.28, 0.64, 1] as const

const ORIGIN_X = 600
const ORIGIN_Y = 518

interface BlossomSpec {
  id: string
  x: number
  y: number
  cx1: number
  cy1: number
  cx2: number
  cy2: number
  scale: number
  tilt: number
  gradient: 'petal-gold' | 'petal-marigold' | 'petal-butter'
  stemColor: string
  stemWidth: number
  swayDeg: number
  swayDur: number
  leafT: number
  leafFlip: 1 | -1
}

interface BudSpec {
  id: string
  x: number
  y: number
  cx1: number
  cy1: number
  cx2: number
  cy2: number
  scale: number
  tilt: number
  stemColor: string
  swayDeg: number
  swayDur: number
}

// 16 Olympic Park Sulfur Cosmos blooms arranged radially outside the central text/button reading ellipse
const BLOSSOMS: BlossomSpec[] = [
  { id: 'c1', x: 460, y: 165, cx1: 570, cy1: 350, cx2: 495, cy2: 245, scale: 0.96, tilt: -14, gradient: 'petal-gold', stemColor: '#2D6A4F', stemWidth: 2.3, swayDeg: 2.1, swayDur: 5.8, leafT: 0.56, leafFlip: -1 },
  { id: 'c2', x: 745, y: 160, cx1: 635, cy1: 350, cx2: 710, cy2: 240, scale: 1.02, tilt: 16, gradient: 'petal-marigold', stemColor: '#3B7A57', stemWidth: 2.4, swayDeg: 2.3, swayDur: 6.1, leafT: 0.54, leafFlip: 1 },
  { id: 'c3', x: 280, y: 185, cx1: 480, cy1: 360, cx2: 355, cy2: 265, scale: 0.88, tilt: -26, gradient: 'petal-butter', stemColor: '#4D8B5B', stemWidth: 2.1, swayDeg: 2.5, swayDur: 5.4, leafT: 0.62, leafFlip: 1 },
  { id: 'c4', x: 920, y: 185, cx1: 720, cy1: 360, cx2: 845, cy2: 260, scale: 0.92, tilt: 24, gradient: 'petal-gold', stemColor: '#3B7A57', stemWidth: 2.2, swayDeg: 2.4, swayDur: 6.4, leafT: 0.60, leafFlip: -1 },
  { id: 'c5', x: 220, y: 290, cx1: 455, cy1: 410, cx2: 325, cy2: 345, scale: 1.05, tilt: -32, gradient: 'petal-marigold', stemColor: '#2D6A4F', stemWidth: 2.5, swayDeg: 1.9, swayDur: 5.2, leafT: 0.58, leafFlip: -1 },
  { id: 'c6', x: 980, y: 285, cx1: 745, cy1: 405, cx2: 880, cy2: 340, scale: 1.04, tilt: 30, gradient: 'petal-butter', stemColor: '#2D6A4F', stemWidth: 2.4, swayDeg: 2.0, swayDur: 5.9, leafT: 0.58, leafFlip: 1 },
  { id: 'c7', x: 145, y: 420, cx1: 430, cy1: 475, cx2: 270, cy2: 455, scale: 0.94, tilt: -18, gradient: 'petal-gold', stemColor: '#4D8B5B', stemWidth: 2.2, swayDeg: 2.6, swayDur: 6.8, leafT: 0.64, leafFlip: 1 },
  { id: 'c8', x: 295, y: 455, cx1: 490, cy1: 488, cx2: 380, cy2: 478, scale: 0.84, tilt: 10, gradient: 'petal-butter', stemColor: '#689F6B', stemWidth: 2.0, swayDeg: 1.7, swayDur: 5.0, leafT: 0.55, leafFlip: -1 },
  { id: 'c9', x: 1055, y: 415, cx1: 770, cy1: 470, cx2: 930, cy2: 450, scale: 0.95, tilt: 18, gradient: 'petal-marigold', stemColor: '#4D8B5B', stemWidth: 2.2, swayDeg: 2.5, swayDur: 6.6, leafT: 0.63, leafFlip: -1 },
  { id: 'c10', x: 905, y: 455, cx1: 710, cy1: 488, cx2: 820, cy2: 478, scale: 0.84, tilt: -12, gradient: 'petal-gold', stemColor: '#689F6B', stemWidth: 2.0, swayDeg: 1.6, swayDur: 4.9, leafT: 0.55, leafFlip: 1 },
  { id: 'c11', x: 235, y: 575, cx1: 465, cy1: 505, cx2: 335, cy2: 550, scale: 1.0, tilt: -28, gradient: 'petal-gold', stemColor: '#3B7A57', stemWidth: 2.4, swayDeg: 2.2, swayDur: 5.7, leafT: 0.60, leafFlip: 1 },
  { id: 'c12', x: 375, y: 650, cx1: 525, cy1: 530, cx2: 435, cy2: 605, scale: 0.96, tilt: -15, gradient: 'petal-marigold', stemColor: '#2D6A4F', stemWidth: 2.3, swayDeg: 2.0, swayDur: 6.2, leafT: 0.55, leafFlip: -1 },
  { id: 'c13', x: 515, y: 695, cx1: 570, cy1: 555, cx2: 535, cy2: 635, scale: 0.9, tilt: -6, gradient: 'petal-butter', stemColor: '#4D8B5B', stemWidth: 2.2, swayDeg: 1.8, swayDur: 5.5, leafT: 0.58, leafFlip: 1 },
  { id: 'c14', x: 695, y: 690, cx1: 635, cy1: 555, cx2: 670, cy2: 635, scale: 0.93, tilt: 8, gradient: 'petal-gold', stemColor: '#3B7A57', stemWidth: 2.2, swayDeg: 1.9, swayDur: 6.0, leafT: 0.57, leafFlip: -1 },
  { id: 'c15', x: 845, y: 645, cx1: 685, cy1: 535, cx2: 775, cy2: 600, scale: 0.98, tilt: 18, gradient: 'petal-butter', stemColor: '#2D6A4F', stemWidth: 2.4, swayDeg: 2.1, swayDur: 6.5, leafT: 0.56, leafFlip: 1 },
  { id: 'c16', x: 965, y: 570, cx1: 735, cy1: 505, cx2: 865, cy2: 545, scale: 1.0, tilt: 26, gradient: 'petal-marigold', stemColor: '#3B7A57', stemWidth: 2.4, swayDeg: 2.3, swayDur: 5.3, leafT: 0.61, leafFlip: -1 },
]

// 6 delicate half-open buds for airy wildflower rhythm
const BUDS: BudSpec[] = [
  { id: 'b1', x: 595, y: 140, cx1: 598, cy1: 315, cx2: 594, cy2: 215, scale: 0.85, tilt: 4, stemColor: '#689F6B', swayDeg: 2.4, swayDur: 6.9 },
  { id: 'b2', x: 350, y: 240, cx1: 500, cy1: 375, cx2: 410, cy2: 295, scale: 0.82, tilt: -28, stemColor: '#4D8B5B', swayDeg: 2.7, swayDur: 5.6 },
  { id: 'b3', x: 855, y: 240, cx1: 700, cy1: 375, cx2: 790, cy2: 295, scale: 0.82, tilt: 28, stemColor: '#4D8B5B', swayDeg: 2.6, swayDur: 6.3 },
  { id: 'b4', x: 185, y: 510, cx1: 445, cy1: 495, cx2: 290, cy2: 505, scale: 0.8, tilt: -38, stemColor: '#689F6B', swayDeg: 2.2, swayDur: 7.2 },
  { id: 'b5', x: 1015, y: 505, cx1: 755, cy1: 495, cx2: 910, cy2: 502, scale: 0.8, tilt: 36, stemColor: '#689F6B', swayDeg: 2.2, swayDur: 7.0 },
  { id: 'b6', x: 605, y: 650, cx1: 602, cy1: 550, cx2: 606, cy2: 605, scale: 0.85, tilt: 2, stemColor: '#689F6B', swayDeg: 1.9, swayDur: 5.9 },
]

// 3-lobed notched Sulfur Cosmos petal pointing upward from center (0, 0)
const PETAL_PATH =
  'M 0 0 C -5.5 -10, -11.5 -24, -10.5 -35.5 C -8 -39.5, -4.5 -36.5, -3.2 -39.5 C -1 -43.5, 1 -43.5, 3.2 -39.5 C 4.5 -36.5, 8 -39.5, 10.5 -35.5 C 11.5 -24, 5.5 -10, 0 0 Z'

const PETAL_ANGLES = [0, 45, 90, 135, 180, 225, 270, 315] as const

function cubicPoint(
  t: number,
  x0: number,
  y0: number,
  x1: number,
  y1: number,
  x2: number,
  y2: number,
  x3: number,
  y3: number,
) {
  const mt = 1 - t
  const x = mt ** 3 * x0 + 3 * mt ** 2 * t * x1 + 3 * mt * t ** 2 * x2 + t ** 3 * x3
  const y = mt ** 3 * y0 + 3 * mt ** 2 * t * y1 + 3 * mt * t ** 2 * y2 + t ** 3 * y3
  const dx = 3 * mt ** 2 * (x1 - x0) + 6 * mt * t * (x2 - x1) + 3 * t ** 2 * (x3 - x2)
  const dy = 3 * mt ** 2 * (y1 - y0) + 6 * mt * t * (y2 - y1) + 3 * t ** 2 * (y3 - y2)
  const angle = (Math.atan2(dy, dx) * 180) / Math.PI
  return { x, y, angle }
}

function SulfurCosmosHead({ gradientId }: { gradientId: BlossomSpec['gradient'] }) {
  return (
    <g>
      {/* Watercolor pigment aura */}
      <circle r={46} fill="url(#cosmos-aura)" filter="url(#cosmos-soft-wash)" />

      {/* Back layer slightly shaded petals for botanical depth */}
      {PETAL_ANGLES.map((deg, idx) =>
        idx % 2 === 1 ? (
          <g key={`back-${deg}`} transform={`rotate(${deg + 6})`}>
            <path d={PETAL_PATH} fill={`url(#${gradientId})`} fillOpacity={0.78} />
            <path
              d="M 0 -5 L -2.5 -26 M 0 -5 L 2 -28"
              stroke="#C2410C"
              strokeOpacity={0.18}
              strokeWidth={0.8}
              strokeLinecap="round"
            />
          </g>
        ) : null,
      )}

      {/* Front primary 4+4 Sulfur Cosmos petals */}
      {PETAL_ANGLES.map((deg, idx) =>
        idx % 2 === 0 ? (
          <g key={`front-${deg}`} transform={`rotate(${deg})`}>
            <path d={PETAL_PATH} fill={`url(#${gradientId})`} fillOpacity={0.91} />
            <path
              d="M 0 -5 L -2 -27 M 0 -5 L 2.2 -29"
              stroke="#B45309"
              strokeOpacity={0.22}
              strokeWidth={0.85}
              strokeLinecap="round"
            />
          </g>
        ) : null,
      )}

      {/* Warm terracotta-amber center disk */}
      <circle r={11} fill="url(#cosmos-center)" />
      <circle r={7.2} fill="#EA580C" fillOpacity={0.55} />
      <circle r={4.2} fill="#9A3412" fillOpacity={0.7} />

      {/* Sunny pollen stipples */}
      {[0, 52, 104, 156, 208, 260, 312].map((deg) => {
        const rad = (deg * Math.PI) / 180
        return (
          <circle
            key={deg}
            cx={Math.cos(rad) * 7.6}
            cy={Math.sin(rad) * 7.6}
            r={1.35}
            fill="#FEF08A"
            fillOpacity={0.9}
          />
        )
      })}
      <circle cx={-1.5} cy={-1.5} r={1.1} fill="#FDE047" fillOpacity={0.8} />
    </g>
  )
}

function CosmosBudHead({ tilt }: { tilt: number }) {
  return (
    <g transform={`rotate(${tilt})`}>
      <circle r={20} fill="url(#cosmos-aura)" filter="url(#cosmos-soft-wash)" />
      <path d="M 0 0 C -9 -8, -11 -22, -4 -28 C 0 -22, 2 -14, 0 0 Z" fill="url(#petal-marigold)" fillOpacity={0.86} />
      <path d="M 0 0 C 9 -8, 11 -22, 4 -28 C 0 -22, -2 -14, 0 0 Z" fill="url(#petal-gold)" fillOpacity={0.9} />
      <path d="M 0 0 C -4 -10, -3 -24, 0 -30 C 3 -24, 4 -10, 0 0 Z" fill="url(#petal-butter)" fillOpacity={0.88} />
      {/* Green calyx sepals cupping the bud */}
      <path d="M -5 1 C -7 -4, -3 -9, 0 -6 C 3 -9, 7 -4, 5 1 Z" fill="#2D6A4F" fillOpacity={0.85} />
    </g>
  )
}

export function CosmosBloomBackdrop() {
  return (
    <div
      aria-hidden="true"
      className="pointer-events-none absolute inset-0 z-0 select-none overflow-hidden"
    >
      <svg
        data-cosmos-backdrop=""
        viewBox="0 0 1200 840"
        fill="none"
        className="absolute left-1/2 top-1/2 h-auto w-[720px] -translate-x-1/2 -translate-y-1/2 sm:w-[980px] lg:w-[1180px]"
      >
        <defs>
          <linearGradient id="petal-gold" x1="0" y1="0" x2="0" y2="-42" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#E67E00" />
            <stop offset="28%" stopColor="#F5A623" />
            <stop offset="72%" stopColor="#FFD23F" />
            <stop offset="100%" stopColor="#FFE885" />
          </linearGradient>

          <linearGradient id="petal-marigold" x1="0" y1="0" x2="0" y2="-42" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#D96B00" />
            <stop offset="32%" stopColor="#F59E0B" />
            <stop offset="75%" stopColor="#FFC832" />
            <stop offset="100%" stopColor="#FFE066" />
          </linearGradient>

          <linearGradient id="petal-butter" x1="0" y1="0" x2="0" y2="-42" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#F59E0B" />
            <stop offset="35%" stopColor="#FFCA3A" />
            <stop offset="80%" stopColor="#FFE47A" />
            <stop offset="100%" stopColor="#FFF3B8" />
          </linearGradient>

          <radialGradient id="cosmos-center" cx="45%" cy="42%" r="58%">
            <stop offset="0%" stopColor="#B45309" />
            <stop offset="65%" stopColor="#D97706" />
            <stop offset="100%" stopColor="#F59E0B" />
          </radialGradient>

          <radialGradient id="cosmos-aura" cx="50%" cy="50%" r="50%">
            <stop offset="0%" stopColor="#FFD859" stopOpacity="0.34" />
            <stop offset="65%" stopColor="#FBBF24" stopOpacity="0.12" />
            <stop offset="100%" stopColor="#FEF3C7" stopOpacity="0" />
          </radialGradient>

          <filter id="cosmos-soft-wash" x="-30%" y="-30%" width="160%" height="160%">
            <feGaussianBlur stdDeviation="2.4" />
          </filter>
        </defs>

        {/* 6 delicate companion buds */}
        {BUDS.map((bud, i) => {
          const stemDelay = 1.44 + i * 0.09
          const d = `M ${ORIGIN_X} ${ORIGIN_Y} C ${bud.cx1} ${bud.cy1}, ${bud.cx2} ${bud.cy2}, ${bud.x} ${bud.y}`
          return (
            <g
              key={bud.id}
              className="cosmos-sway"
              style={
                {
                  transformOrigin: `${ORIGIN_X}px ${ORIGIN_Y}px`,
                  '--sway-deg': `${bud.swayDeg}deg`,
                  '--sway-dur': `${bud.swayDur}s`,
                  '--sway-delay': `${stemDelay + 1.0}s`,
                } as CSSProperties
              }
            >
              <motion.path
                d={d}
                stroke={bud.stemColor}
                strokeWidth={1.65}
                strokeLinecap="round"
                initial={{ pathLength: 0, opacity: 0 }}
                animate={{ pathLength: 1, opacity: 0.48 }}
                transition={{ duration: 0.72, delay: stemDelay, ease: EASE_STEM }}
              />
              <g transform={`translate(${bud.x} ${bud.y}) scale(${bud.scale})`}>
                <motion.g
                  initial={{ scale: 0.1, rotate: -14, opacity: 0 }}
                  animate={{ scale: 1, rotate: 0, opacity: 0.92 }}
                  transition={{ duration: 0.58, delay: stemDelay + 0.44, ease: EASE_BLOOM }}
                >
                  <CosmosBudHead tilt={bud.tilt} />
                </motion.g>
              </g>
            </g>
          )
        })}

        {/* 16 primary Olympic Park Sulfur Cosmos blooms */}
        {BLOSSOMS.map((fl, i) => {
          const stemDelay = 1.38 + i * 0.045
          const d = `M ${ORIGIN_X} ${ORIGIN_Y} C ${fl.cx1} ${fl.cy1}, ${fl.cx2} ${fl.cy2}, ${fl.x} ${fl.y}`
          const leafPt = cubicPoint(
            fl.leafT,
            ORIGIN_X,
            ORIGIN_Y,
            fl.cx1,
            fl.cy1,
            fl.cx2,
            fl.cy2,
            fl.x,
            fl.y,
          )

          return (
            <g
              key={fl.id}
              className="cosmos-sway"
              style={
                {
                  transformOrigin: `${ORIGIN_X}px ${ORIGIN_Y}px`,
                  '--sway-deg': `${fl.swayDeg}deg`,
                  '--sway-dur': `${fl.swayDur}s`,
                  '--sway-delay': `${stemDelay + 1.1}s`,
                } as CSSProperties
              }
            >
              {/* Curved stem growing outward from behind the central button */}
              <motion.path
                d={d}
                stroke={fl.stemColor}
                strokeWidth={fl.stemWidth}
                strokeLinecap="round"
                initial={{ pathLength: 0, opacity: 0 }}
                animate={{ pathLength: 1, opacity: 0.58 }}
                transition={{ duration: 0.74, delay: stemDelay, ease: EASE_STEM }}
              />

              {/* Feathery cosmos leaflet branching mid-stem */}
              <g transform={`translate(${leafPt.x} ${leafPt.y}) rotate(${leafPt.angle + fl.leafFlip * 34})`}>
                <motion.g
                  initial={{ scale: 0, opacity: 0 }}
                  animate={{ scale: 1, opacity: 0.65 }}
                  transition={{ duration: 0.48, delay: stemDelay + 0.28, ease: EASE_BLOOM }}
                >
                  <path
                    d={`M 0 0 Q ${fl.leafFlip * 12} -4, ${fl.leafFlip * 24} -1 M ${fl.leafFlip * 10} -2 Q ${fl.leafFlip * 16} -11, ${fl.leafFlip * 22} -13 M ${fl.leafFlip * 13} -2 Q ${fl.leafFlip * 19} 8, ${fl.leafFlip * 24} 10`}
                    stroke={fl.stemColor}
                    strokeWidth={1.35}
                    strokeLinecap="round"
                    fill="none"
                  />
                </motion.g>
              </g>

              {/* Flower head wrapped cleanly in static translate + motion scale/rotate */}
              <g transform={`translate(${fl.x} ${fl.y}) scale(${fl.scale}) rotate(${fl.tilt})`}>
                <motion.g
                  data-cosmos-flower=""
                  initial={{ scale: 0.1, rotate: -16, opacity: 0 }}
                  animate={{ scale: 1, rotate: 0, opacity: 1 }}
                  transition={{ duration: 0.65, delay: stemDelay + 0.45, ease: EASE_BLOOM }}
                >
                  <SulfurCosmosHead gradientId={fl.gradient} />
                </motion.g>
              </g>
            </g>
          )
        })}
      </svg>

      {/* Soft pure-white radial mist around the text & CTA so stem roots emerge from behind the button */}
      <div className="absolute inset-0 bg-[radial-gradient(ellipse_290px_175px_at_50%_49%,rgba(255,255,255,0.96)_0%,rgba(255,255,255,0.68)_58%,rgba(255,255,255,0)_100%)] sm:bg-[radial-gradient(ellipse_380px_205px_at_50%_49%,rgba(255,255,255,0.96)_0%,rgba(255,255,255,0.68)_58%,rgba(255,255,255,0)_100%)]" />
    </div>
  )
}
