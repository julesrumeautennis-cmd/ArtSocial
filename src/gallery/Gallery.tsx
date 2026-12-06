import { useEffect, useRef, useState } from 'react'
import { ArrowDown, ArrowLeft, ArrowRight, ArrowUp, RotateCcw } from 'lucide-react'
import { ITEM_MIME, WALLS, type GalleryProps, type Surface } from '../core/types'
import { placementSize, surfaceSize } from '../core/layout'
import { galleryEngine, type RuntimeProps } from './engine'
import { dropPreview, hidePreview, showPreview } from './dropPreview'
import './gallery.css'

const surfaceLabel = (surface: Surface) => surface === 'floor' ? 'Floor' : surface[0].toUpperCase() + surface.slice(1) + ' wall'
const directions = [
  ['KeyW', 'Move forward', ArrowUp], ['KeyA', 'Move left', ArrowLeft],
  ['KeyS', 'Move backward', ArrowDown], ['KeyD', 'Move right', ArrowRight],
] as const
type Engine = ReturnType<typeof galleryEngine>

function FlatView(props: RuntimeProps) {
  const { mode, artworks, placements, onPick } = props
  const surface = mode === 'floor' ? 'floor' : props.wall || 'north'
  const bounds = surfaceSize(surface)
  const ghost = useRef<HTMLDivElement>(null)
  const draw = useRef<[number, number] | null>(null)
  function coords(el: HTMLElement, x: number, y: number): [number, number] {
    const r = el.getBoundingClientRect()
    const v = Math.max(0, Math.min(1, (y - r.top) / r.height))
    return [Math.round(Math.max(0, Math.min(1, (x - r.left) / r.width)) * bounds.width), Math.round((surface === 'floor' ? v : 1 - v) * bounds.height)]
  }
  if (mode === 'overview') return <div className="ag-flat-menu">{[...WALLS, 'floor' as const].map(s => <button key={s} onClick={() => props.onSurfaceSelect?.(s)}>{surfaceLabel(s)}</button>)}</div>
  if (mode === 'wall' || mode === 'floor') return <div className="ag-flat-holder"><div className="ag-flat-surface" aria-label={surfaceLabel(surface)} style={{ aspectRatio: bounds.width / bounds.height, width: 'min(94cqw, ' + 84 * bounds.width / bounds.height + 'cqh)' }}
    onPointerDown={e => {
      if (!props.drawLabel) return
      e.currentTarget.setPointerCapture(e.pointerId)
      draw.current = coords(e.currentTarget, e.clientX, e.clientY)
    }}
    onPointerUp={e => {
      const end = coords(e.currentTarget, e.clientX, e.clientY)
      if (props.drawLabel && draw.current) props.onDrawLabel?.(surface, draw.current, end)
      else if (e.target === e.currentTarget) props.onPlace?.(surface, ...end)
      draw.current = null
    }}
    onDragOver={e => {
      if (!e.dataTransfer.types.includes(ITEM_MIME) || !ghost.current) return
      e.preventDefault()
      const r = e.currentTarget.getBoundingClientRect()
      const candidate = dropPreview(props, e.dataTransfer, surface, coords(e.currentTarget, e.clientX, e.clientY))
      if (candidate) showPreview(ghost.current, candidate, e.clientX - r.left, e.clientY - r.top, r.width / bounds.width, r.height / bounds.height)
    }}
    onDragLeave={() => { if (ghost.current) hidePreview(ghost.current) }}
    onDrop={e => { if (ghost.current) hidePreview(ghost.current); e.preventDefault(); const id = e.dataTransfer.getData(ITEM_MIME); if (id) props.onPlace?.(surface, ...coords(e.currentTarget, e.clientX, e.clientY), id) }}>
    {placements.filter(p => p.surface === surface).map(p => {
      const size = placementSize(p, artworks), work = artworks.find(w => w.id === p.artworkId)
      return <button key={p.id} disabled={!work || props.drawLabel} aria-label={work?.title || p.text} onClick={() => work && onPick?.(work.id)} style={{ left: p.x / bounds.width * 100 + '%', top: (surface === 'floor' ? p.y / bounds.height : 1 - p.y / bounds.height) * 100 + '%', width: size.width / bounds.width * 100 + '%', height: size.height / bounds.height * 100 + '%' }}>{work ? <img src={work.image} alt={work.title}/> : p.text}</button>
    })}
    <div ref={ghost} className="ag-draw-rectangle" aria-hidden="true"/>
  </div></div>
  const selected = artworks.find(w => w.id === props.activeArtworkId) || artworks[0]
  const display = mode === 'storage' ? selected ? [selected] : [] : artworks.filter(w => placements.some(p => p.artworkId === w.id))
  return <div className={'ag-flat-works' + (mode === 'storage' ? ' ag-flat-storage' : '')}>{display.map(w => <button key={w.id} aria-label={'View ' + w.title} onClick={() => onPick?.(w.id)}><img src={mode === 'storage' ? props.storagePhoto || w.image : w.image} alt={w.title}/><span>{w.title}</span></button>)}</div>
}

