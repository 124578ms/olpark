import { useEffect, useId, useLayoutEffect, useRef, useState, type ReactNode } from 'react'
import { Crosshair, LocateFixed, Maximize2, Minus, Plus, X } from 'lucide-react'
import { useLang } from '../lib/i18n'

type Point = { x: number; y: number }
const MAP_WIDTH = 1100
const MAP_HEIGHT = 780
const COPY = {
  ko: { title: '공원 약도', zoomIn: '지도 확대', zoomOut: '지도 축소', fit: '전체', fitLabel: '공원 전체 보기', target: '선택한 목적지로 이동', location: '내 위치로 이동', expand: '지도 크게 보기', close: '지도 닫기', hint: '밀어서 이동 · +로 확대', region: '확대 가능한 공원 약도' },
  en: { title: 'Park guide map', zoomIn: 'Zoom in', zoomOut: 'Zoom out', fit: 'All', fitLabel: 'View whole park', target: 'Center on destination', location: 'Center on my location', expand: 'Expand map', close: 'Close map', hint: 'Drag to move · + to zoom', region: 'Zoomable park guide map' },
  ja: { title: '公園案内図', zoomIn: '拡大', zoomOut: '縮小', fit: '全体', fitLabel: '公園全体を表示', target: '目的地を表示', location: '現在地を表示', expand: '地図を大きく表示', close: '地図を閉じる', hint: 'スワイプで移動 · +で拡大', region: '拡大できる公園案内図' },
  zh: { title: '公园示意图', zoomIn: '放大', zoomOut: '缩小', fit: '全图', fitLabel: '显示整个公园', target: '移至目的地', location: '移至我的位置', expand: '展开地图', close: '关闭地图', hint: '滑动移动 · +放大', region: '可缩放的公园示意图' },
}

