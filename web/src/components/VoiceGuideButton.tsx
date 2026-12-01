import { Volume2, VolumeX } from 'lucide-react'
import { useLang } from '../lib/i18n'

const LABELS = {
  ko: { short: '음성 안내', on: '음성 안내 끄기', off: '시각장애인용 음성 안내 켜기' },
  en: { short: 'Voice', on: 'Turn off voice guide', off: 'Turn on voice guide' },
  ja: { short: '音声案内', on: '音声案内をオフ', off: '音声案内をオン' },
  zh: { short: '语音导览', on: '关闭语音导览', off: '开启语音导览' },
} as const

export function VoiceGuideButton({
  enabled,
  speaking = false,
  onToggle,
  compact = false,
}: {
  enabled: boolean
  speaking?: boolean
  onToggle: () => void
  compact?: boolean
}) {
  const { lang } = useLang()
  const label = LABELS[lang]
  const aria = enabled ? label.on : label.off

  return (
    <button
      type="button"
      onClick={onToggle}
      aria-pressed={enabled}
      aria-label={aria}
      title={aria}
      data-voice-guide-btn=""
      className={`inline-flex h-11 shrink-0 items-center justify-center gap-1.5 rounded-full border px-3 text-[13px] font-semibold transition-colors sm:h-12 sm:px-3.5 ${
        enabled
          ? 'border-[#1b6b4b] bg-[#1b6b4b] text-white shadow-sm'
          : 'border-line-strong bg-white/95 text-ink-2 hover:bg-[#e8f5ee] hover:text-[#1b6b4b]'
      }`}
    >
      {enabled ? (
        <Volume2 size={18} strokeWidth={2} className={speaking ? 'animate-pulse' : ''} aria-hidden="true" />
      ) : (
        <VolumeX size={18} strokeWidth={1.85} aria-hidden="true" />
      )}
      <span className={compact ? 'hidden md:inline' : ''}>{label.short}</span>
    </button>
  )
}
