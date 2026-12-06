import { formatCentimetres } from '../core/artwork-size'
import { placementSize, surfaceSize, validatePlacement } from '../core/layout'
import { ITEM_MIME, type GalleryProps, type Placement, type Surface } from '../core/types'
import { dropPreview, hidePreview, showPreview } from './dropPreview'

type Point = [number, number]
interface Viewport {
  left: number
  top: number
  width: number
  height: number
}
interface InstallationView {
  element: HTMLElement
  overlay: HTMLElement
  surface: Surface
  latest: () => GalleryProps
  viewport: () => Viewport
  pointAt: (x: number, y: number) => Point
  position: (placement: Placement, x: number, y: number) => void
}
interface Grip {
  id: number
  start: Point
  screen: Point
  item?: Placement
  draw: boolean
  moved: boolean
}

// The WebGL elevation and the accessible flat elevation share pointer capture,
// grip offset, placement validation and cancellation. Only projection differs.
export function installationGestures(view: InstallationView) {
  const { element, overlay, surface, latest } = view
  const controller = new AbortController()
  const { signal } = controller
  const bounds = surfaceSize(surface)
  let grip: Grip | undefined

  function inside([x, y]: Point) {
    return x >= 0 && x <= bounds.width && y >= 0 && y <= bounds.height
  }
  function itemAt([x, y]: Point) {
    const props = latest()
    return props.placements.findLast(p => {
      if (p.surface !== surface) return false
      const size = placementSize(p, props.artworks)
      return Math.abs(x - p.x) <= size.width / 2 && Math.abs(y - p.y) <= size.height / 2
    })
  }
  function screen([x, y]: Point): Point {
    const r = view.viewport()
    const host = element.getBoundingClientRect()
    const v = y / bounds.height
    return [r.left - host.left + r.width * x / bounds.width,
      r.top - host.top + r.height * (surface === 'floor' ? v : 1 - v)]
  }
  function previewAt(candidate: NonNullable<ReturnType<typeof dropPreview>>, center: Point) {
    const r = view.viewport()
    const [x, y] = screen(center)
    showPreview(overlay, candidate, x, y, r.width / bounds.width, r.height / bounds.height)
  }
  function proposed(gesture: Grip, point: Point): Placement {
    const original = gesture.item!
    return { ...original, x: original.x + point[0] - gesture.start[0], y: original.y + point[1] - gesture.start[1] }
  }
  function cancel() {
    const previous = grip
    grip = undefined
    if (previous?.item && previous.moved) view.position(previous.item, previous.item.x, previous.item.y)
    if (previous && element.hasPointerCapture(previous.id)) element.releasePointerCapture(previous.id)
    hidePreview(overlay)
    element.style.cursor = latest().drawLabel ? 'crosshair' : 'default'
  }
  element.addEventListener('pointerdown', e => {
    if (grip || e.button !== 0) return
    const start = view.pointAt(e.clientX, e.clientY)
    if (!inside(start)) return
    e.preventDefault()
    element.focus({ preventScroll: true })
    const draw = !!latest().drawLabel
    const item = draw ? undefined : itemAt(start)
    grip = { id: e.pointerId, start, screen: [e.clientX, e.clientY], item, draw, moved: false }
    element.setPointerCapture(e.pointerId)
    if (item) { element.style.cursor = 'grabbing'; latest().onPick?.(item.artworkId || item.id) }
  }, { signal })
  element.addEventListener('pointermove', e => {
    const point = view.pointAt(e.clientX, e.clientY)
    if (!grip) {
      element.style.cursor = latest().drawLabel ? 'crosshair' : itemAt(point) ? 'grab' : 'default'
      return
    }
    if (grip.id !== e.pointerId) return
    grip.moved ||= Math.hypot(e.clientX - grip.screen[0], e.clientY - grip.screen[1]) > 4
    if (!grip.moved) return
    if (grip.draw) {
      const [x, y] = screen(grip.start), [ex, ey] = screen(point)
      Object.assign(overlay.style, { display: 'block', left: Math.min(x, ex) + 'px', top: Math.min(y, ey) + 'px',
        width: Math.abs(ex - x) + 'px', height: Math.abs(ey - y) + 'px' })
    } else if (grip.item) {
      const props = latest(), p = proposed(grip, point)
      const size = placementSize(p, props.artworks)
      const issue = validatePlacement(p, props.artworks, props.placements, props.roomVersion)
      view.position(grip.item, p.x, p.y)
      previewAt({ ...size, issue, caption: issue || formatCentimetres(p.x) + ', ' + formatCentimetres(p.y) + ' cm' }, [p.x, p.y])
    }
  }, { signal })
  element.addEventListener('pointerup', e => {
    if (grip?.id !== e.pointerId) return
    const gesture = grip, point = view.pointAt(e.clientX, e.clientY), props = latest()
    cancel()
    if (gesture.draw) {
      if (gesture.moved && inside(point)) props.onDrawLabel?.(surface, gesture.start, point)
    } else if (gesture.item && gesture.moved) {
      const candidate = proposed(gesture, point)
      const original = props.placements.find(p => p.id === candidate.id)
      if (original && original.surface === surface && original.x === gesture.item.x && original.y === gesture.item.y &&
          !validatePlacement(candidate, props.artworks, props.placements, props.roomVersion)) {
        props.onPlace?.(surface, candidate.x, candidate.y, candidate.id)
      }
    } else if (!gesture.item && !gesture.moved && inside(point)) props.onPlace?.(surface, ...point)
  }, { signal })
  element.addEventListener('pointercancel', e => { if (grip?.id === e.pointerId) cancel() }, { signal })
  element.addEventListener('lostpointercapture', e => { if (grip?.id === e.pointerId) cancel() }, { signal })
  element.addEventListener('keydown', e => { if (e.key === 'Escape' && grip) { e.preventDefault(); cancel() } }, { signal })
  window.addEventListener('blur', cancel, { signal })
  element.addEventListener('dragover', e => {
    if (!e.dataTransfer?.types.includes(ITEM_MIME)) return
    e.preventDefault()
    e.dataTransfer.dropEffect = 'move'
    const point = view.pointAt(e.clientX, e.clientY)
    const preview = dropPreview(latest(), e.dataTransfer, surface, point)
    if (preview) previewAt(preview, point)
    else hidePreview(overlay)
  }, { signal })
  element.addEventListener('dragleave', () => hidePreview(overlay), { signal })
  window.addEventListener('dragend', () => hidePreview(overlay), { signal })
  element.addEventListener('drop', e => {
    hidePreview(overlay)
    const id = e.dataTransfer?.getData(ITEM_MIME)
    if (!id) return
    e.preventDefault()
    const point = view.pointAt(e.clientX, e.clientY)
    if (inside(point)) latest().onPlace?.(surface, ...point, id)
  }, { signal })
  return () => { cancel(); controller.abort() }
}
