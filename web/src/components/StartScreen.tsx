import { motion } from 'motion/react'
import { TEXT_SCALE_LABELS, type TextScale } from '../App'
import { LANG_OPTIONS, useLang } from '../lib/i18n'
import { CosmosBloomBackdrop } from './CosmosBloomBackdrop'

interface StartScreenProps {
  textScale: TextScale
  onTextScale: (scale: TextScale) => void
  onEnterMenu: () => void
}

const EASE = [0.22, 1, 0.36, 1] as const

export function StartScreen({ textScale, onTextScale, onEnterMenu }: StartScreenProps) {
  const { lang, setLang } = useLang()

  return (
    <div className="relative flex min-h-[100dvh] flex-col justify-between overflow-hidden bg-white px-4 py-5 text-[#1b6b4b] sm:px-6 sm:py-8">
      <CosmosBloomBackdrop />

      {/* Top bar: ONLY language & font size controls */}
      <header className="relative z-10 mx-auto flex w-full max-w-[1040px] flex-wrap items-center justify-center gap-2 sm:justify-end">
        <div
          role="group"
          aria-label="언어 선택"
          className="inline-flex flex-wrap items-center gap-0.5 rounded-full border border-[#e5e8eb] bg-white/88 p-1 shadow-[0_2px_10px_rgba(25,31,40,0.06)] backdrop-blur-md"
        >
          {LANG_OPTIONS.map((opt) => {
            const active = lang === opt.id
            return (
              <button
                key={opt.id}
                type="button"
                onClick={() => setLang(opt.id)}
                aria-pressed={active}
                className={`rounded-full px-2.5 py-1 text-[11.5px] font-semibold transition-colors ${
                  active
                    ? 'bg-[#1b6b4b] text-white shadow-sm'
                    : 'text-[#4e5968] hover:text-[#191f28]'
                }`}
              >
                {opt.label}
              </button>
            )
          })}
        </div>

        <div
          role="group"
          aria-label="글자 크기 선택"
          className="inline-flex flex-wrap items-center gap-0.5 rounded-full border border-[#e5e8eb] bg-white/88 p-1 shadow-[0_2px_10px_rgba(25,31,40,0.06)] backdrop-blur-md"
        >
          <span className="px-2 text-[11px] font-semibold text-[#4e5968]">글자 크기</span>
          {([0, 1, 2, 3] as TextScale[]).map((step) => {
            const active = textScale === step
            return (
              <button
                key={step}
                type="button"
                onClick={() => onTextScale(step)}
                aria-pressed={active}
                className={`rounded-full px-2.5 py-1 text-[11.5px] font-semibold transition-colors ${
                  active
                    ? 'bg-[#1b6b4b] text-white shadow-sm'
                    : 'text-[#4e5968] hover:text-[#191f28]'
                }`}
              >
                {TEXT_SCALE_LABELS[step]}
              </button>
            )
          })}
        </div>
      </header>

      {/* Center hero: animated Deep Green headline + single CTA */}
      <main className="relative z-10 mx-auto my-auto flex w-full max-w-[920px] flex-col items-center px-2 py-8 text-center">
        <h1 className="flex flex-col items-center gap-1.5 text-[30px] font-bold leading-[1.24] tracking-[-0.03em] text-[#1b6b4b] sm:gap-2 sm:text-[46px] lg:text-[56px]">
          <motion.span
            initial={{ opacity: 0, y: 18 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.55, delay: 0.15, ease: EASE }}
            className="block"
          >
            모두의 올림픽 공원,
          </motion.span>
          <motion.span
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.55, delay: 0.52, ease: EASE }}
            className="block"
          >
            안내는 한곳에서
          </motion.span>
        </h1>

        <motion.button
          type="button"
          onClick={onEnterMenu}
          initial={{ opacity: 0, y: 14 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5, delay: 0.9, ease: EASE }}
          className="mt-8 inline-flex items-center gap-2 rounded-full bg-[#1b6b4b] px-8 py-4 text-[16px] font-bold text-white shadow-[0_12px_28px_rgba(27,107,75,0.24)] transition-all hover:-translate-y-0.5 hover:bg-[#15573d] hover:shadow-[0_16px_34px_rgba(27,107,75,0.3)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1b6b4b] sm:mt-10 sm:px-9 sm:text-[17px]"
        >
          <span>공원 안내보기</span>
          <span aria-hidden="true">→</span>
        </motion.button>
      </main>

      {/* Bottom spacer for optical vertical centering */}
      <div aria-hidden="true" className="relative z-10 h-6 sm:h-10" />
    </div>
  )
}
