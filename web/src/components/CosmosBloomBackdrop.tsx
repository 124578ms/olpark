import type { CSSProperties } from 'react'
import { motion } from 'motion/react'
import cosmosEditorialUrl from '../assets/cosmos-editorial.jpg'

const EASE_GROW = [0.22, 1, 0.36, 1] as const

interface GrowthBloom {
  cx: number
  cy: number
  r: number
  delay: number
  dur?: number
}

const LEFT_GROWTH_SPOTS: GrowthBloom[] = [
  { cx: 290, cy: 690, r: 240, delay: 1.15, dur: 0.85 },
  { cx: 225, cy: 550, r: 240, delay: 1.38, dur: 0.82 },
  { cx: 465, cy: 645, r: 235, delay: 1.56, dur: 0.8 },
  { cx: 145, cy: 360, r: 235, delay: 1.74, dur: 0.82 },
  { cx: 690, cy: 610, r: 240, delay: 1.92, dur: 0.8 },
  { cx: 220, cy: 175, r: 255, delay: 2.1, dur: 0.82 },
  { cx: 940, cy: 650, r: 210, delay: 2.26, dur: 0.78 },
]

const RIGHT_GROWTH_SPOTS: GrowthBloom[] = [
  { cx: 1210, cy: 145, r: 255, delay: 1.3, dur: 0.85 },
  { cx: 1040, cy: 185, r: 245, delay: 1.52, dur: 0.82 },
  { cx: 1180, cy: 320, r: 240, delay: 1.72, dur: 0.82 },
  { cx: 810, cy: 145, r: 240, delay: 1.92, dur: 0.8 },
  { cx: 605, cy: 130, r: 195, delay: 2.12, dur: 0.78 },
  { cx: 1225, cy: 585, r: 275, delay: 2.28, dur: 0.82 },
]

interface FallingPetalSpec {
  id: string
  left: string
  top: string
  size: number
  variant: 0 | 1 | 2
  swayX: number
  fallDur: string
  fallDelay: string
  flutterDur: string
  flutterDelay: string
  alpha: number
  blur?: boolean
}

// 12 watercolor Sulfur Cosmos petals detaching from the upper/side clusters and drifting downward
const FALLING_PETALS: FallingPetalSpec[] = [
  { id: 'fp-1', left: '12%', top: '24%', size: 20, variant: 0, swayX: 22, fallDur: '10.8s', fallDelay: '1.8s', flutterDur: '3.6s', flutterDelay: '0s', alpha: 0.84 },
  { id: 'fp-2', left: '21%', top: '18%', size: 17, variant: 1, swayX: 26, fallDur: '12.6s', fallDelay: '2.9s', flutterDur: '4.4s', flutterDelay: '0.7s', alpha: 0.74, blur: true },
  { id: 'fp-3', left: '27%', top: '34%', size: 22, variant: 2, swayX: 18, fallDur: '10.2s', fallDelay: '4.6s', flutterDur: '3.9s', flutterDelay: '1.2s', alpha: 0.8 },
  { id: 'fp-4', left: '16%', top: '12%', size: 15, variant: 0, swayX: 25, fallDur: '13.8s', fallDelay: '6.8s', flutterDur: '4.9s', flutterDelay: '0.4s', alpha: 0.66, blur: true },
  { id: 'fp-5', left: '8%', top: '38%', size: 18, variant: 1, swayX: 20, fallDur: '11.4s', fallDelay: '8.2s', flutterDur: '3.5s', flutterDelay: '1.6s', alpha: 0.78 },
  { id: 'fp-6', left: '43%', top: '8%', size: 14, variant: 1, swayX: 26, fallDur: '14.4s', fallDelay: '3.6s', flutterDur: '5.1s', flutterDelay: '0.8s', alpha: 0.44, blur: true },
  { id: 'fp-7', left: '58%', top: '10%', size: 14, variant: 0, swayX: 24, fallDur: '14.0s', fallDelay: '7.4s', flutterDur: '5.3s', flutterDelay: '1.1s', alpha: 0.44, blur: true },
  { id: 'fp-8', left: '68%', top: '16%', size: 20, variant: 2, swayX: 22, fallDur: '11.0s', fallDelay: '2.1s', flutterDur: '4.1s', flutterDelay: '0.3s', alpha: 0.82 },
  { id: 'fp-9', left: '78%', top: '20%', size: 24, variant: 0, swayX: 26, fallDur: '9.6s', fallDelay: '2.5s', flutterDur: '3.4s', flutterDelay: '0.9s', alpha: 0.86 },
  { id: 'fp-10', left: '87%', top: '26%', size: 17, variant: 1, swayX: 19, fallDur: '12.8s', fallDelay: '5.4s', flutterDur: '4.6s', flutterDelay: '1.4s', alpha: 0.72, blur: true },
  { id: 'fp-11', left: '91%', top: '18%', size: 21, variant: 2, swayX: 24, fallDur: '10.6s', fallDelay: '7.1s', flutterDur: '3.8s', flutterDelay: '0.5s', alpha: 0.82 },
  { id: 'fp-12', left: '73%', top: '28%', size: 16, variant: 0, swayX: 27, fallDur: '14.2s', fallDelay: '9.0s', flutterDur: '5.0s', flutterDelay: '1.8s', alpha: 0.68, blur: true },
]

