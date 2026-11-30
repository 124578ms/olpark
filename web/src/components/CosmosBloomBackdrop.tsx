import type { CSSProperties } from 'react'
import { motion } from 'motion/react'
import cosmosEditorialUrl from '../assets/cosmos-editorial.jpg'

const EASE_WATERCOLOR = [0.22, 1, 0.36, 1] as const

const FLOATING_PETALS: {
  id: string
  className: string
  rotate: number
  dur: string
  delay: string
}[] = [
  { id: 'p1', className: 'left-[10%] top-[18%] sm:left-[15%] sm:top-[16%]', rotate: -24, dur: '7.2s', delay: '2.3s' },
  { id: 'p2', className: 'right-[12%] top-[22%] sm:right-[16%] sm:top-[20%]', rotate: 32, dur: '8.1s', delay: '2.6s' },
  { id: 'p3', className: 'left-[8%] bottom-[20%] sm:left-[18%] sm:bottom-[14%]', rotate: 18, dur: '6.8s', delay: '2.9s' },
  { id: 'p4', className: 'right-[10%] bottom-[16%] sm:right-[14%] sm:bottom-[13%]', rotate: -38, dur: '7.6s', delay: '2.5s' },
  { id: 'p5', className: 'left-[48%] bottom-[10%] hidden sm:block', rotate: 12, dur: '8.4s', delay: '3.0s' },
]

export function CosmosBloomBackdrop() {
  return (
    <div
      aria-hidden="true"
      className="pointer-events-none absolute inset-0 z-0 select-none overflow-hidden"
    >
      {/* Concept C editorial watercolor illustration blooming radially from behind central button */}
      <motion.div
        data-cosmos-backdrop=""
        initial={{
          opacity: 0,
          scale: 0.94,
          clipPath: 'circle(0% at 50% 52%)',
          filter: 'blur(6px)',
        }}
        animate={{
          opacity: 1,
          scale: 1,
          clipPath: 'circle(88% at 50% 52%)',
          filter: 'blur(0px)',
        }}
        transition={{
          duration: 1.55,
          delay: 1.32,
          ease: EASE_WATERCOLOR,
        }}
        className="absolute inset-0 flex items-center justify-center"
      >
        <div className="cosmos-breathe relative flex h-full w-full items-center justify-center">
          <img
            src={cosmosEditorialUrl}
            alt=""
            decoding="async"
            fetchPriority="high"
            data-cosmos-art=""
            style={{
              maskImage: 'linear-gradient(to bottom, transparent 0%, black 11%, black 87%, transparent 100%)',
              WebkitMaskImage:
                'linear-gradient(to bottom, transparent 0%, black 11%, black 87%, transparent 100%)',
            }}
            className="h-auto w-[152vw] min-w-[580px] max-w-none translate-y-[2%] object-contain mix-blend-multiply sm:w-[96vw] sm:min-w-0 sm:max-w-[1380px]"
          />
        </div>
      </motion.div>

      {/* Subtle floating watercolor petals echoing Concept C's drifting petals */}
      {FLOATING_PETALS.map((petal) => (
        <motion.div
          key={petal.id}
          initial={{ opacity: 0, scale: 0.7 }}
          animate={{ opacity: 0.65, scale: 1 }}
          transition={{ duration: 0.9, delay: parseFloat(petal.delay), ease: EASE_WATERCOLOR }}
          className={`absolute ${petal.className}`}
        >
          <div
            className="petal-drift"
            style={
              {
                '--drift-dur': petal.dur,
                '--drift-delay': petal.delay,
              } as CSSProperties
            }
          >
            <svg
              width="24"
              height="16"
              viewBox="0 0 24 16"
              fill="none"
              style={{ transform: `rotate(${petal.rotate}deg)` }}
            >
              <defs>
                <linearGradient id={`fp-${petal.id}`} x1="0" y1="8" x2="24" y2="8" gradientUnits="userSpaceOnUse">
                  <stop offset="0%" stopColor="#F59E0B" stopOpacity="0.85" />
                  <stop offset="55%" stopColor="#FFD54F" stopOpacity="0.9" />
                  <stop offset="100%" stopColor="#FFF2B2" stopOpacity="0.7" />
                </linearGradient>
              </defs>
              <path
                d="M 1 8 C 6 2, 16 1, 23 7 C 17 14, 6 14, 1 8 Z"
                fill={`url(#fp-${petal.id})`}
              />
            </svg>
          </div>
        </motion.div>
      ))}
    </div>
  )
}
