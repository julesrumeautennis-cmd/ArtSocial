import { useEffect, useLayoutEffect, useMemo, useRef, useState, type KeyboardEvent, type PointerEvent } from 'react'
import { ArrowUpRight, ChevronLeft, ChevronRight } from 'lucide-react'
import type { Artwork, Exhibition } from '../core/types'
import { envelope, maxStoragePitch, railSize, restingYaw, storageScene, storageTilt } from './storageScene'

type Entry = { key: string; artwork: Artwork; exhibition: Exhibition }
type Pose = { yaw: number; pitch: number }
type Gesture = { id: number; index: number; x: number; y: number; left: number; moved: boolean; origin: Pose }
const idle = { yaw: restingYaw, pitch: 0 }
const front = { yaw: 0, pitch: -storageTilt }
const limitedPitch = (angle: number) => Math.max(-maxStoragePitch, Math.min(maxStoragePitch, angle))
const reducedMotion = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches

export default function CollectionRail({ entries, onInspect, returnTo }: {
  entries: Entry[]; onInspect: (key: string) => void; returnTo: string
}) {
  const host = useRef<HTMLDivElement>(null)
  const canvas = useRef<HTMLCanvasElement>(null)
  const port = useRef<HTMLDivElement>(null)
  const buttons = useRef(new Map<number, HTMLButtonElement>())
  const scene = useRef<ReturnType<typeof storageScene> | null>(null)
  const angles = useRef(new Map<number, Pose>())
  const animations = useRef(new Map<number, number>())
  const gesture = useRef<Gesture | null>(null)
  const dragged = useRef(-1)
  const returned = useRef(false)
  const scrollAnchor = useRef({ item: 0, edge: 'start' })
  const oldLayout = useRef<ReturnType<typeof railSize> | undefined>(undefined)
  const [active, setActive] = useState(() => Math.max(0, entries.findIndex(entry => entry.key === returnTo)))
  const [fallback, setFallback] = useState(false)
  const [layout, setLayout] = useState(() => railSize(0, 0, entries.length, 1))
  const [edges, setEdges] = useState({ start: true, end: true })
  const works = useMemo(() => entries.map(entry => entry.artwork), [entries])
  const envelopes = useMemo(() => works.map(envelope), [works])

  const turningSpan = useMemo(() => envelopes.reduce((widest, { pickWidth }) => Math.max(widest, pickWidth), 1), [envelopes])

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
  function syncScroll() {
    const element = port.current
    if (!element) return
    const { scrollLeft, clientWidth, scrollWidth } = element
    scene.current?.scroll(scrollLeft)
    angles.current.forEach((angle, index) => scene.current?.rotate(index, angle.yaw, angle.pitch))
    if (layout.step && !element.contains(document.activeElement)) {
      setActive(old => {
        const center = layout.lead + old * layout.step - scrollLeft
        if (center >= 0 && center <= clientWidth) return old
        return Math.max(0, Math.min(entries.length - 1, Math.round((scrollLeft + clientWidth / 2 - layout.lead) / layout.step)))
      })
    }
    const start = scrollLeft <= 1, end = scrollLeft + clientWidth >= scrollWidth - 1
    if (layout.step) scrollAnchor.current = {
      item: (scrollLeft + clientWidth / 2 - layout.lead) / layout.step,
      edge: start ? 'start' : end ? 'end' : '',
    }
    setEdges(old => old.start === start && old.end === end ? old : { start, end })
  }
  useLayoutEffect(() => {
    const element = host.current!
    const measure = () => setLayout(railSize(element.clientWidth, element.clientHeight, entries.length, turningSpan))
    measure()
    const observer = new ResizeObserver(measure)
    observer.observe(element)
    return () => observer.disconnect()
  }, [entries.length, turningSpan])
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
    const element = port.current!
    if (!returned.current && returnTo) {
      const index = entries.findIndex(entry => entry.key === returnTo)
      if (index >= 0) {
        element.scrollLeft = layout.lead + index * layout.step - layout.width / 2
        buttons.current.get(index)?.focus({ preventScroll: true })
      }
      returned.current = true
    } else if (oldLayout.current && oldLayout.current !== layout) {
      const { item, edge } = scrollAnchor.current
      if (edge === 'end') element.scrollLeft = layout.span - layout.width
      else if (edge === 'start') element.scrollLeft = 0
      else element.scrollLeft = layout.lead + item * layout.step - layout.width / 2
    }
    oldLayout.current = layout
    scene.current?.resize(layout, element.scrollLeft)
    syncScroll()
  }, [layout, entries, returnTo, fallback])
  useEffect(() => {
    const element = port.current!
    let lastStep = -Infinity
    let target = 0
    function wheel(event: WheelEvent) {
      if (event.ctrlKey || event.deltaX || event.shiftKey || !event.deltaY) { lastStep = -Infinity; return }
      const factor = event.deltaMode === 1 ? 16 : event.deltaMode === 2 ? element.clientWidth : 1
      const distance = event.deltaY * factor
      const max = element.scrollWidth - element.clientWidth
      const left = element.scrollLeft
      if (distance > 0 ? left >= max - 1 : left <= 1) return
      event.preventDefault()
      // Preserve continuous trackpad input. Give coarse wheel notches a short native scroll.
      const coarse = event.deltaMode !== 0 || (Math.abs(distance) >= 64 && Number.isInteger(distance))
      if (coarse && !reducedMotion()) {
        const base = event.timeStamp - lastStep < 160 ? target : left
        target = Math.max(0, Math.min(max, base + distance))
        lastStep = event.timeStamp
        element.scrollTo({ left: target, behavior: 'smooth' })
      } else {
        lastStep = -Infinity
        element.scrollLeft = left + distance
      }
    }
    element.addEventListener('wheel', wheel, { passive: false })
    return () => { element.removeEventListener('wheel', wheel); animations.current.forEach(cancelAnimationFrame) }
  }, [])

  function pointerDown(event: PointerEvent<HTMLDivElement>) {
    if (event.button !== 0 || !event.isPrimary) return
    const button = (event.target as HTMLElement).closest<HTMLButtonElement>('[data-work-index]')
    const index = button ? Number(button.dataset.workIndex) : -1
    dragged.current = -1
    if (event.pointerType === 'touch') {
      for (const previous of angles.current.keys()) if (previous !== index) turnTo(previous, idle)
    }
    // The browser supplies the floor's touch scrolling and momentum.
    if (index < 0 && (event.pointerType === 'touch' || layout.span <= layout.width + 1)) return
    if (event.clientY >= event.currentTarget.getBoundingClientRect().top + event.currentTarget.clientHeight) return
    gesture.current = { id: event.pointerId, index, x: event.clientX, y: event.clientY, left: event.currentTarget.scrollLeft,
      moved: false, origin: angles.current.get(index) || idle }
    const target = button || event.currentTarget
    target.setPointerCapture(event.pointerId)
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
    if (drag.index < 0) event.currentTarget.scrollLeft = drag.left - dx
    else apply(drag.index, { yaw: drag.origin.yaw + dx * .013, pitch: limitedPitch(drag.origin.pitch + dy * .009) })
  }
  function pointerEnd(event: PointerEvent<HTMLDivElement>) {
    const drag = gesture.current
    if (!drag || drag.id !== event.pointerId) return
    gesture.current = null
    delete event.currentTarget.dataset.dragging
    if (drag.index < 0 || !drag.moved) return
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
    const moves: Record<string, number> = { ArrowRight: index + 1, ArrowLeft: index - 1, Home: 0, End: entries.length - 1 }
    if (!(event.key in moves)) return
    event.preventDefault()
    const next = Math.max(0, Math.min(entries.length - 1, moves[event.key]))
    buttons.current.get(next)?.focus({ preventScroll: true })
    const element = port.current!
    const left = layout.lead + next * layout.step - layout.width / 2
    const jump = Math.abs(left - element.scrollLeft) > layout.width * 2
    element.scrollTo({ left, behavior: jump || reducedMotion() ? 'instant' : 'smooth' })
  }
  const scrollable = layout.span > layout.width + 1
  const browse = (direction: number) => port.current?.scrollBy({ left: layout.step * direction, behavior: reducedMotion() ? 'instant' : 'smooth' })
  return <div ref={host} className={'as-collection-scene' + (fallback ? ' as-collection-flat' : '')}>
    <div className="as-rail-stage" role="group" aria-label="Artwork collection" data-collection-renderer={fallback ? '2d' : 'webgl'}
      aria-description="Left and right arrows browse. Shift and arrow keys rotate. Enter opens the artwork.">
      {!fallback && <canvas ref={canvas} aria-hidden="true" />}
      <div ref={port} className="as-collection-picks" data-scrollable={scrollable}
        onScroll={syncScroll} onPointerDown={pointerDown} onPointerMove={pointerMove} onPointerUp={pointerEnd}
        onPointerCancel={pointerEnd} onLostPointerCapture={pointerEnd}>
        <div className="as-storage-track" style={{ width: layout.span }}>
          {entries.map(({ key, artwork, exhibition }, index) => {
            const { w, h, d, bottom, pickWidth, pickTop, pickBase } = envelopes[index]
            const width = Math.max(36, pickWidth * layout.unit)
            const height = Math.max(36, (pickTop - pickBase) * layout.unit)
            const top = layout.baseline - (pickTop + pickBase) * layout.unit / 2 - height / 2
            const facing = artwork.medium === 'sculpture' ? { yaw: 0, pitch: 0 } : front
            const captionTop = layout.baseline - top + Math.max(16, layout.unit * .15) + d * layout.unit * .10
            return <button key={key} data-work-index={index} tabIndex={index === active ? 0 : -1}
              style={{ left: layout.lead + index * layout.step, top, width, height }}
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
                  top: layout.baseline - top - ((bottom + h / 2) * Math.cos(storageTilt) + h / 2) * layout.unit,
                }}><img loading="lazy" draggable={false} src={artwork.image || artwork.views?.[0]} alt="" /></span>}
              <span className="as-storage-caption" style={{ maxWidth: layout.step * .86, top: captionTop }}>{artwork.title || 'Untitled artwork'} <ArrowUpRight size={13} />
                {artwork.medium === 'sculpture' && <small className="as-rail-study">{fallback ? 'Photographic view' : artwork.model ? 'GLB attached' : 'Photo-based study'}</small>}
              </span>
            </button>
          })}
        </div>
      </div>
    </div>
    <div className="as-rail-tools">
      <p className="as-rail-hint"><span className="as-mouse-hint">{scrollable && 'Scroll to browse. '}Drag a work to rotate. Click to inspect.</span>
        <span className="as-touch-hint">{scrollable && 'Swipe the floor to browse. '}Drag a work to rotate. Tap to inspect.</span>
        <span className="as-key-hint">{entries.length > 1 && 'Left/right to browse. '}Shift + arrows to rotate. Enter to inspect.</span></p>
      {scrollable && <div className="as-rail-nav">
        <button className="as-icon" disabled={edges.start} aria-label="Scroll left" onClick={() => browse(-1)}><ChevronLeft size={19} /></button>
        <button className="as-icon" disabled={edges.end} aria-label="Scroll right" onClick={() => browse(1)}><ChevronRight size={19} /></button>
      </div>}
    </div>
  </div>
}
