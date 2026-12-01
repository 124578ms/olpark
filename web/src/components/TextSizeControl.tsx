import type { TextScale } from '../App'
import { useLang } from '../lib/i18n'

const GLYPHS = {
  ko: '가',
  en: 'A',
  ja: 'あ',
  zh: '字',
} as const

const COPY = {
  ko: {
    group: '글자 크기 조절',
    smaller: '글자 작게',
    larger: '글자 크게',
    step: (n: number) => `글자 크기 ${n}/4단계`,
  },
  en: {
    group: 'Text size control',
    smaller: 'Smaller text',
    larger: 'Larger text',
    step: (n: number) => `Text size step ${n} of 4`,
  },
  ja: {
    group: '文字サイズ調整',
    smaller: '文字を小さく',
    larger: '文字を大きく',
    step: (n: number) => `文字サイズ ${n}/4段階`,
  },
  zh: {
    group: '字体大小调节',
    smaller: '缩小字体',
    larger: '放大字体',
    step: (n: number) => `字体大小第 ${n}/4 档`,
  },
} as const

export function TextSizeControl({ value, onChange }: { value: TextScale; onChange: (scale: TextScale) => void }) {
  const { lang } = useLang()
  const glyph = GLYPHS[lang]
  const c = COPY[lang]

  return (
    <div
      role="group"
      aria-label={`${c.group} (${c.step(value + 1)})`}
      className="inline-flex shrink-0 items-center gap-0.5 rounded-full border border-line-strong bg-white/95 p-1 shadow-sm"
    >
      <button
        type="button"
        onClick={() => onChange(Math.max(0, value - 1) as TextScale)}
        disabled={value === 0}
        aria-label={c.smaller}
        title={c.smaller}
        className="inline-flex h-10 w-10 items-center justify-center rounded-full text-[#1b6b4b] transition-colors hover:bg-[#e8f5ee] disabled:cursor-default disabled:text-ink-3 disabled:hover:bg-transparent sm:h-11 sm:w-11"
      >
        <span aria-hidden="true" className="text-[15px] font-semibold leading-none">{glyph}</span>
      </button>

      <span
        data-text-scale-dots=""
        aria-label={c.step(value + 1)}
        title={c.step(value + 1)}
        className="flex items-center gap-1 px-1"
      >
        {([0, 1, 2, 3] as TextScale[]).map((step) => (
          <span
            key={step}
            aria-hidden="true"
            className={`h-1.5 w-1.5 rounded-full transition-colors ${
              step <= value ? 'bg-[#1b6b4b]' : 'bg-[#d1d6db]'
            }`}
          />
        ))}
      </span>

      <button
        type="button"
        onClick={() => onChange(Math.min(3, value + 1) as TextScale)}
        disabled={value === 3}
        aria-label={c.larger}
        title={c.larger}
        className="inline-flex h-10 w-10 items-center justify-center rounded-full text-[#1b6b4b] transition-colors hover:bg-[#e8f5ee] disabled:cursor-default disabled:text-ink-3 disabled:hover:bg-transparent sm:h-11 sm:w-11"
      >
        <span aria-hidden="true" className="text-[24px] font-semibold leading-none">{glyph}</span>
      </button>
    </div>
  )
}