export function GalleryScene(props: RuntimeProps) {
  const host = useRef<HTMLDivElement>(null), rect = useRef<HTMLDivElement>(null), engine = useRef<Engine | null>(null)
  const current = useRef(props)
  current.current = props
  const [generation, retry] = useState(0)
  const [failure, setFailure] = useState('')
  const [loading, setLoading] = useState(true), [notice, setNotice] = useState('')
  const [hover, setHover] = useState<Surface>()
  const [viewIndex, setViewIndex] = useState(0), [studyKind, setStudyKind] = useState('')
  const art = props.artworks.find(w => w.id === props.activeArtworkId) || props.artworks[0]
  const photos = [...new Set([art?.image, ...(art?.views || [])].filter((v): v is string => Boolean(v)))]
  const storagePhoto = photos[viewIndex] || photos[0]
  const photo = useRef(storagePhoto)
  photo.current = storagePhoto
  const intro = useRef(props.intro)
  useEffect(() => { setViewIndex(0) }, [art?.id])
  useEffect(() => {
    const el = host.current
    if (!el || !rect.current) return
    setFailure(''); setNotice(''); setLoading(true); setHover(undefined)
    const canvas = document.createElement('canvas')
    canvas.tabIndex = 0
    canvas.setAttribute('aria-label', props.mode === 'visit' ? 'Interactive gallery. Drag to look, use WASD or arrow keys to walk.' : props.mode === 'storage' ? 'Artwork in storage. Drag to orbit and scroll to zoom.' : props.mode === 'overview' ? 'Gallery overview. Drag to orbit and select a wall or the floor.' : surfaceLabel(props.mode === 'floor' ? 'floor' : (props.wall || 'north')) + ' layout')
    el.appendChild(canvas)
    let runtime: Engine | null = null
    try {
      runtime = galleryEngine(canvas, rect.current, () => ({ ...current.current, storagePhoto: photo.current }), {
        loading: setLoading, hover: setHover, error: setNotice, study: setStudyKind,
        lost: () => { setLoading(false); setFailure('The 3D view was interrupted.') },
      })
      engine.current = runtime
      setLoading(false)
    } catch {
      setFailure('3D is unavailable on this device.')
      setLoading(false)
    }
    return () => { runtime?.dispose(); canvas.remove(); engine.current = null }
  }, [props.mode, props.wall, generation])
  useEffect(() => {
    setNotice(''); setStudyKind('')
    engine.current?.refresh()
  }, [props.artworks, props.placements, props.mode, props.wall, props.mode === 'storage' ? props.activeArtworkId : '', generation])
  useEffect(() => {
    if (intro.current && !props.intro) engine.current?.enter()
    if (props.paused) engine.current?.pause()
    intro.current = props.intro
  }, [props.paused, props.intro])

  const study = props.mode === 'storage' && art?.medium === 'sculpture' && (!art.model || !!studyKind || Boolean(notice))
  return <div className={'ag-scene ag-mode-' + props.mode} data-gallery-mode={props.mode} data-gallery-renderer={failure ? '2d' : 'webgl'}>
    <div className="ag-host" ref={host} hidden={!!failure} />
    <div className="ag-draw-rectangle" ref={rect} aria-hidden="true"/>
    {failure && <><FlatView {...props} storagePhoto={storagePhoto}/><div className="ag-fallback-note" role="status">{failure} <button onClick={() => retry(n => n + 1)}><RotateCcw size={13}/> Retry 3D</button></div></>}
    {loading && !failure && <div className="ag-status" role="status">Loading gallery…</div>}
    {notice && !failure && <div className="ag-status" role="status">{notice}</div>}
    {hover && <div className="ag-hover" aria-hidden="true">{surfaceLabel(hover)}</div>}
    {study && <div className="ag-study-strip"><span>{studyKind || 'Photographic study'}{!art.depth ? ' · Depth unspecified' : ''}</span>{viewIndex > 0 && <img className="ag-study-reference" src={storagePhoto} alt={art.title + ' reference view ' + (viewIndex + 1)}/>}
      {photos.length > 1 && <div aria-label="Sculpture photographs">{photos.map((url,i) => <button key={url} aria-pressed={url === storagePhoto} onClick={() => setViewIndex(i)}>View {i + 1}</button>)}</div>}</div>}
    {props.mode === 'visit' && !props.paused && !failure && <div className="ag-movement" aria-label="Movement controls">{directions.map(([code, label, Icon]) => <button key={code} aria-label={label} onPointerDown={e => {
      e.preventDefault(); e.currentTarget.setPointerCapture(e.pointerId); engine.current?.setKey(code, true)
    }} onPointerUp={() => engine.current?.setKey(code, false)} onLostPointerCapture={() => engine.current?.setKey(code, false)} onPointerCancel={() => engine.current?.setKey(code, false)}><Icon size={19}/></button>)}</div>}
  </div>
}

export default function Gallery(props: GalleryProps) { return <GalleryScene {...props}/> }
