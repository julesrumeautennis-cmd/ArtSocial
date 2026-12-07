import { useEffect, useLayoutEffect, useMemo, useRef, useState, type KeyboardEvent, type PointerEvent } from 'react'
import { ArrowUpRight } from 'lucide-react'
import type { Artwork, Exhibition } from '../core/types'
import { envelope, maxStoragePitch, collectionSize, restingYaw, storageScene, storageTilt } from './storageScene'

type Entry = { key: string; artwork: Artwork; exhibition: Exhibition }
type Pose = { yaw: number; pitch: number }
type Gesture = { id: number; index: number; x: number; y: number; moved: boolean; origin: Pose }
const idle = { yaw: restingYaw, pitch: 0 }
const front = { yaw: 0, pitch: -storageTilt }
const limitedPitch = (angle: number) => Math.max(-maxStoragePitch, Math.min(maxStoragePitch, angle))
const reducedMotion = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches

export default function CollectionGrid({ entries, onInspect, returnTo }: {
  entries: Entry[]; onInspect: (key: string) => void; returnTo: string
}) {
  const host = useRef<HTMLDivElement>(null)
  const canvas = useRef<HTMLCanvasElement>(null)
  const buttons = useRef(new Map<number, HTMLButtonElement>())
  const scene = useRef<ReturnType<typeof storageScene> | null>(null)
  const angles = useRef(new Map<number, Pose>())
  const animations = useRef(new Map<number, number>())
  const gesture = useRef<Gesture | null>(null)
  const dragged = useRef(-1)
  const returned = useRef(false)
  const [active, setActive] = useState(() => Math.max(0, entries.findIndex(entry => entry.key === returnTo)))
  const [fallback, setFallback] = useState(false)
  const [viewport, setViewport] = useState({ width: 0, height: 0 })
  const works = useMemo(() => entries.map(entry => entry.artwork), [entries])
  const envelopes = useMemo(() => works.map(envelope), [works])
  const layout = useMemo(() => {
    const widest = envelopes.reduce((max, e) => Math.max(max, e.pickWidth), 1)
    const tallest = envelopes.reduce((max, e) => Math.max(max, e.pickTop), 1)
    return collectionSize(viewport.width, viewport.height, entries.length, widest, tallest)
  }, [viewport, envelopes, entries.length])

  function apply(index: number, pose: Pose) {
    if (pose === idle) angles.current.delete(index)
    else angles.current.set(index, pose)
    const button = buttons.current.get(index)
    button?.style.setProperty('--yaw', pose.yaw + 'rad')
    button?.style.setProperty('--pitch', pose.pitch + 'rad')
    scene.current?.rotate(index, pose.yaw, pose.pitch)
  }
  function stopTurn(index: number) {
    cancelAnimationFrame(animations.current.get(index) || 0)
    animations.current.delete(index)
  }
  function turnTo(index: number, target: Pose) {
    stopTurn(index)
    const from = angles.current.get(index) || idle
    if (reducedMotion() || from === target) { apply(index, target); return }
    const start = performance.now()
    const delta = Math.atan2(Math.sin(target.yaw - from.yaw), Math.cos(target.yaw - from.yaw))
    function tick(now: number) {
      const t = Math.min(1, (now - start) / 230)
      if (t >= 1 || reducedMotion()) { animations.current.delete(index); apply(index, target); return }
      const mix = 1 - (1 - t) ** 3
      apply(index, { yaw: from.yaw + delta * mix, pitch: from.pitch + (target.pitch - from.pitch) * mix })
      animations.current.set(index, requestAnimationFrame(tick))
    }
    animations.current.set(index, requestAnimationFrame(tick))
  }
  useLayoutEffect(() => {
    const element = host.current!
    const measure = () => {
      const width = element.clientWidth, height = window.innerHeight
      setViewport(old => old.width === width && old.height === height ? old : { width, height })
    }
    measure()
    const observer = new ResizeObserver(measure)
    observer.observe(element)
    window.addEventListener('resize', measure)
    return () => { observer.disconnect(); window.removeEventListener('resize', measure) }
  }, [])
  useLayoutEffect(() => {
    const element = canvas.current
    if (!element || fallback) return
    function lost(event: Event) { event.preventDefault(); setFallback(true) }
    element.addEventListener('webglcontextlost', lost)
    try { scene.current = storageScene(element, works) } catch { setFallback(true) }
    return () => { element.removeEventListener('webglcontextlost', lost); scene.current?.dispose(); scene.current = null }
  }, [works, fallback])
  useLayoutEffect(() => {
    if (!layout.width) return
    const element = host.current!
    if (!returned.current && returnTo) {
      const index = entries.findIndex(entry => entry.key === returnTo)
      const button = buttons.current.get(index)
      button?.focus({ preventScroll: true })
      button?.scrollIntoView({ block: 'nearest' })
      returned.current = true
    }
    if (!scene.current) return
    // The sticky canvas follows native document scrolling and never grows beyond the viewport.
    const offset = () => Math.min(layout.height - layout.canvasHeight, Math.max(0, -element.getBoundingClientRect().top))
    scene.current.resize(layout, offset())
    angles.current.forEach((pose, index) => scene.current?.rotate(index, pose.yaw, pose.pitch))
    const scroll = () => scene.current?.scroll(offset())
    window.addEventListener('scroll', scroll, { passive: true })
    return () => window.removeEventListener('scroll', scroll)
  }, [layout, entries, returnTo, fallback])
  useEffect(() => () => { animations.current.forEach(cancelAnimationFrame) }, [])

  function pointerDown(event: PointerEvent<HTMLDivElement>) {
    if (event.button !== 0 || !event.isPrimary) return
    const button = (event.target as HTMLElement).closest<HTMLButtonElement>('[data-work-index]')
    if (!button) return
    const index = Number(button.dataset.workIndex)
    dragged.current = -1
    if (event.pointerType === 'touch') {
      for (const previous of angles.current.keys()) if (previous !== index) turnTo(previous, idle)
    }
    gesture.current = { id: event.pointerId, index, x: event.clientX, y: event.clientY,
      moved: false, origin: angles.current.get(index) || idle }
    button.setPointerCapture(event.pointerId)
  }
  function pointerMove(event: PointerEvent<HTMLDivElement>) {
    const drag = gesture.current
    if (!drag || drag.id !== event.pointerId) return
    const dx = event.clientX - drag.x, dy = event.clientY - drag.y
    if (!drag.moved) {
      if (Math.hypot(dx, dy) < (event.pointerType === 'touch' ? 9 : 5)) return
      drag.moved = true
      dragged.current = drag.index
      event.currentTarget.dataset.dragging = 'true'
      stopTurn(drag.index)
      drag.origin = angles.current.get(drag.index) || idle
    }
    apply(drag.index, { yaw: drag.origin.yaw + dx * .013, pitch: limitedPitch(drag.origin.pitch + dy * .009) })
  }
  function pointerEnd(event: PointerEvent<HTMLDivElement>) {
    const drag = gesture.current
    if (!drag || drag.id !== event.pointerId) return
    gesture.current = null
    delete event.currentTarget.dataset.dragging
    if (!drag.moved || (event.pointerType === 'touch' && event.type !== 'pointercancel')) return
    const button = buttons.current.get(drag.index)
    if (!button || button.matches(':focus-visible')) return
    const box = button.getBoundingClientRect()
    if (event.type === 'pointercancel' || event.clientX < box.left || event.clientX > box.right ||
      event.clientY < box.top || event.clientY > box.bottom) turnTo(drag.index, idle)
  }
  function navigate(event: KeyboardEvent<HTMLButtonElement>, index: number) {
    if (event.ctrlKey || event.metaKey || event.altKey) return
    if (event.shiftKey && ['ArrowLeft', 'ArrowRight', 'ArrowDown', 'ArrowUp'].includes(event.key)) {
      event.preventDefault()
      stopTurn(index)
      const { yaw, pitch } = angles.current.get(index) || front
      const dx = Number(event.key === 'ArrowRight') - Number(event.key === 'ArrowLeft')
      const dy = Number(event.key === 'ArrowDown') - Number(event.key === 'ArrowUp')
      apply(index, { yaw: yaw + dx * Math.PI / 12, pitch: limitedPitch(pitch + dy * .14) })
      return
    }
    const moves: Record<string, number> = { ArrowRight: index + 1, ArrowLeft: index - 1,
      ArrowDown: index + layout.columns, ArrowUp: index - layout.columns, Home: 0, End: entries.length - 1 }
    if (!(event.key in moves)) return
    event.preventDefault()
    const next = Math.max(0, Math.min(entries.length - 1, moves[event.key]))
    const button = buttons.current.get(next)
    button?.focus({ preventScroll: true })
    button?.scrollIntoView({ block: 'nearest' })
  }
  return <div className={'as-collection-scene' + (fallback ? ' as-collection-flat' : '')}>
    <p className="as-collection-hint"><span className="as-mouse-hint">Drag a work to rotate. Click to inspect.</span>
      <span className="as-touch-hint">Drag sideways to rotate. Tap to inspect.</span>
      <span className="as-key-hint">Arrows to browse. Shift + arrows to rotate. Enter to inspect.</span></p>
    <div ref={host} className="as-collection-stage" role="group" aria-label="Artwork collection" data-collection-renderer={fallback ? '2d' : 'webgl'}
      aria-description="Arrow keys browse. Shift and arrow keys rotate. Enter opens the artwork." style={{ height: layout.height }}
      onPointerDown={pointerDown} onPointerMove={pointerMove} onPointerUp={pointerEnd}
      onPointerCancel={pointerEnd} onLostPointerCapture={pointerEnd}>
      {!fallback && <div className="as-collection-viewport"><canvas ref={canvas} aria-hidden="true" style={{ height: layout.canvasHeight }} /></div>}
      {entries.map(({ key, artwork, exhibition }, index) => {
        const { w, h, d, bottom, pickWidth, pickTop, pickBase } = envelopes[index]
        const width = Math.max(36, pickWidth * layout.unit)
        const height = Math.max(36, (pickTop - pickBase) * layout.unit)
        const baseline = Math.floor(index / layout.columns) * layout.rowHeight + layout.baseline
        const top = baseline - (pickTop + pickBase) * layout.unit / 2 - height / 2
        const facing = artwork.medium === 'sculpture' ? { yaw: 0, pitch: 0 } : front
        const captionTop = baseline - top + Math.max(16, layout.unit * .15) + d * layout.unit * .10
        return <button key={key} data-work-index={index} tabIndex={index === active ? 0 : -1}
          style={{ left: layout.firstX + (index % layout.columns) * layout.cellWidth, top, width, height }}
          ref={el => { if (el) buttons.current.set(index, el); else buttons.current.delete(index) }}
          aria-label={'Inspect ' + (artwork.title || 'Untitled artwork') + ' from ' + (exhibition.title || 'Untitled exhibition')}
          onPointerEnter={e => { if (e.pointerType !== 'touch' && !gesture.current) turnTo(index, facing) }}
          onPointerLeave={e => { if (e.pointerType !== 'touch' && !gesture.current && !e.currentTarget.matches(':focus-visible')) turnTo(index, idle) }}
          onFocus={() => { setActive(index); turnTo(index, facing) }}
          onBlur={e => { if (!e.currentTarget.matches(':hover')) turnTo(index, idle) }}
          onKeyDown={event => navigate(event, index)}
          onClick={e => { if (!e.detail || dragged.current !== index) onInspect(key); dragged.current = -1 }}>
          {fallback && <span aria-hidden="true" className="as-flat-mount" style={{
              width: w * layout.unit, height: h * layout.unit,
              left: (width - w * layout.unit) / 2,
              top: baseline - top - ((bottom + h / 2) * Math.cos(storageTilt) + h / 2) * layout.unit,
            }}><img loading="lazy" draggable={false} src={artwork.image || artwork.views?.[0]} alt="" /></span>}
          <span className="as-storage-caption" style={{ maxWidth: layout.cellWidth * .92, top: captionTop }}>{artwork.title || 'Untitled artwork'} <ArrowUpRight size={13} />
            {artwork.medium === 'sculpture' && <small className="as-collection-study">{fallback ? 'Photographic view' : artwork.model ? 'GLB attached' : 'Photo-based study'}</small>}
          </span>
        </button>
      })}
    </div>
  </div>
}