const PETAL_GRADIENTS: [string, string, string][] = [
  ['#F59E0B', '#FFD23F', '#FFF0A8'],
  ['#FBBF24', '#FFE57A', '#FFF7CC'],
  ['#EA7B00', '#F5A623', '#FFD966'],
]

export function CosmosBloomBackdrop() {
  return (
    <div
      aria-hidden="true"
      className="pointer-events-none absolute inset-0 z-0 select-none overflow-hidden"
    >
      {/* Concept C botanical watercolor growing progressively from each branch's root */}
      <div className="absolute inset-0 flex items-center justify-center">
        <svg
          data-cosmos-backdrop=""
          viewBox="0 0 1376 768"
          fill="none"
          style={{
            maskImage: 'linear-gradient(to bottom, transparent 0%, black 11%, black 87%, transparent 100%)',
            WebkitMaskImage:
              'linear-gradient(to bottom, transparent 0%, black 11%, black 87%, transparent 100%)',
          }}
          className="h-auto w-[152vw] min-w-[580px] max-w-none translate-y-[2%] mix-blend-multiply sm:w-[96vw] sm:min-w-0 sm:max-w-[1380px]"
        >
          <defs>
            <filter id="cosmos-grow-feather" x="-25%" y="-25%" width="150%" height="150%">
              <feGaussianBlur stdDeviation="30" />
            </filter>

            {/* Verified pure-white diagonal corridor split (MinLum=253 across whole boundary) */}
            <clipPath id="clip-left-branch">
              <polygon points="0,0 482,0 482,169 757,384 1060,614 1060,768 0,768" />
            </clipPath>
            <clipPath id="clip-right-branch">
              <polygon points="482,0 1376,0 1376,768 1060,768 1060,614 757,384 482,169" />
            </clipPath>

            <mask id="mask-left-grow" maskUnits="userSpaceOnUse" x="0" y="0" width="1376" height="768">
              <rect width="1376" height="768" fill="#000000" />
              <g filter="url(#cosmos-grow-feather)">
                {LEFT_GROWTH_SPOTS.map((spot, idx) => (
                  <motion.circle
                    key={idx}
                    cx={spot.cx}
                    cy={spot.cy}
                    fill="#ffffff"
                    initial={{ r: 0, opacity: 0 }}
                    animate={{ r: spot.r, opacity: 1 }}
                    transition={{ duration: spot.dur ?? 0.8, delay: spot.delay, ease: EASE_GROW }}
                  />
                ))}
              </g>
              <motion.rect
                width="1376"
                height="768"
                fill="#ffffff"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                transition={{ duration: 0.6, delay: 2.65, ease: 'easeOut' }}
              />
            </mask>

            <mask id="mask-right-grow" maskUnits="userSpaceOnUse" x="0" y="0" width="1376" height="768">
              <rect width="1376" height="768" fill="#000000" />
              <g filter="url(#cosmos-grow-feather)">
                {RIGHT_GROWTH_SPOTS.map((spot, idx) => (
                  <motion.circle
                    key={idx}
                    cx={spot.cx}
                    cy={spot.cy}
                    fill="#ffffff"
                    initial={{ r: 0, opacity: 0 }}
                    animate={{ r: spot.r, opacity: 1 }}
                    transition={{ duration: spot.dur ?? 0.8, delay: spot.delay, ease: EASE_GROW }}
                  />
                ))}
              </g>
              <motion.rect
                width="1376"
                height="768"
                fill="#ffffff"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                transition={{ duration: 0.6, delay: 2.75, ease: 'easeOut' }}
              />
            </mask>
          </defs>

          {/* Left-bottom to top-left climbing cosmos branch */}
          <g clipPath="url(#clip-left-branch)">
            <g className="cosmos-branch-left" style={{ transformOrigin: '280px 740px' }}>
              <motion.g
                data-cosmos-branch="left"
                initial={{ scale: 0.78, rotate: -6, y: 24, opacity: 0 }}
                animate={{ scale: 1, rotate: 0, y: 0, opacity: 1 }}
                transition={{ duration: 1.75, delay: 1.15, ease: EASE_GROW }}
                style={{ transformOrigin: '280px 740px' }}
              >
                <image
                  href={cosmosEditorialUrl}
                  width="1376"
                  height="768"
                  mask="url(#mask-left-grow)"
                  data-cosmos-art="left"
                />
              </motion.g>
            </g>
          </g>

          {/* Top-right sweeping down cosmos branch */}
          <g clipPath="url(#clip-right-branch)">
            <g className="cosmos-branch-right" style={{ transformOrigin: '1240px 120px' }}>
              <motion.g
                data-cosmos-branch="right"
                initial={{ scale: 0.78, rotate: 6, y: -20, opacity: 0 }}
                animate={{ scale: 1, rotate: 0, y: 0, opacity: 1 }}
                transition={{ duration: 1.75, delay: 1.3, ease: EASE_GROW }}
                style={{ transformOrigin: '1240px 120px' }}
              >
                <image
                  href={cosmosEditorialUrl}
                  width="1376"
                  height="768"
                  mask="url(#mask-right-grow)"
                  data-cosmos-art="right"
                />
              </motion.g>
            </g>
          </g>
        </svg>
      </div>

      {/* Natural falling & fluttering watercolor cosmos petals detaching from branches */}
      <div className="absolute inset-0 overflow-hidden">
        {FALLING_PETALS.map((p) => {
          const [c0, c1, c2] = PETAL_GRADIENTS[p.variant]
          return (
            <div
              key={p.id}
              data-falling-petal=""
              className="petal-fall-y absolute"
              style={
                {
                  left: p.left,
                  top: p.top,
                  '--fall-dur': p.fallDur,
                  '--fall-delay': p.fallDelay,
                  '--petal-alpha': String(p.alpha),
                } as CSSProperties
              }
            >
              <div
                className={`petal-flutter-x ${p.blur ? 'blur-[0.6px]' : ''}`}
                style={
                  {
                    '--sway-x': `${p.swayX}px`,
                    '--flutter-dur': p.flutterDur,
                    '--flutter-delay': p.flutterDelay,
                  } as CSSProperties
                }
              >
                <svg width={p.size} height={Math.round(p.size * 0.72)} viewBox="0 0 26 18" fill="none">
                  <defs>
                    <linearGradient id={`pg-${p.id}`} x1="1" y1="9" x2="25" y2="9" gradientUnits="userSpaceOnUse">
                      <stop offset="0%" stopColor={c0} stopOpacity="0.88" />
                      <stop offset="52%" stopColor={c1} stopOpacity="0.92" />
                      <stop offset="100%" stopColor={c2} stopOpacity="0.72" />
                    </linearGradient>
                  </defs>
                  <path
                    d="M 1.5 9.2 C 6.5 2.4, 15.8 1.2, 22.8 4.8 C 24.4 5.7, 23.6 8.2, 24.5 9.4 C 23.4 10.6, 24.2 13.0, 22.2 13.8 C 15.2 16.4, 6.2 14.8, 1.5 9.2 Z"
                    fill={`url(#pg-${p.id})`}
                  />
                  <path
                    d="M 4 9.2 Q 13 8.2, 20.5 9"
                    stroke="#B45309"
                    strokeOpacity="0.18"
                    strokeWidth="0.75"
                    strokeLinecap="round"
                  />
                </svg>
              </div>
            </div>
          )
        })}
      </div>
    </div>
  )
}
