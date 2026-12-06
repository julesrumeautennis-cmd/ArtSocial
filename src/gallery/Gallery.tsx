import { useEffect, useRef, useState } from 'react'
import { ArrowDown, ArrowLeft, ArrowRight, ArrowUp, RotateCcw } from 'lucide-react'
import { WALLS, type GalleryProps, type Surface } from '../core/types'
import { GALLERY_PASSAGES, intersectsPassage, placementSize, surfaceSize } from '../core/layout'
import { hasWindowWall, SALON_PLANTERS } from '../core/rooms'
import type { RoomBuilder } from './roomContract'
import { galleryEngine, type RuntimeProps } from './engine'
import { installationGestures } from './installation'
import { chambers, closedPassages } from './museumPlan'
import { hasLabelText, paintLabelInk, refreshLabelFonts, sizeLabelCanvas } from './labelTypography'
import './gallery.css'

const surfaceLabel = (surface: Surface) => surface === 'floor' ? 'Floor' : surface[0].toUpperCase() + surface.slice(1) + ' wall'
const directions = [
  ['KeyW', 'Move forward', ArrowUp], ['KeyA', 'Move left', ArrowLeft],
  ['KeyS', 'Move backward', ArrowDown], ['KeyD', 'Move right', ArrowRight],
] as const
type Engine = ReturnType<typeof galleryEngine>
const mainPigments = { '--ag-plaster': '#' + chambers[0].pigment.toString(16), '--ag-dado': '#' + chambers[0].dado.toString(16) }

function FlatPlaque({ text, width, height }: { text: string; width: number; height: number }) {
  const ref = useRef<HTMLCanvasElement>(null)
  useEffect(() => {
    const canvas = ref.current
    if (!canvas || width <= 0 || height <= 0) return
    sizeLabelCanvas(canvas, width / 100, height / 100, 480)
    paintLabelInk(canvas, text)
    let mounted = true
    refreshLabelFonts(() => { if (mounted) paintLabelInk(canvas, text) })
    return () => { mounted = false }
  }, [width, height, text])
  return <span className="ag-flat-plaque" aria-hidden="true" style={{ aspectRatio: width / height }}><canvas ref={ref}/></span>
}

function FlatElevation(props: RuntimeProps) {
  const surface = props.mode === 'floor' ? 'floor' : props.wall || 'north'
  const bounds = surfaceSize(surface)
  const face = useRef<HTMLDivElement>(null), ghost = useRef<HTMLDivElement>(null)
  const current = useRef(props)
  current.current = props
  useEffect(() => {
    const element = face.current
    if (!element || !ghost.current) return
    return installationGestures({ element, overlay: ghost.current, surface, latest: () => current.current,
      viewport: () => element.getBoundingClientRect(),
      pointAt(x, y) {
        const r = element.getBoundingClientRect(), v = (y - r.top) / r.height
        return [Math.round((x - r.left) / r.width * bounds.width), Math.round((surface === 'floor' ? v : 1 - v) * bounds.height)]
      },
      position(p, x, y) {
        const button = element.querySelector<HTMLElement>('[data-placement="' + CSS.escape(p.id) + '"]')
        if (!button) return
        button.style.left = x / bounds.width * 100 + '%'
        button.style.top = (surface === 'floor' ? y / bounds.height : 1 - y / bounds.height) * 100 + '%'
      },
    })
  }, [surface, bounds.width, bounds.height])
  const passage = (!props.roomVersion || props.roomVersion === 'dulwich') ? GALLERY_PASSAGES[surface] : undefined
  const open = passage && (props.roomVersion === 'dulwich' || !props.placements.some(p => p.surface === surface && intersectsPassage(p, props.artworks)))
  return <div className="ag-flat-holder"><div ref={face} tabIndex={0} className="ag-flat-surface" aria-label={surfaceLabel(surface)} style={{ ...mainPigments, aspectRatio: bounds.width / bounds.height, width: 'min(94cqw, ' + 84 * bounds.width / bounds.height + 'cqh)' }}>
    {open && <div className="ag-flat-door" aria-label="Gallery passage" style={{ left: (passage.center - passage.width / 2) / bounds.width * 100 + '%', width: passage.width / bounds.width * 100 + '%', height: passage.height / bounds.height * 100 + '%' }}/>}
    {hasWindowWall(props.roomVersion, surface) && <div className="ag-flat-glazing" aria-label="Windows"/>}
    {props.roomVersion === 'salon' && surface === 'floor' && SALON_PLANTERS.map(p => <div key={p.y} className="ag-flat-planter" aria-label="Planter" style={{ left: (p.x - p.width / 2) / bounds.width * 100 + '%', top: (p.y - p.depth / 2) / bounds.height * 100 + '%', width: p.width / bounds.width * 100 + '%', height: p.depth / bounds.height * 100 + '%' }}/>)}
    {props.placements.filter(p => p.surface === surface).map(p => {
      const size = placementSize(p, props.artworks), work = props.artworks.find(w => w.id === p.artworkId)
      return <button key={p.id} className={work ? undefined : 'ag-plaque-button'} data-placement={p.id} draggable={false} aria-label={work?.title || p.text} onClick={e => { if (e.detail === 0 && !props.drawLabel) props.onPick?.(work?.id || p.id) }}
        style={{ left: p.x / bounds.width * 100 + '%', top: (surface === 'floor' ? p.y / bounds.height : 1 - p.y / bounds.height) * 100 + '%', width: size.width / bounds.width * 100 + '%', height: size.height / bounds.height * 100 + '%' }}>{work ? <img src={work.image} alt={work.title} draggable={false}/> : p.text && <FlatPlaque text={p.text} {...size}/>}</button>
    })}
    <div ref={ghost} className="ag-draw-rectangle" aria-hidden="true"/>
  </div></div>
}

