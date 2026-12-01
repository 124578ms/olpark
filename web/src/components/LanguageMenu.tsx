import { Globe2 } from 'lucide-react'
import { useEffect, useRef } from 'react'
import { LANG_OPTIONS, useLang } from '../lib/i18n'

export function LanguageMenu() {
  const { lang, setLang } = useLang()
  const ref = useRef<HTMLDetailsElement>(null)
  const label = { ko: '언어 변경', en: 'Change language', ja: '言語を変更', zh: '切换语言' }[lang]
  const current = LANG_OPTIONS.find((opt) => opt.id === lang)!

  useEffect(() => {
    const closeOutside = (event: Event) => {
      if (ref.current?.open && event.target instanceof Node && !ref.current.contains(event.target)) {
        ref.current.open = false
      }
    }
    const closeOnEscape = (event: KeyboardEvent) => {
      if (event.key === 'Escape' && ref.current?.open) {
        ref.current.open = false
        ref.current.querySelector('summary')?.focus()
      }
    }
    document.addEventListener('pointerdown', closeOutside)
    document.addEventListener('focusin', closeOutside)
    document.addEventListener('keydown', closeOnEscape)
    return () => {
      document.removeEventListener('pointerdown', closeOutside)
      document.removeEventListener('focusin', closeOutside)
      document.removeEventListener('keydown', closeOnEscape)
    }
  }, [])

  return (
    <details ref={ref} className="relative shrink-0">
      <summary
        aria-label={label}
        title={`${label} · ${current.label}`}
        className="flex h-11 w-11 cursor-pointer list-none items-center justify-center rounded-full border border-line-strong bg-white/95 text-ink-2 transition-colors hover:bg-[#e8f5ee] hover:text-[#1b6b4b] [&::-webkit-details-marker]:hidden"
      >
        <Globe2 size={20} strokeWidth={1.75} aria-hidden="true" />
      </summary>
      <div
        role="group"
        aria-label="언어 선택"
        className="absolute right-0 top-full z-50 mt-2 flex w-40 flex-col gap-1 rounded-2xl border border-line-strong bg-white p-1.5 shadow-lg"
      >
        {LANG_OPTIONS.map((opt) => (
          <button
            key={opt.id}
            type="button"
            aria-pressed={lang === opt.id}
            onClick={() => {
              setLang(opt.id)
              if (ref.current) {
                ref.current.open = false
                ref.current.querySelector('summary')?.focus()
              }
            }}
            className={`flex min-h-10 items-center justify-between rounded-xl px-3 py-2 text-left text-[14px] font-medium transition-colors ${
              lang === opt.id ? 'bg-[#e8f5ee] text-[#1b6b4b]' : 'text-ink-2 hover:bg-sunk'
            }`}
          >
            <span>{opt.label}</span>
            {lang === opt.id && <span aria-hidden="true" className="h-1.5 w-1.5 rounded-full bg-[#1b6b4b]" />}
          </button>
        ))}
      </div>
    </details>
  )
}
