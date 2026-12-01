import { Navigation2, Pause, Play, RotateCcw, RotateCw, X } from 'lucide-react'
import { formatDistance } from '../lib/geo'
import { useLang } from '../lib/i18n'
import { landmarkName } from '../lib/mappedFacilities'
import type { ParkData } from '../lib/parkData'
import { SIM_COPY } from '../lib/simulationCopy'
import { MAP_VIEW_COPY } from '../lib/mapViewCopy'
import type { VirtualOrigin, VirtualWalk } from '../lib/useVirtualWalk'

export function VirtualWalkPanel({ simulation, data, compact = false }: { simulation: VirtualWalk; data: ParkData | null; compact?: boolean }) {
  const { lang } = useLang()
  const t = SIM_COPY[lang]
  const view = MAP_VIEW_COPY[lang]
  const canPlay = Boolean(simulation.trip && simulation.total > 0.01 && !simulation.outside)
  const state = simulation.outside || !simulation.trip ? t.unavailable : simulation.atEnd ? t.arrived : simulation.playing ? t.moving : simulation.meters > 0 ? t.paused : t.ready
  const clock = Math.ceil(Math.max(0, simulation.total - simulation.meters) / 1.25 / simulation.speed)
  const time = `${String(Math.floor(clock / 60)).padStart(2, '0')}:${String(clock % 60).padStart(2, '0')}`
  const speedControl = <label className="inline-flex min-h-11 items-center gap-2 text-[13px] font-medium text-ink-2">
    {t.speed}
    <select aria-label={t.speed} value={simulation.speed} onChange={(event) => simulation.setSpeed(Number(event.target.value))} className="min-h-11 rounded-[8px] border border-line bg-white px-2 text-[14px] text-ink">
      {[1, 10, 30, 60].map((speed) => <option key={speed} value={speed}>{speed}×</option>)}
    </select>
  </label>
  const secondary = 'inline-flex min-h-11 items-center justify-center gap-2 rounded-[8px] border border-line bg-white px-3 py-2 text-[13px] font-medium text-ink hover:bg-sunk disabled:text-ink-3'
  return <section data-virtual-walk={compact ? 'compact' : 'full'} className={`min-w-0 border border-[#e7d9bb] bg-[#fffdf7] ${compact ? 'border-x-0 border-b-0 px-3 py-2' : 'rounded-[14px] p-4'}`} aria-label={t.title}>
    <div className="flex items-center justify-between gap-2">
      <span className="text-[12px] font-semibold leading-relaxed text-[#875313]">{t.badge}</span>
      <button type="button" aria-label={t.exit} title={t.exit} className={`inline-flex min-h-11 shrink-0 items-center justify-center rounded-[8px] hover:bg-[#f3ecdd] ${compact ? 'px-2 text-[12px] font-medium' : 'w-11'}`} onClick={simulation.exit}>{compact ? t.exit : <X size={18} aria-hidden />}</button>
    </div>
    {!compact && <>
      <h3 className="mt-1 text-[18px] font-semibold text-ink">{t.title}</h3>
      <p className="mt-1 text-[13px] leading-relaxed text-ink-2">{t.lead}</p>
      <div className="mt-3 flex flex-wrap items-end justify-between gap-3">
        <label className="block min-w-0 flex-1 text-[13px] font-medium text-ink-2">{t.origin}
          <select aria-label={t.origin} value={simulation.customOrigin ? 'custom' : simulation.originId} onChange={(event) => { if (event.target.value !== 'custom') simulation.chooseOrigin(event.target.value as VirtualOrigin) }} className="mt-1 block min-h-11 w-full rounded-[8px] border border-line bg-white px-3 text-[14px] text-ink">
            {simulation.customOrigin && <option value="custom">{t.customOrigin}</option>}
            {(['kspo', 'peace', 'meeting', 'soma', 'swim'] as const).map((id) => {
              const mark = data?.landmarks.find((item) => item.id === id)
              return <option key={id} value={id}>{mark ? landmarkName(mark, lang) : id}</option>
            })}
          </select>
        </label>
        {speedControl}
      </div>
    </>}
    <div className="mt-3 flex flex-wrap items-center gap-2">
      <button type="button" className="inline-flex min-h-11 items-center justify-center gap-2 rounded-[8px] bg-[#1b6b4b] px-4 py-2 text-[14px] font-semibold text-white hover:bg-[#15583e] disabled:bg-[#dce3df] disabled:text-ink-2" disabled={!canPlay} onClick={simulation.togglePlay}>
        {simulation.playing ? <Pause size={17} aria-hidden /> : <Play size={17} aria-hidden />}
        {simulation.playing ? t.pause : simulation.atEnd ? t.replay : simulation.meters > 0 ? t.resume : t.play}
      </button>
      <button type="button" className={secondary} onClick={simulation.reset}><RotateCcw size={16} aria-hidden />{t.restart}</button>
      {compact && speedControl}
      <span className="ml-auto text-[12px] font-medium text-ink-2" role="status">{state}</span>
    </div>
    <label className="mt-2 block text-[12px] text-ink-2">
      <span className="flex flex-wrap items-center justify-between gap-2"><span>{t.progress} <span className="num font-semibold text-ink">{Math.round(simulation.percent)}%</span></span><span className="num">{simulation.meters < 1 ? '0m' : formatDistance(simulation.meters)} / {formatDistance(simulation.total)}</span></span>
      <input type="range" aria-label={t.progress} min={0} max={100} step={1} value={simulation.percent} disabled={!simulation.trip} onChange={(event) => simulation.seek(Number(event.target.value))} className="block h-8 w-full cursor-pointer accent-[#1b6b4b]" />
    </label>
    <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[#e7dfcf] pt-2">
      <span className="text-[12px] text-ink-2">{view.viewDirection} <span data-virtual-heading className="num font-semibold text-ink">{simulation.facingHeading === null ? '—' : `${Math.round(simulation.facingHeading)}°`}</span></span>
      <div className="flex gap-1">
        <button type="button" className="inline-flex h-11 w-11 items-center justify-center rounded-[8px] hover:bg-[#f3ecdd]" aria-label={view.rotateLeft} title={view.rotateLeft} onClick={() => simulation.rotateHeading(-45)}><RotateCcw size={17} aria-hidden /></button>
        <button type="button" className="inline-flex h-11 w-11 items-center justify-center rounded-[8px] hover:bg-[#f3ecdd]" aria-label={view.alignPath} title={view.alignPath} onClick={simulation.alignHeading}><Navigation2 size={17} aria-hidden /></button>
        <button type="button" className="inline-flex h-11 w-11 items-center justify-center rounded-[8px] hover:bg-[#f3ecdd]" aria-label={view.rotateRight} title={view.rotateRight} onClick={() => simulation.rotateHeading(45)}><RotateCw size={17} aria-hidden /></button>
      </div>
    </div>
    {!compact && <>
      <p className="text-[12px] text-ink-2">{t.timeLeft} <span className="num">{time}</span></p>
      <div className="mt-3 border-t border-[#e7dfcf] pt-3">
        <p className="mb-2 text-[13px] font-semibold text-ink">{t.scenarios}</p>
        <div className="flex flex-wrap gap-2">
          <button type="button" className={secondary} disabled={!simulation.trip || simulation.outside} onClick={simulation.detour}>{t.detour}</button>
          <button type="button" className={`${secondary} ${simulation.inaccurate ? 'ring-2 ring-[#b7791f]' : ''}`} aria-pressed={simulation.inaccurate} onClick={simulation.toggleAccuracy}>{t.accuracy}</button>
          <button type="button" className={`${secondary} ${simulation.outside ? 'ring-2 ring-[#b7791f]' : ''}`} aria-pressed={simulation.outside} onClick={simulation.toggleOutside}>{t.outside}</button>
          {(simulation.outside || simulation.inaccurate) && <button type="button" className={secondary} onClick={simulation.normal}>{t.normal}</button>}
        </div>
        {simulation.event && <p role="status" className="mt-2 text-[13px] leading-relaxed text-ink">{simulation.event === 'detour' ? t.detourDone : t.noDetour}</p>}
      </div>
      <p className="mt-3 text-[12px] leading-relaxed text-ink-2">{t.note}</p>
    </>}
  </section>
}