function ScrollableMap({ children, focusPoint, focusKey, userPoint, expanded = false, onExpand }: {
  children: ReactNode
  focusPoint: Point
  focusKey: string
  userPoint: Point | null
  expanded?: boolean
  onExpand?: () => void
}) {
  const { lang } = useLang()
  const copy = COPY[lang]
  const viewportRef = useRef<HTMLDivElement>(null)
  const dragRef = useRef<{ x: number; y: number; left: number; top: number } | null>(null)
  const focusRef = useRef(focusPoint)
  focusRef.current = focusPoint
  const [viewportWidth, setViewportWidth] = useState(0)
  const [viewportHeight, setViewportHeight] = useState(0)
  const [zoom, setZoom] = useState(1)
  const [fit, setFit] = useState(false)
  // Keep labels readable on phones instead of shrinking a 1100px drawing to 300px.
  const canvasWidth = fit ? Math.min(viewportWidth, viewportHeight * MAP_WIDTH / MAP_HEIGHT) : Math.max(880, viewportWidth) * zoom
  const scale = canvasWidth / MAP_WIDTH

  const centerOn = (point: Point) => {
    const viewport = viewportRef.current
    if (!viewport) return
    viewport.scrollTo({ left: point.x * scale - viewport.clientWidth / 2, top: point.y * scale - viewport.clientHeight / 2, behavior: 'instant' })
  }

  useLayoutEffect(() => {
    const viewport = viewportRef.current
    if (!viewport) return
    const measure = () => {
      setViewportWidth(viewport.clientWidth)
      setViewportHeight(viewport.clientHeight)
    }
    measure()
    const observer = new ResizeObserver(measure)
    observer.observe(viewport)
    return () => observer.disconnect()
  }, [])

  useLayoutEffect(() => {
    const viewport = viewportRef.current
    if (!viewport || !viewportWidth) return
    const point = fit ? { x: MAP_WIDTH / 2, y: MAP_HEIGHT / 2 } : focusRef.current
    viewport.scrollTo({ left: point.x * scale - viewport.clientWidth / 2, top: point.y * scale - viewport.clientHeight / 2, behavior: 'instant' })
  }, [focusKey, scale, fit, viewportWidth])

  const control = 'inline-flex h-11 min-w-11 shrink-0 items-center justify-center rounded-[8px] text-ink transition-colors hover:bg-sunk disabled:cursor-default disabled:text-ink-3 disabled:hover:bg-transparent'
  return (
    <div className={`park-map-shell ${expanded ? 'park-map-expanded' : ''}`}>
      <div className="flex flex-wrap items-center justify-between gap-x-1 border-b border-line bg-white px-1 py-1" role="group" aria-label={copy.title}>
        <div className="flex items-center">
          <button type="button" className={control} aria-label={copy.zoomOut} title={copy.zoomOut} disabled={fit} onClick={() => { if (zoom <= 1) setFit(true); else setZoom((value) => Math.max(1, value - 0.25)) }}><Minus size={18} aria-hidden /></button>
          <button type="button" className={control} aria-label={copy.zoomIn} title={copy.zoomIn} disabled={!fit && zoom >= 2} onClick={() => { setFit(false); setZoom((value) => fit ? 1 : Math.min(2, value + 0.25)) }}><Plus size={18} aria-hidden /></button>
          <button type="button" className={`${control} px-2 text-[13px] font-semibold`} aria-label={copy.fitLabel} aria-pressed={fit} onClick={() => setFit(true)}>{copy.fit}</button>
        </div>
        <div className="flex items-center">
          <button type="button" className={control} aria-label={copy.target} title={copy.target} onClick={() => { if (fit) setFit(false); else centerOn(focusPoint) }}><Crosshair size={19} aria-hidden /></button>
          <button type="button" className={control} aria-label={copy.location} title={copy.location} disabled={!userPoint} onClick={() => userPoint && centerOn(userPoint)}><LocateFixed size={19} aria-hidden /></button>
          {onExpand && <button type="button" className={control} aria-label={copy.expand} title={copy.expand} onClick={onExpand}><Maximize2 size={18} aria-hidden /></button>}
        </div>
      </div>
      <div
        ref={viewportRef}
        className="park-map-scroller"
        role="region"
        aria-label={copy.region}
        tabIndex={0}
        onKeyDown={(event) => {
          if (event.target !== event.currentTarget) return
          const delta: Record<string, [number, number]> = { ArrowLeft: [-80, 0], ArrowRight: [80, 0], ArrowUp: [0, -80], ArrowDown: [0, 80] }
          const move = delta[event.key]
          if (!move) return
          event.preventDefault()
          event.currentTarget.scrollBy({ left: move[0], top: move[1], behavior: 'instant' })
        }}
        onPointerDown={(event) => {
          if (event.pointerType !== 'mouse' || event.button !== 0 || (event.target as Element).closest('button')) return
          dragRef.current = { x: event.clientX, y: event.clientY, left: event.currentTarget.scrollLeft, top: event.currentTarget.scrollTop }
          event.currentTarget.setPointerCapture(event.pointerId)
        }}
        onPointerMove={(event) => {
          const drag = dragRef.current
          if (!drag) return
          event.currentTarget.scrollLeft = drag.left + drag.x - event.clientX
          event.currentTarget.scrollTop = drag.top + drag.y - event.clientY
        }}
        onPointerUp={() => { dragRef.current = null }}
        onPointerCancel={() => { dragRef.current = null }}
      >
        <div className="relative mx-auto select-none" style={{ width: canvasWidth || 880, height: (canvasWidth || 880) * MAP_HEIGHT / MAP_WIDTH }}>
          {children}
        </div>
      </div>
      <p className="border-t border-line bg-white px-3 py-2 text-[12px] text-ink-2">{copy.title}<span aria-hidden> · </span>{copy.hint}</p>
    </div>
  )
}

export function ParkMapViewport({ children, focusPoint, focusKey, userPoint }: {
  children: ReactNode
  focusPoint: Point
  focusKey: string
  userPoint: Point | null
}) {
  const { lang } = useLang()
  const copy = COPY[lang]
  const dialogRef = useRef<HTMLDialogElement>(null)
  const titleId = useId()
  const [expanded, setExpanded] = useState(false)
  useEffect(() => {
    if (!expanded) return
    const dialog = dialogRef.current
    if (!dialog) return
    const previousOverflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    dialog.showModal()
    return () => {
      dialog.close()
      document.body.style.overflow = previousOverflow
    }
  }, [expanded])
  const props = { children, focusPoint, focusKey, userPoint }
  return (
    <>
      <ScrollableMap {...props} onExpand={() => setExpanded(true)} />
      <dialog ref={dialogRef} className="park-map-dialog" aria-labelledby={titleId} onClose={() => setExpanded(false)}>
        {expanded && <div className="flex h-full min-h-0 flex-col">
          <div className="flex shrink-0 items-center justify-between border-b border-line bg-white px-4 py-2">
            <h2 id={titleId} className="text-[18px] font-bold text-ink">{copy.title}</h2>
            <button type="button" autoFocus aria-label={copy.close} className="inline-flex h-11 w-11 items-center justify-center rounded-[8px] hover:bg-sunk" onClick={() => setExpanded(false)}><X size={22} aria-hidden /></button>
          </div>
          <ScrollableMap {...props} expanded />
        </div>}
      </dialog>
    </>
  )
}
