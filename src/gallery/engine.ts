import * as THREE from 'three'
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js'
import { type GalleryProps, type Surface, type Wall, WALLS, ITEM_MIME } from '../core/types'
import { buildRoom, lightRoom } from './architecture'
import { D, W, H, disposeObject, surfaceCoordinates, surfacePoint, surfaceWidth, wallAngle } from './space'
import { buildWorks } from './works'
import { dropPreview, hidePreview, showPreview } from './dropPreview'

export interface RuntimeProps extends GalleryProps {
  paused?: boolean
  intro?: boolean
  storagePhoto?: string
}
interface Feedback {
  loading: (value: boolean) => void
  hover: (value: Surface | undefined) => void
  error: (value: string) => void
  study: (message: string) => void
  lost: () => void
}
type XY = [number, number]
const keys = ['KeyW', 'KeyA', 'KeyS', 'KeyD', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight']
const workId = (hit?: THREE.Intersection) => {
  let object = hit?.object
  while (object) {
    if (object.userData.artworkId) return object.userData.artworkId as string
    object = object.parent || undefined
  }
}

export function galleryEngine(canvas: HTMLCanvasElement, rectangle: HTMLDivElement, latest: () => RuntimeProps, feedback: Feedback) {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: false, powerPreference: 'low-power' })
  const { mode, wall = 'north' } = latest()
  const visit = mode === 'visit', storage = mode === 'storage', overview = mode === 'overview'
  const elevation = mode === 'wall' || mode === 'floor'
  const scene = new THREE.Scene()
  scene.background = new THREE.Color(storage ? 0xfbfaf8 : overview ? 0xe8e6df : elevation ? 0xe3e1db : 0xefece3)
  const perspective = visit || storage
  const camera = perspective ? new THREE.PerspectiveCamera(visit ? 59 : 42, 1, .025, 150) : new THREE.OrthographicCamera(-8, 8, 5, -5, .01, 150)
  camera.rotation.order = 'YXZ'
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, matchMedia('(pointer: coarse)').matches ? 1.5 : 1.8))
  renderer.outputColorSpace = THREE.SRGBColorSpace
  const controller = new AbortController()
  const signal = controller.signal
  let disposed = false, lost = false, raf = 0, last = 0, generation = 0
  let yaw = 0, pitch = 0, entrance = 1
  const start = new THREE.Vector3(), finish = new THREE.Vector3()
  const pressed = new Set<string>()
  let group = new THREE.Group()
  let colliders: THREE.Box3[] = []
  const manager = new THREE.LoadingManager()
  manager.onStart = () => { if (!disposed) feedback.loading(true) }
  manager.onLoad = () => { if (!disposed) { feedback.loading(false); invalidate() } }
  manager.onError = url => {
    if (!disposed && /gallery\/floor-(?:normal|color)\.webp$/.test(url)) feedback.error('The gallery floor material could not be loaded.')
  }
  lightRoom(scene)
  const { surfaces, walls } = buildRoom(scene, { mode, wall, manager })
  scene.add(group)
  let orbit: OrbitControls | undefined
  if (overview || storage) {
    orbit = new OrbitControls(camera, canvas)
    orbit.enablePan = false
    orbit.enableDamping = false
    orbit.rotateSpeed = .68
    orbit.maxPolarAngle = overview ? Math.PI / 2.5 : Math.PI - .08
    orbit.minPolarAngle = .1
    if (overview) {
      camera.position.set(13, 12, 16)
      orbit.target.set(0, H * .43, 0)
      orbit.minZoom = .68
      orbit.maxZoom = 4
    } else {
      scene.fog = new THREE.FogExp2(0xfbfaf8, .015)
      const floor = new THREE.Mesh(new THREE.PlaneGeometry(90, 90), new THREE.MeshBasicMaterial({ color: 0xf8f7f4, side: THREE.DoubleSide }))
      floor.rotation.x = -Math.PI / 2
      floor.position.y = -.007
      scene.add(floor)
    }
    orbit.addEventListener('change', invalidate)
    orbit.update()
  }
  const activeSurface = mode === 'floor' ? 'floor' : wall
  if (elevation) {
    if (mode === 'floor') { camera.up.set(0, 0, -1); camera.position.set(0, 12, 0); camera.lookAt(0, 0, 0) }
    else {
      camera.position.copy(surfacePoint(wall, surfaceWidth(wall) * 50, H * 50, 9))
      camera.lookAt(surfacePoint(wall, surfaceWidth(wall) * 50, H * 50))
    }
  }

  function frameStorage() {
    if (!storage || !orbit) return
    const props = latest()
    const art = props.artworks.find(w => w.id === props.activeArtworkId) || props.artworks[0]
    if (!art) return
    const w = Math.max(.01, art.width / 100), h = Math.max(.01, art.height / 100)
    const d = Math.max(.01, (art.depth ?? (art.medium === 'sculpture' ? art.width : 3)) / 100)
    const aspect = Math.max(.1, canvas.clientWidth / Math.max(1, canvas.clientHeight))
    const distance = Math.max(w / aspect, h, d) * 1.75 + d / 2
    orbit.target.set(0, h / 2, 0)
    camera.position.copy(orbit.target).addScaledVector(new THREE.Vector3(.31, .09, 1).normalize(), distance)
    orbit.minDistance = Math.max(.06, distance * .23)
    orbit.maxDistance = Math.max(4, distance * 3.1)
    camera.far = Math.max(150, orbit.maxDistance * 2)
    camera.updateProjectionMatrix()
    orbit.update()
  }
  function initialCamera() {
    if (!visit) return
    const placed = latest().placements.filter(p => p.artworkId)
    const busiest = latest().wall || [...WALLS].sort((a,b) => placed.filter(p => p.surface === b).length - placed.filter(p => p.surface === a).length)[0] as Wall
    const onWall = placed.filter(p => p.surface === busiest)
    const at = onWall.length ? onWall.reduce((sum,p) => sum + p.x, 0) / onWall.length : surfaceWidth(busiest) * 50
    const point = surfacePoint(busiest, at, 155)
    if (!latest().wall && !onWall.length && placed[0]?.surface === 'floor') {
      point.copy(surfacePoint('floor', placed[0].x, placed[0].y, 1.1))
    }
    const hasWall = onWall.length > 0
    const side = latest().wall ? -1 : placed.some(p => p.surface === WALLS[(WALLS.indexOf(busiest) + 1) % 4]) ? -1 : 1
    const offset = new THREE.Vector3(side * (hasWall ? 3.7 : 2.5), .18, hasWall ? 5.15 : 4.45).applyAxisAngle(new THREE.Vector3(0, 1, 0), wallAngle[busiest])
    finish.copy(point).add(offset)
    start.copy(finish).add(new THREE.Vector3(side * 1.10, .12, 1.55).applyAxisAngle(new THREE.Vector3(0,1,0), wallAngle[busiest]))
    for (const v of [start, finish]) {
      v.x = THREE.MathUtils.clamp(v.x, -W / 2 + .32, W / 2 - .32)
      v.z = THREE.MathUtils.clamp(v.z, -D / 2 + .32, D / 2 - .32)
    }
    camera.position.copy(latest().intro ? start : finish)
    const look = point.clone()
    if (hasWall && !latest().wall) {
      const wide = canvas.clientWidth > canvas.clientHeight
      const glimpse = new THREE.Vector3(-side * (wide ? 1.55 : .25), .05, wide ? .62 : .15).applyAxisAngle(new THREE.Vector3(0,1,0), wallAngle[busiest])
      look.add(glimpse)
    }
    camera.lookAt(look)
    yaw = camera.rotation.y
    pitch = camera.rotation.x
  }
  initialCamera()
  function resize() {
    const { width, height } = canvas.getBoundingClientRect()
    if (!width || !height || disposed) return
    renderer.setSize(Math.round(width), Math.round(height), false)
    const aspect = width / height
    if (camera instanceof THREE.PerspectiveCamera) { camera.aspect = aspect; frameStorage() }
    else {
      const span = overview ? Math.max(13.4, 17.6 / aspect) : Math.max((mode === 'floor' ? D : H) * 1.18, surfaceWidth(activeSurface) * 1.1 / aspect)
      camera.left = -span * aspect / 2; camera.right = span * aspect / 2
      camera.top = span / 2; camera.bottom = -span / 2
    }
    camera.updateProjectionMatrix()
    invalidate()
  }
  const observer = new ResizeObserver(resize)
  observer.observe(canvas)
  const view = new THREE.Vector3()
  function cutaway() {
    if (!overview) return
    for (const [side, g] of walls) {
      view.subVectors(camera.position, g.position)
      const normal = new THREE.Vector3(Math.sin(wallAngle[side]), 0, Math.cos(wallAngle[side]))
      g.visible = view.dot(normal) > .05
    }
    group.children.forEach(item => {
      const surface = item.userData.surface as Surface
      item.visible = surface === 'floor' || Boolean(walls.get(surface)?.visible)
    })
  }
  function move(forward: number, right: number) {
    const pos = camera.position
    const isFree = (x: number, z: number) => !colliders.some(b => x > b.min.x && x < b.max.x && z > b.min.z && z < b.max.z)
    const x = THREE.MathUtils.clamp(pos.x - Math.sin(yaw) * forward + Math.cos(yaw) * right, -W / 2 + .19, W / 2 - .19)
    const z = THREE.MathUtils.clamp(pos.z - Math.cos(yaw) * forward - Math.sin(yaw) * right, -D / 2 + .19, D / 2 - .19)
    if (isFree(x, pos.z)) pos.x = x
    if (isFree(pos.x, z)) pos.z = z
  }
  function tick(time: number) {
    raf = 0
    if (disposed || lost) return
    const dt = Math.min(.05, (time - last) / 1000 || .016)
    last = time
    if (visit && !latest().paused) {
      if (entrance < 1) {
        entrance = Math.min(1, entrance + dt / .95)
        const eased = 1 - (1 - entrance) ** 3
        camera.position.lerpVectors(start, finish, eased)
      }
      const forward = Number(pressed.has('KeyW') || pressed.has('ArrowUp')) - Number(pressed.has('KeyS') || pressed.has('ArrowDown'))
      const side = Number(pressed.has('KeyD')) - Number(pressed.has('KeyA'))
      const factor = dt * 2.25 / (Math.hypot(forward, side) || 1)
      yaw += (Number(pressed.has('ArrowLeft')) - Number(pressed.has('ArrowRight'))) * dt * 1.45
      move(forward * factor, side * factor)
      camera.rotation.set(pitch, yaw, 0, 'YXZ')
      if (pressed.size || entrance < 1) invalidate()
    }
    cutaway()
    renderer.render(scene, camera)
  }
  function invalidate() { if (!disposed && !lost && !raf) raf = requestAnimationFrame(tick) }
  function setKey(code: string, down: boolean) {
    if (!down) pressed.delete(code)
    else if (visit && !latest().paused && keys.includes(code)) { pressed.add(code); entrance = 1; invalidate() }
  }
  canvas.addEventListener('keydown', e => {
    if (!visit || latest().paused || !keys.includes(e.code)) return
    e.preventDefault(); setKey(e.code, true)
  }, { signal })
  window.addEventListener('keyup', e => setKey(e.code, false), { signal })
  window.addEventListener('blur', () => pressed.clear(), { signal })
  canvas.addEventListener('blur', () => pressed.clear(), { signal })
  canvas.addEventListener('wheel', e => {
    if (!visit || latest().paused) return
    e.preventDefault()
    entrance = 1
    move(THREE.MathUtils.clamp(-e.deltaY * .003, -.55, .55), 0)
    invalidate()
  }, { passive: false, signal })

  const raycaster = new THREE.Raycaster()
  function ray(x: number, y: number) {
    const rect = canvas.getBoundingClientRect()
    camera.updateMatrixWorld()
    raycaster.setFromCamera(new THREE.Vector2((x - rect.left) / rect.width * 2 - 1, 1 - (y - rect.top) / rect.height * 2), camera)
  }
  function pickSurface(x: number, y: number) {
    ray(x, y)
    const hit = raycaster.intersectObjects(surfaces.filter(s => s.parent?.visible), false)[0]
    const surface = hit?.object.userData.surface as Surface | undefined
    return { surface, coords: hit && surface ? surfaceCoordinates(surface, hit.point) : undefined }
  }
  function pick(x: number, y: number) {
    const position = pickSurface(x, y)
    const work = raycaster.intersectObjects(group.children.filter(o => o.visible), true).find(h => workId(h))
    return { ...position, id: workId(work) }
  }
  let hover: Surface | undefined
  function highlight(surface?: Surface) {
    if (!overview || hover === surface) return
    hover = surface
    for (const m of surfaces) {
      const mat = m.material as THREE.MeshBasicMaterial
      mat.color.set(m.userData.surface === surface ? 0xdce8d0 : 0xffffff)
    }
    feedback.hover(hover); invalidate()
  }
  let pointer: { id: number, x: number, y: number, lastX: number, lastY: number, drag: boolean, start?: XY } | undefined
  canvas.addEventListener('pointerdown', e => {
    if (latest().paused || pointer || e.button !== 0) return
    canvas.focus({ preventScroll: true })
    const draw = latest().drawLabel && elevation
    pointer = { id: e.pointerId, x: e.clientX, y: e.clientY, lastX: e.clientX, lastY: e.clientY, drag: false, start: draw ? pick(e.clientX, e.clientY).coords : undefined }
    canvas.setPointerCapture(e.pointerId)
  }, { signal })
  canvas.addEventListener('pointermove', e => {
    if (latest().paused) return
    if (!pointer) {
      const hit = pick(e.clientX, e.clientY)
      highlight(hit.surface)
      canvas.style.cursor = latest().drawLabel ? 'crosshair' : (overview ? hit.surface : hit.id) ? 'pointer' : visit || storage || overview ? 'grab' : 'default'
      return
    }
    if (e.pointerId !== pointer.id) return
    const dx = e.clientX - pointer.lastX, dy = e.clientY - pointer.lastY
    if (Math.hypot(e.clientX - pointer.x, e.clientY - pointer.y) > 4) pointer.drag = true
    if (visit && pointer.drag) {
      entrance = 1
      yaw -= dx * .004
      pitch = THREE.MathUtils.clamp(pitch - dy * .0035, -1.2, 1.2)
      invalidate()
    }
    if (pointer.start) {
      const rect = canvas.getBoundingClientRect()
      Object.assign(rectangle.style, { display: 'block', left: Math.min(pointer.x, e.clientX) - rect.left + 'px', top: Math.min(pointer.y, e.clientY) - rect.top + 'px', width: Math.abs(pointer.x - e.clientX) + 'px', height: Math.abs(pointer.y - e.clientY) + 'px' })
    }
    pointer.lastX = e.clientX; pointer.lastY = e.clientY
  }, { signal })
  function resetPointer() { pointer = undefined; rectangle.style.display = 'none' }
  canvas.addEventListener('pointercancel', resetPointer, { signal })
  canvas.addEventListener('pointerleave', () => highlight(undefined), { signal })
  canvas.addEventListener('pointerup', e => {
    if (!pointer || pointer.id !== e.pointerId) return
    const gesture = pointer
    resetPointer()
    if (latest().paused) return
    const hit = pick(e.clientX, e.clientY), props = latest()
    if (props.drawLabel && elevation) {
      if (gesture.start && gesture.drag && hit.coords) props.onDrawLabel?.(activeSurface, gesture.start, hit.coords)
    } else if (!gesture.drag) {
      if (overview && hit.surface) props.onSurfaceSelect?.(hit.surface)
      else if (hit.id) props.onPick?.(hit.id)
      else if (elevation && hit.coords) props.onPlace?.(activeSurface, ...hit.coords)
    }
  }, { signal })
  canvas.addEventListener('dragover', e => {
    if (!elevation || !e.dataTransfer?.types.includes(ITEM_MIME) || !(camera instanceof THREE.OrthographicCamera)) return
    e.preventDefault()
    e.dataTransfer.dropEffect = 'move'
    const { coords } = pickSurface(e.clientX, e.clientY)
    const preview = coords && dropPreview(latest(), e.dataTransfer, activeSurface, coords)
    if (!preview) { hidePreview(rectangle); return }
    const rect = canvas.getBoundingClientRect()
    showPreview(rectangle, preview, e.clientX - rect.left, e.clientY - rect.top, rect.width / ((camera.right - camera.left) * 100), rect.height / ((camera.top - camera.bottom) * 100))
  }, { signal })
  canvas.addEventListener('dragleave', () => hidePreview(rectangle), { signal })
  window.addEventListener('dragend', () => hidePreview(rectangle), { signal })
  canvas.addEventListener('drop', e => {
    hidePreview(rectangle)
    if (!elevation) return
    const id = e.dataTransfer?.getData(ITEM_MIME)
    if (!id) return
    e.preventDefault()
    const { coords } = pick(e.clientX, e.clientY)
    if (coords) latest().onPlace?.(activeSurface, ...coords, id)
  }, { signal })
  canvas.addEventListener('webglcontextlost', e => {
    e.preventDefault()
    lost = true
    pressed.clear()
    feedback.lost()
  }, { signal })

  function refresh() {
    const version = ++generation
    scene.remove(group)
    disposeObject(group)
    const props = latest()
    const mobile = matchMedia('(pointer: coarse)').matches
    const textureCount = storage ? 1 : Math.max(1, props.placements.filter(p => p.artworkId).length)
    // Cap only the display copy. The catalogue retains the full original file.
    const textureLimit = Math.min(mobile ? 2048 : 3072, Math.floor(Math.sqrt((mobile ? 14e6 : 32e6) / textureCount)))
    const works = buildWorks(props, { manager, textureLimit, alive: () => !disposed && version === generation, invalidate, error: feedback.error, study: message => { if (storage) feedback.study(message) } }, props.storagePhoto)
    group = works.group; colliders = works.colliders
    scene.add(group)
    group.updateMatrixWorld(true)
    frameStorage()
    invalidate()
  }
  resize()
  return {
    refresh, setKey,
    enter() {
      pressed.clear()
      if (matchMedia('(prefers-reduced-motion: reduce)').matches) { camera.position.copy(finish); entrance = 1 }
      else entrance = 0
      canvas.focus({ preventScroll: true })
      invalidate()
    },
    pause() { pressed.clear() },
    dispose() {
      disposed = true
      controller.abort(); observer.disconnect(); cancelAnimationFrame(raf)
      orbit?.dispose()
      disposeObject(scene)
      renderer.dispose()
      if (!lost) renderer.forceContextLoss()
    },
  }
}
