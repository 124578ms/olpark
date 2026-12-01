import { LANG_OPTIONS, useLang } from '../lib/i18n'

export function LanguageSelector() {
  const { lang, setLang } = useLang()

  return (
    <div
      role="group"
      aria-label="언어 선택"
      className="inline-flex max-w-full flex-wrap items-center justify-center gap-1 rounded-2xl border border-line-strong bg-white/95 p-1 sm:rounded-full"
    >
      {LANG_OPTIONS.map((opt) => (
        <button
          key={opt.id}
          type="button"
          onClick={() => setLang(opt.id)}
          aria-pressed={lang === opt.id}
          className={`min-h-10 whitespace-nowrap rounded-full px-3 py-2 text-[13px] font-semibold transition-colors sm:text-[14px] ${
            lang === opt.id ? 'bg-[#1b6b4b] text-white' : 'text-ink-2 hover:bg-[#e8f5ee] hover:text-[#1b6b4b]'
          }`}
        >
          {opt.label}
        </button>
      ))}
    </div>
  )
}