function FlatView(props: RuntimeProps) {
  const { mode, artworks, placements, onPick } = props
  if (mode === 'overview') return <div className="ag-flat-menu">{[...WALLS, 'floor' as const].map(s => <button key={s} onClick={() => props.onSurfaceSelect?.(s)}>{surfaceLabel(s)}</button>)}</div>
  if (mode === 'wall' || mode === 'floor') return <FlatElevation {...props}/>
  const selected = artworks.find(w => w.id === props.activeArtworkId) || artworks[0]
  const display = mode === 'storage' ? selected ? [selected] : [] : artworks.filter(w => placements.some(p => p.artworkId === w.id))
  return <div className={'ag-flat-works' + (mode === 'storage' ? ' ag-flat-storage' : '')}>
    {display.map(w => <button key={w.id} aria-label={'View ' + w.title} onClick={() => onPick?.(w.id)}><img src={mode === 'storage' ? props.storagePhoto || w.image : w.image} alt={w.title}/><span>{w.title}</span></button>)}
    {mode === 'visit' && placements.filter(hasLabelText).map(p => <button key={'label-' + p.id} aria-label={'Read wall label. ' + p.text} onClick={() => props.onReadLabel?.(p.id)}>
      <span className="ag-flat-label-holder"><FlatPlaque text={p.text} {...placementSize(p, artworks)}/></span><span>Wall label</span>
    </button>)}
  </div>
}

export function GalleryScene(props: RuntimeProps) {
  const host = useRef<HTMLDivElement>(null), rect = useRef<HTMLDivElement>(null), engine = useRef<Engine | null>(null)
  const current = useRef(props)
  current.current = props
  const [generation, retry] = useState(0)
  const [failure, setFailure] = useState('')
  const [loading, setLoading] = useState(true), [notice, setNotice] = useState('')
  const [ready, setReady] = useState(false)
  const [hover, setHover] = useState<Surface>()
  const [viewIndex, setViewIndex] = useState(0), [studyKind, setStudyKind] = useState('')
  const art = props.artworks.find(w => w.id === props.activeArtworkId) || props.artworks[0]
  const photos = [...new Set([art?.image, ...(art?.views || [])].filter((v): v is string => Boolean(v)))]
  const storagePhoto = photos[viewIndex] || photos[0]
  const photo = useRef(storagePhoto)
  photo.current = storagePhoto
  const intro = useRef(props.intro)
  const closed = (props.mode === 'storage' ? [] : [...closedPassages(props)]).sort().join(' ')
  useEffect(() => { setViewIndex(0) }, [art?.id])
  useEffect(() => {
    const el = host.current
    if (!el || !rect.current) return
    setFailure(''); setNotice(''); setLoading(true); setReady(false); setHover(undefined)
    const canvas = document.createElement('canvas')
    canvas.tabIndex = 0
    canvas.setAttribute('aria-label', props.mode === 'visit' ? 'Interactive gallery. Drag to look, use WASD or arrow keys to walk.' : props.mode === 'storage' ? 'Artwork in storage. Drag to orbit and scroll to zoom.' : props.mode === 'overview' ? 'Gallery overview. Drag to orbit and select a wall or the floor.' : surfaceLabel(props.mode === 'floor' ? 'floor' : (props.wall || 'north')) + ' layout')
    el.appendChild(canvas)
    let active = true, runtime: Engine | null = null
    const overlay = rect.current
    const unavailable = () => {
      if (active) { setFailure('3D is unavailable on this device.'); setLoading(false) }
    }
    function setup(builder?: RoomBuilder) {
      if (!active) return
      try {
        runtime = galleryEngine(canvas, overlay, () => ({ ...current.current, storagePhoto: photo.current }), {
          loading: setLoading, hover: setHover, error: setNotice, study: setStudyKind,
          lost: () => { setLoading(false); setFailure('The 3D view was interrupted.') },
        }, builder)
        engine.current = runtime
        if (builder) runtime.refresh()
        setReady(true); setLoading(runtime.loading)
      } catch { unavailable() }
    }
    if (props.mode !== 'storage' && props.roomVersion === 'light-hall') {
      void import('./lightHall').then(m => setup(m.buildLightHall), unavailable)
    } else if (props.mode !== 'storage' && props.roomVersion === 'salon') {
      void import('./salon').then(m => setup(m.buildSalon), unavailable)
    } else setup()
    return () => { active = false; runtime?.dispose(); canvas.remove(); engine.current = null }
  }, [props.mode, props.wall, props.roomVersion, closed, generation])
  useEffect(() => {
    setNotice(''); setStudyKind('')
    engine.current?.refresh()
  }, [props.artworks, props.placements, props.mode, props.wall, props.roomVersion, props.mode === 'storage' ? props.activeArtworkId : '', closed, generation])
  useEffect(() => {
    if (intro.current && !props.intro) engine.current?.enter()
    if (props.paused) engine.current?.pause()
    intro.current = props.intro
  }, [props.paused, props.intro])

  const study = props.mode === 'storage' && art?.medium === 'sculpture' && (!art.model || !!studyKind || Boolean(notice))
  return <div className={'ag-scene ag-mode-' + props.mode} data-gallery-mode={props.mode} data-gallery-room={props.mode === 'storage' ? undefined : props.roomVersion || 'dulwich'} data-gallery-renderer={failure ? '2d' : ready ? 'webgl' : 'loading'}>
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
