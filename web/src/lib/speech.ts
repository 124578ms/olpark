import type { Lang } from './i18n'

export const SPEECH_LOCALE: Record<Lang, string> = {
  ko: 'ko-KR',
  en: 'en-US',
  ja: 'ja-JP',
  zh: 'zh-CN',
}

export function isSpeechSupported(): boolean {
  return (
    typeof window !== 'undefined' &&
    'speechSynthesis' in window &&
    typeof SpeechSynthesisUtterance !== 'undefined'
  )
}

export function stopSpeech(): void {
  if (!isSpeechSupported()) return
  try {
    window.speechSynthesis.cancel()
  } catch {
    // ignore speech synthesis restrictions
  }
}

export function speakText(
  text: string,
  lang: Lang,
  callbacks?: { onStart?: () => void; onEnd?: () => void },
): boolean {
  const clean = text.trim()
  if (!clean || !isSpeechSupported()) return false
  try {
    const synth = window.speechSynthesis
    synth.cancel()

    const utterance = new SpeechSynthesisUtterance(clean)
    const targetLocale = SPEECH_LOCALE[lang]
    utterance.lang = targetLocale
    utterance.rate = 0.96
    utterance.pitch = 1

    try {
      const voices = synth.getVoices()
      const exact = voices.find((v) => v.lang.toLowerCase() === targetLocale.toLowerCase())
      const prefix = voices.find((v) => v.lang.toLowerCase().startsWith(lang))
      if (exact || prefix) utterance.voice = exact ?? prefix ?? null
    } catch {
      // ignore voice lookup errors
    }

    utterance.onstart = () => callbacks?.onStart?.()
    utterance.onend = () => callbacks?.onEnd?.()
    utterance.onerror = () => callbacks?.onEnd?.()
    synth.speak(utterance)
    return true
  } catch {
    callbacks?.onEnd?.()
    return false
  }
}
