import type { TextScale } from '../App'

export function TextSizeControl({ value, onChange }: { value: TextScale; onChange: (scale: TextScale) => void }) {
  return (
    <div
      role="group"
      aria-label="글자 크기 조절"
      className="inline-flex shrink-0 items-center gap-1 rounded-full border border-line-strong bg-white/95 p-1 shadow-sm"
    >
      <button
        type="button"
        onClick={() => onChange(Math.max(0, value - 1) as TextScale)}
        disabled={value === 0}
        aria-label="글자 작게"
        title="글자 작게"
        className="inline-flex h-12 w-12 items-center justify-center rounded-full text-[#1b6b4b] transition-colors hover:bg-[#e8f5ee] disabled:cursor-default disabled:text-ink-3 disabled:hover:bg-transparent"
      >
        <span aria-hidden="true" className="text-[16px] font-semibold leading-none">가</span>
      </button>
      <span aria-hidden="true" className="h-6 w-px bg-line-strong" />
      <button
        type="button"
        onClick={() => onChange(Math.min(3, value + 1) as TextScale)}
        disabled={value === 3}
        aria-label="글자 크게"
        title="글자 크게"
        className="inline-flex h-12 w-12 items-center justify-center rounded-full text-[#1b6b4b] transition-colors hover:bg-[#e8f5ee] disabled:cursor-default disabled:text-ink-3 disabled:hover:bg-transparent"
      >
        <span aria-hidden="true" className="text-[26px] font-semibold leading-none">가</span>
      </button>
    </div>
  )
}
