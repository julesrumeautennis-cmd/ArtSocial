import * as THREE from 'three'
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js'
import { type GalleryProps, type Surface } from '../core/types'
import { buildRoom, lightRoom } from './architecture'
import { insideNewRoom } from '../core/rooms'
import type { RoomBuild, RoomBuilder } from './roomContract'
import { D, W, H, disposeObject, surfaceCoordinates, surfacePoint, surfaceWidth, wallAngle } from './space'
import { buildWorks } from './works'
import { installationGestures } from './installation'
import { closedPassages, walkable } from './museumPlan'
import { captureGlazing } from './museumGlass'

export interface RuntimeProps extends GalleryProps {
  paused?: boolean
  intro?: boolean
  storagePhoto?: string
  onReadLabel?: (placementId: string) => void
}
interface Feedback {
  loading: (value: boolean) => void
  hover: (value: Surface | undefined) => void
  error: (value: string) => void
  study: (message: string) => void
  lost: () => void
}
const keys = ['KeyW', 'KeyA', 'KeyS', 'KeyD', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight']

export function galleryEngine(canvas: HTMLCanvasElement, rectangle: HTMLDivElement, latest: () => RuntimeProps, feedback: Feedback, builder?: RoomBuilder) {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: false, powerPreference: 'low-power' })
  const { mode, roomVersion, wall = 'north' } = latest()
  const visit = mode === 'visit', storage = mode === 'storage', overview = mode === 'overview'
  const elevation = mode === 'wall' || mode === 'floor'
  const scene = new THREE.Scene()
  scene.background = new THREE.Color(storage ? 0xfbfaf8 : overview ? 0xe8e6df : elevation ? 0xe3e1db : 0xefece3)
  const perspective = visit || storage
  const camera = perspective ? new THREE.PerspectiveCamera(visit ? 63 : 42, 1, .025, 150) : new THREE.OrthographicCamera(-8, 8, 5, -5, .01, 150)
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
  let glazingDirty = true
  let pendingAssets = false
  const manager = new THREE.LoadingManager()
  manager.onStart = () => {
    pendingAssets = true
    if (!disposed) feedback.loading(true)
  }
  manager.onLoad = () => {
    pendingAssets = false
    if (!disposed) { glazingDirty = true; feedback.loading(false); invalidate() }
  }
  manager.onError = url => {
    if (!disposed && /\/gallery\/.*\.webp(?:\?|$)/.test(url)) feedback.error('A gallery surface texture could not be loaded.')
  }
  if (builder && visit) {
    renderer.shadowMap.enabled = true
    renderer.shadowMap.type = THREE.PCFShadowMap
  }
  if (!builder) lightRoom(scene)
  const closed = closedPassages(latest())
  let room: RoomBuild
  try {
    room = (builder || buildRoom)(scene, { mode, wall, manager, closed })
  } catch (error) {
    disposed = true
    disposeObject(scene)
    renderer.dispose()
    renderer.forceContextLoss()
    throw error
  }
  const { surfaces, walls, barriers, cutawayWalls, probes } = room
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
      camera.position.set(20, 19, 25)
      orbit.target.set(0, H * .25, .8)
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
    const props = latest()
    const placed = props.placements.filter(p => p.artworkId)
    const look = new THREE.Vector3()
    const focusedWall = props.wall || (placed.length === 1 && placed[0].surface !== 'floor' ? placed[0].surface : undefined)
    if (focusedWall) {
      const onWall = placed.filter(p => p.surface === focusedWall)
      const at = onWall.length ? onWall.reduce((sum, p) => sum + p.x, 0) / onWall.length : surfaceWidth(focusedWall) * 50
      look.copy(surfacePoint(focusedWall, at, onWall[0]?.y ?? 155))
      const up = new THREE.Vector3(0, 1, 0)
      finish.copy(look).add(new THREE.Vector3(-1.2, 0, 3.9).applyAxisAngle(up, wallAngle[focusedWall]))
      start.copy(finish).add(new THREE.Vector3(-.4, 0, .9).applyAxisAngle(up, wallAngle[focusedWall]))
      for (const point of [start, finish]) {
        point.x = THREE.MathUtils.clamp(point.x, -W / 2 + .3, W / 2 - .3)
        point.z = THREE.MathUtils.clamp(point.z, -D / 2 + .3, D / 2 - .3)
        point.y = 1.62
      }
    } else if (room.camera) {
      start.fromArray(room.camera.start)
      finish.fromArray(room.camera.end)
      look.fromArray(room.camera.look)
      if (placed.length === 1 && placed[0].surface === 'floor') look.copy(surfacePoint('floor', placed[0].x, placed[0].y, 1.12))
    } else if (closed.has('east') && closed.has('west') && !closed.has('south')) {
      start.set(0, 1.62, D / 2 + 1.72)
      finish.set(0, 1.62, D / 2 + .53)
      look.set(0, 2.14, -D / 2)
    } else {
      // The lengthwise sightline passes through one arch to the window of
      // the next pavilion, with the main hanging wall in the near field.
      const faceWest = closed.has('east') || (!closed.has('west') && placed.some(p => p.surface === 'west') && !placed.some(p => p.surface === 'east'))
      const direction = faceWest ? -1 : 1
      const side = placed.filter(p => p.surface === 'south').length > placed.filter(p => p.surface === 'north').length ? -1 : 1
      start.set(-direction * 5.53, 1.62, side * 1.57)
      finish.set(-direction * 4.74, 1.62, side * 1.76)
      const portrait = canvas.clientWidth < canvas.clientHeight
      look.set(direction * 3.75, 2, -side * (portrait ? .52 : 2.72))
      if (placed.length === 1 && placed[0].surface === 'floor') look.copy(surfacePoint('floor', placed[0].x, placed[0].y, 1.12))
    }
    camera.position.copy(latest().intro ? start : finish)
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
      const span = overview ? Math.max(17.6, 28 / aspect) : Math.max((mode === 'floor' ? D : H) * 1.18, surfaceWidth(activeSurface) * 1.1 / aspect)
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
    for (const { group: section, normal } of cutawayWalls) {
      view.subVectors(camera.position, section.position)
      section.visible = view.dot(normal) > .05
    }
    group.children.forEach(item => {
      const surface = item.userData.surface as Surface
      item.visible = surface === 'floor' || Boolean(walls.get(surface)?.visible)
    })
  }
  const canWalk = builder && roomVersion
    ? (x: number, z: number) => insideNewRoom(roomVersion, x, z) && (room.walkable?.(x, z) ?? true)
    : (x: number, z: number) => walkable(x, z, closed)
  function move(forward: number, right: number) {
    const pos = camera.position
    const dx = -Math.sin(yaw) * forward + Math.cos(yaw) * right
    const dz = -Math.cos(yaw) * forward - Math.sin(yaw) * right
    if (!dx && !dz) return
    const steps = Math.ceil(Math.hypot(dx, dz) / .1)
    const isFree = (x: number, z: number) => canWalk(x, z) && !colliders.some(b =>
      x > b.min.x && x < b.max.x && z > b.min.z && z < b.max.z)
    for (let i = 0; i < steps; i++) {
      if (isFree(pos.x + dx / steps, pos.z)) pos.x += dx / steps
      if (isFree(pos.x, pos.z + dz / steps)) pos.z += dz / steps
    }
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
    if (glazingDirty && probes.length) {
      captureGlazing(renderer, scene, probes)
      glazingDirty = false
    }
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
    const hit = raycaster.intersectObjects(group.children.filter(o => o.visible), true)[0]
    if (visit && hit) {
      const obstacle = raycaster.intersectObjects(barriers, false)[0]
      if (obstacle && obstacle.distance < hit.distance - .003) return { ...position, id: undefined, labelId: undefined }
    }
    let item = hit?.object
    while (item?.parent && item.parent !== group) item = item.parent
    return { ...position, id: item?.userData.artworkId as string | undefined,
      labelId: item?.userData.mountLabel ? item.userData.placementId as string : undefined }
  }
  let hover: Surface | undefined
  const baseColors = new Map<THREE.Material, THREE.Color>()
  function highlight(surface?: Surface) {
    if (!overview || hover === surface) return
    hover = surface
    for (const m of surfaces) {
      for (const mat of Array.isArray(m.material) ? m.material : [m.material]) {
        if (!('color' in mat) || !(mat.color instanceof THREE.Color)) continue
        if (!baseColors.has(mat)) baseColors.set(mat, mat.color.clone())
        mat.color.copy(baseColors.get(mat)!)
        if (m.userData.surface === surface) mat.color.multiply(new THREE.Color(0xcae8b5))
      }
    }
    feedback.hover(hover); invalidate()
  }
  let releaseEditor: (() => void) | undefined
  if (elevation && camera instanceof THREE.OrthographicCamera) {
    const targetPlane = new THREE.Plane()
    const center = surfacePoint(activeSurface, 0, 0)
    targetPlane.setFromNormalAndCoplanarPoint(surfacePoint(activeSurface, 0, 0, 1).sub(center), center)
    const intersection = new THREE.Vector3()
    releaseEditor = installationGestures({ element: canvas, overlay: rectangle, surface: activeSurface, latest,
      pointAt(x, y) {
        ray(x, y)
        raycaster.ray.intersectPlane(targetPlane, intersection)
        return surfaceCoordinates(activeSurface, intersection)
      },
      viewport() {
        const r = canvas.getBoundingClientRect()
        const width = surfaceWidth(activeSurface) / (camera.right - camera.left) * r.width
        const height = (activeSurface === 'floor' ? D : H) / (camera.top - camera.bottom) * r.height
        return { left: r.left + (r.width - width) / 2, top: r.top + (r.height - height) / 2, width, height }
      },
      position(p, x, y) {
        const item = group.children.find(child => child.userData.placementId === p.id)
        if (!item) return
        const offset = item.userData.mountOffset as THREE.Vector3
        item.position.copy(surfacePoint(activeSurface, x, y)).add(offset)
        item.userData.mountLabel?.(x, y)
        invalidate()
      },
    })
  } else {
    let pointer: { id: number, x: number, y: number, lastX: number, lastY: number, drag: boolean } | undefined
    canvas.addEventListener('pointerdown', e => {
      if (latest().paused || pointer || e.button !== 0) return
      canvas.focus({ preventScroll: true })
      pointer = { id: e.pointerId, x: e.clientX, y: e.clientY, lastX: e.clientX, lastY: e.clientY, drag: false }
      canvas.setPointerCapture(e.pointerId)
    }, { signal })
    canvas.addEventListener('pointermove', e => {
      if (latest().paused) return
      if (!pointer) {
        const hit = pick(e.clientX, e.clientY)
        highlight(hit.surface)
        canvas.style.cursor = (overview ? hit.surface : hit.id || (latest().onReadLabel && hit.labelId)) ? 'pointer' : 'grab'
        return
      }
      if (e.pointerId !== pointer.id) return
      const dx = e.clientX - pointer.lastX, dy = e.clientY - pointer.lastY
      pointer.drag ||= Math.hypot(e.clientX - pointer.x, e.clientY - pointer.y) > 4
      if (visit && pointer.drag) {
        entrance = 1
        yaw -= dx * .004
        pitch = THREE.MathUtils.clamp(pitch - dy * .0035, -1.2, 1.2)
        invalidate()
      }
      pointer.lastX = e.clientX; pointer.lastY = e.clientY
    }, { signal })
    canvas.addEventListener('pointercancel', () => { pointer = undefined }, { signal })
    canvas.addEventListener('pointerleave', () => highlight(undefined), { signal })
    canvas.addEventListener('pointerup', e => {
      if (!pointer || pointer.id !== e.pointerId) return
      const click = !pointer.drag && !latest().paused
      pointer = undefined
      if (!click) return
      const hit = pick(e.clientX, e.clientY), props = latest()
      if (overview && hit.surface) props.onSurfaceSelect?.(hit.surface)
      else if (hit.id) props.onPick?.(hit.id)
      else if (visit && hit.labelId) props.onReadLabel?.(hit.labelId)
    }, { signal })
  }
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
    const works = buildWorks(props, { manager, textureLimit, anisotropy: Math.min(8, renderer.capabilities.getMaxAnisotropy()), alive: () => !disposed && version === generation, invalidate, error: feedback.error, study: message => { if (storage) feedback.study(message) } }, props.storagePhoto)
    group = works.group; colliders = works.colliders
    scene.add(group)
    glazingDirty = true
    group.updateMatrixWorld(true)
    frameStorage()
    invalidate()
  }
  resize()
  return {
    refresh, setKey,
    get loading() { return pendingAssets },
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
      releaseEditor?.(); controller.abort(); observer.disconnect(); cancelAnimationFrame(raf)
      orbit?.dispose()
      for (const { target } of probes) target.dispose()
      scene.traverse(node => { if (node instanceof THREE.DirectionalLight || node instanceof THREE.SpotLight) node.shadow.dispose() })
      disposeObject(scene)
      renderer.dispose()
      if (!lost) renderer.forceContextLoss()
    },
  }
}
