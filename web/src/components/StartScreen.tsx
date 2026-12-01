import { motion } from 'motion/react'
import type { TextScale } from '../App'
import { useLang } from '../lib/i18n'
import { CosmosBloomBackdrop } from './CosmosBloomBackdrop'
import { LanguageSelector } from './LanguageSelector'
import { TextSizeControl } from './TextSizeControl'
import { VoiceGuideButton } from './VoiceGuideButton'

interface StartScreenProps {
  textScale: TextScale
  onTextScale: (scale: TextScale) => void
  voiceEnabled: boolean
  speaking: boolean
  onToggleVoice: () => void
  onEnterMenu: () => void
}

const EASE = [0.22, 1, 0.36, 1] as const

const COPY = {
  ko: {
    line1: '모두의 올림픽 공원,',
    line2: '안내는 한곳에서',
    cta: '공원 안내보기',
  },
  en: {
    line1: 'Olympic Park for Everyone,',
    line2: 'Every Guide in One Place',
    cta: 'Explore Park Guide',
  },
  ja: {
    line1: 'みんなのオリンピック公園、',
    line2: '案内をひとつの場所で',
    cta: '公園案内を見る',
  },
  zh: {
    line1: '属于所有人的奥林匹克公园，',
    line2: '一站式畅享全部指引',
    cta: '查看公园指南',
  },
} as const

export function StartScreen({
  textScale,
  onTextScale,
  voiceEnabled,
  speaking,
  onToggleVoice,
  onEnterMenu,
}: StartScreenProps) {
  const { lang } = useLang()
  const c = COPY[lang]

  return (
    <div className="relative flex min-h-[100dvh] flex-col justify-between overflow-hidden bg-white px-4 py-5 text-[#1b6b4b] sm:px-6 sm:py-8">
      <CosmosBloomBackdrop />

      {/* 오른쪽 위 음성 안내 · 글자 크기 조절 */}
      <header className="relative z-10 flex w-full flex-wrap items-start justify-end gap-2">
        <VoiceGuideButton enabled={voiceEnabled} speaking={speaking} onToggle={onToggleVoice} />
        <TextSizeControl value={textScale} onChange={onTextScale} />
      </header>

      {/* 공원 안내 진입 */}
      <main className="relative z-10 mx-auto my-auto flex w-full max-w-[920px] flex-col items-center px-2 py-8 text-center">
        <LanguageSelector />
        <h1 className="mt-6 flex flex-col items-center gap-1.5 text-[30px] font-bold leading-[1.24] tracking-[-0.03em] text-[#1b6b4b] sm:gap-2 sm:text-[46px] lg:text-[56px]">
          <motion.span
            initial={{ opacity: 0, y: 18 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.55, delay: 0.15, ease: EASE }}
            className="block"
          >
            {c.line1}
          </motion.span>
          <motion.span
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.55, delay: 0.52, ease: EASE }}
            className="block"
          >
            {c.line2}
          </motion.span>
        </h1>

        <motion.div
          initial={{ opacity: 0, y: 14 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5, delay: 0.9, ease: EASE }}
          className="mt-8 flex w-full flex-col items-center gap-3 sm:mt-10 sm:w-auto sm:flex-row"
        >
          <button
            type="button"
            onClick={onEnterMenu}
            className="inline-flex min-h-12 w-full max-w-[280px] items-center justify-center gap-2 rounded-full bg-[#1b6b4b] px-8 py-4 text-[16px] font-bold text-white shadow-sm transition-colors hover:bg-[#15573d] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1b6b4b] sm:w-auto sm:max-w-none sm:px-9 sm:text-[17px]"
          >
            <span>{c.cta}</span>
            <span aria-hidden="true">→</span>
          </button>
        </motion.div>
      </main>

      {/* Bottom spacer for optical vertical centering */}
      <div aria-hidden="true" className="relative z-10 h-6 sm:h-10" />
    </div>
  )
}
