import type { CSSProperties } from 'react'
import { motion } from 'motion/react'
import cosmosBottomLeftUrl from '../assets/cosmos-bottom-left.webp'
import cosmosTopRightUrl from '../assets/cosmos-top-right.webp'

const EASE_GROW = [0.22, 1, 0.36, 1] as const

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

// 12 watercolor Sulfur Cosmos petals detaching from corner-anchored branches and drifting downward
const FALLING_PETALS: FallingPetalSpec[] = [
  { id: 'fp-1', left: '12%', top: '18%', size: 20, variant: 0, swayX: 22, fallDur: '10.8s', fallDelay: '1.8s', flutterDur: '3.6s', flutterDelay: '0s', alpha: 0.84 },
  { id: 'fp-2', left: '21%', top: '14%', size: 17, variant: 1, swayX: 26, fallDur: '12.6s', fallDelay: '2.9s', flutterDur: '4.4s', flutterDelay: '0.7s', alpha: 0.74, blur: true },
  { id: 'fp-3', left: '27%', top: '30%', size: 22, variant: 2, swayX: 18, fallDur: '10.2s', fallDelay: '4.6s', flutterDur: '3.9s', flutterDelay: '1.2s', alpha: 0.8 },
  { id: 'fp-4', left: '16%', top: '10%', size: 15, variant: 0, swayX: 25, fallDur: '13.8s', fallDelay: '6.8s', flutterDur: '4.9s', flutterDelay: '0.4s', alpha: 0.66, blur: true },
  { id: 'fp-5', left: '8%', top: '34%', size: 18, variant: 1, swayX: 20, fallDur: '11.4s', fallDelay: '8.2s', flutterDur: '3.5s', flutterDelay: '1.6s', alpha: 0.78 },
  { id: 'fp-6', left: '43%', top: '6%', size: 14, variant: 1, swayX: 26, fallDur: '14.4s', fallDelay: '3.6s', flutterDur: '5.1s', flutterDelay: '0.8s', alpha: 0.44, blur: true },
  { id: 'fp-7', left: '58%', top: '8%', size: 14, variant: 0, swayX: 24, fallDur: '14.0s', fallDelay: '7.4s', flutterDur: '5.3s', flutterDelay: '1.1s', alpha: 0.44, blur: true },
  { id: 'fp-8', left: '68%', top: '8%', size: 20, variant: 2, swayX: 22, fallDur: '11.0s', fallDelay: '2.1s', flutterDur: '4.1s', flutterDelay: '0.3s', alpha: 0.82 },
  { id: 'fp-9', left: '78%', top: '14%', size: 24, variant: 0, swayX: 26, fallDur: '9.6s', fallDelay: '2.5s', flutterDur: '3.4s', flutterDelay: '0.9s', alpha: 0.86 },
  { id: 'fp-10', left: '87%', top: '20%', size: 17, variant: 1, swayX: 19, fallDur: '12.8s', fallDelay: '5.4s', flutterDur: '4.6s', flutterDelay: '1.4s', alpha: 0.72, blur: true },
  { id: 'fp-11', left: '91%', top: '12%', size: 21, variant: 2, swayX: 24, fallDur: '10.6s', fallDelay: '7.1s', flutterDur: '3.8s', flutterDelay: '0.5s', alpha: 0.82 },
  { id: 'fp-12', left: '73%', top: '22%', size: 16, variant: 0, swayX: 27, fallDur: '14.2s', fallDelay: '9.0s', flutterDur: '5.0s', flutterDelay: '1.8s', alpha: 0.68, blur: true },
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
      data-cosmos-backdrop=""
      className="pointer-events-none absolute inset-0 z-0 select-none overflow-hidden"
    >
      {/* Bottom-left climbing cosmos branch anchored directly to the viewport bottom-left corner */}
      <div className="cosmos-branch-left pointer-events-none absolute bottom-0 left-0 w-[86vw] max-w-[390px] sm:w-[64vw] sm:max-w-[780px] lg:w-[58vw] lg:max-w-[860px]">
        <motion.div
          data-cosmos-branch="left"
          initial={{
            opacity: 0,
            scale: 0.76,
            rotate: -6,
            x: -16,
            y: 24,
            clipPath: 'circle(10% at 8% 92%)',
          }}
          animate={{
            opacity: 1,
            scale: 1,
            rotate: 0,
            x: 0,
            y: 0,
            clipPath: 'circle(145% at 8% 92%)',
          }}
          transition={{ duration: 1.45, delay: 1.15, ease: EASE_GROW }}
          style={{
            transformOrigin: '0% 100%',
            willChange: 'transform, opacity, clip-path',
          }}
        >
          <img
            src={cosmosBottomLeftUrl}
            alt=""
            decoding="async"
            fetchPriority="high"
            data-cosmos-art="left"
            className="block h-auto w-full mix-blend-multiply"
          />
        </motion.div>
      </div>

      {/* Top-right sweeping cosmos branch anchored directly to the viewport top-right corner */}
      <div className="cosmos-branch-right pointer-events-none absolute right-0 top-0 w-[82vw] max-w-[360px] sm:w-[56vw] sm:max-w-[680px] lg:w-[50vw] lg:max-w-[740px]">
        <motion.div
          data-cosmos-branch="right"
          initial={{
            opacity: 0,
            scale: 0.76,
            rotate: 6,
            x: 16,
            y: -20,
            clipPath: 'circle(10% at 92% 8%)',
          }}
          animate={{
            opacity: 1,
            scale: 1,
            rotate: 0,
            x: 0,
            y: 0,
            clipPath: 'circle(145% at 92% 8%)',
          }}
          transition={{ duration: 1.45, delay: 1.32, ease: EASE_GROW }}
          style={{
            transformOrigin: '100% 0%',
            willChange: 'transform, opacity, clip-path',
          }}
        >
          <img
            src={cosmosTopRightUrl}
            alt=""
            decoding="async"
            fetchPriority="high"
            data-cosmos-art="right"
            className="block h-auto w-full mix-blend-multiply"
          />
        </motion.div>
      </div>

      {/* 12 natural falling & fluttering watercolor cosmos petals */}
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
