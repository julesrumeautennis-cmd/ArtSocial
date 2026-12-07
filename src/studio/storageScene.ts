import * as THREE from 'three'
import type { Artwork } from '../core/types'
import { buildWorks } from '../gallery/works'
import { disposeObject } from '../gallery/space'

export const storageTilt = .19
const tilt = storageTilt
const rise = Math.sin(tilt)
const run = Math.cos(tilt)
export const maxStoragePitch = .57

export function envelope(work: Artwork) {
  const aspect = work.imageAspect || (work.width > 0 && work.height > 0 ? work.width / work.height : 1)
  const w = work.width > 0 ? work.width : work.height > 0 ? work.height * aspect : 70 * Math.min(1, aspect)
  const h = work.height > 0 ? work.height : w / aspect
  // Keep small works legible in the collection while preserving each measured aspect.
  const long = Math.max(w, h)
  const scale = THREE.MathUtils.clamp(Math.sqrt(long / 75), .62, 1.48) / long
  const sculpture = work.medium === 'sculpture'
  const width = w * scale, height = h * scale
  const depth = Math.min((work.depth || (sculpture ? w * .65 : 2.7)) * scale, 1.5)
  const bottom = sculpture ? .105 : .14
  // The sensor covers the work's swept projection in this orthographic view.
  // Its size stays fixed while the piece turns underneath a stationary pointer.
  const depthAngle = Math.min(maxStoragePitch, Math.atan2(height, depth))
  const heightAngle = Math.min(maxStoragePitch, Math.atan2(depth, height))
  const sweptDepth = depth * Math.cos(depthAngle) + height * Math.sin(depthAngle)
  const sweptHeight = height * Math.cos(heightAngle) + depth * Math.sin(heightAngle)
  const diameter = Math.hypot(width, sweptDepth)
  const pickWidth = sculpture ? Math.max(diameter, width + .12) : diameter
  const pickTop = (bottom + sweptHeight) * run + diameter * rise / 2
  const workBase = bottom * run - diameter * rise / 2
  const pickBase = sculpture ? Math.min(workBase, -(depth + .12) * rise / 2) : workBase
  return { w: width, h: height, d: depth, bottom, pickWidth, pickTop, pickBase }
}

function shadowTexture() {
  const canvas = document.createElement('canvas')
  canvas.width = canvas.height = 128
  const ctx = canvas.getContext('2d')!
  const gradient = ctx.createRadialGradient(64, 64, 0, 64, 64, 63)
  for (const [offset, alpha] of [[0, .7], [.35, .52], [.7, .17], [1, 0]]) {
    gradient.addColorStop(offset, 'rgba(73,69,60,' + alpha + ')')
  }
  ctx.fillStyle = gradient
  ctx.fillRect(0, 0, 128, 128)
  const texture = new THREE.CanvasTexture(canvas)
  texture.colorSpace = THREE.SRGBColorSpace
  return texture
}

export function collectionSize(width: number, viewportHeight: number, count: number, widest: number, tallest: number) {
  const columns = Math.min(count, width < 340 ? 1 : width < 680 ? 2 : width < 1500 ? 3 : 4)
  const margin = Math.min(72, width * .045)
  const cellWidth = Math.min(600, (width - margin * 2) / columns)
  const rowHeight = Math.max(188, Math.min(340, (viewportHeight - 215) / 2, cellWidth * 1.16))
  const unit = Math.min((rowHeight - 75) / tallest, cellWidth * .81 / widest)
  const height = Math.ceil(count / columns) * rowHeight
  return { width, height, columns, cellWidth, rowHeight, unit, firstX: (width - (columns - 1) * cellWidth) / 2,
    baseline: rowHeight - 52, canvasHeight: Math.min(height, viewportHeight) }
}

type CollectionSize = ReturnType<typeof collectionSize>
export const restingYaw = -.63

export function storageScene(canvas: HTMLCanvasElement, works: Artwork[]) {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: 'low-power' })
  renderer.setPixelRatio(Math.min(devicePixelRatio || 1, 1.75))
  const scene = new THREE.Scene()
  const camera = new THREE.OrthographicCamera(-1, 1, 1, -1, .01, 4000)
  let alive = true
  let frame = 0
  const render = () => {
    if (!alive || frame) return
    frame = requestAnimationFrame(() => { frame = 0; if (alive) renderer.render(scene, camera) })
  }
  scene.add(new THREE.HemisphereLight(0xfffdf7, 0xd3d0c8, 2))
  const sunlight = new THREE.DirectionalLight(0xfff5e6, 1.65)
  sunlight.position.set(-4, 8, 5)
  scene.add(sunlight)

  const unitBox = new THREE.BoxGeometry(1, 1, 1)
  const plane = new THREE.PlaneGeometry(1, 1)
  const plaster = new THREE.MeshStandardMaterial({ color: 0xdbd9d1, roughness: 1 })
  const shadow = new THREE.MeshBasicMaterial({ map: shadowTexture(), transparent: true, opacity: .45, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -1 })
  function loadPiece(index: number) {
    const work = works[index]
    const { w, h, d, bottom } = envelope(work)
    const sculpture = work.medium === 'sculpture'
    const group = new THREE.Group()
    const pivot = new THREE.Group()
    const manager = new THREE.LoadingManager()
    let live = true
    const preview = { ...work, width: w * 100, height: h * 100, depth: d * 100 }
    const { group: model } = buildWorks({ mode: 'storage', artworks: [preview], placements: [], activeArtworkId: work.id },
      { manager, textureLimit: 1536, anisotropy: Math.min(8, renderer.capabilities.getMaxAnisotropy()),
        alive: () => alive && live, invalidate: render, error: render, study: render })
    model.position.set(0, -h / 2, sculpture ? 0 : -d / 2)
    pivot.add(model)
    pivot.position.y = bottom + h / 2
    group.add(pivot)
    if (sculpture) {
      const plinth = new THREE.Mesh(unitBox, plaster)
      plinth.scale.set(w + .12, bottom, d + .12)
      plinth.position.y = bottom / 2
      group.add(plinth)
    }
    const shades = new THREE.Group()
    for (const cast of [false, true]) {
      const shade = new THREE.Mesh(plane, shadow)
      shade.rotation.x = -Math.PI / 2
      shade.scale.set(w * (cast ? 1.58 : 1.24) + .16, d + (cast ? .85 : .34), 1)
      shade.position.set(cast ? .12 + h * .08 : .025, cast ? .001 : .002, cast ? -.07 - h * .1 : -.01)
      shades.add(shade)
    }
    group.add(shades)
    scene.add(group)
    function rotate(yaw: number, pitch: number) {
      pivot.rotation.set(pitch, yaw, 0, 'YXZ')
      // A wide or deep work needs extra clearance when tipped towards the floor.
      pivot.position.y = bottom + Math.max(h / 2, (h * Math.cos(pitch) + d * Math.abs(Math.sin(pitch))) / 2)
      shades.rotation.y = yaw
      render()
    }
    rotate(restingYaw, 0)
    return { group, rotate, release() {
      live = false
      // Three coalesces requests for identical originals across works. The liveness check
      // discards this instance when a shared request finishes.
      scene.remove(group)
      // Plinths and shadows share geometry and materials. Each work owns its model.
      disposeObject(model)
    } }
  }

  const pieces = new Map<number, ReturnType<typeof loadPiece>>()
  let layout: CollectionSize
  // Store the pose independently of GPU residency so a turned work survives scrolling.
  const poses = new Map<number, { yaw: number; pitch: number }>()
  function scroll(offset: number) {
    if (!layout?.unit) return
    const { columns, firstX, cellWidth, rowHeight, baseline, unit, width, canvasHeight } = layout
    const first = Math.max(0, (Math.floor(offset / rowHeight) - 1) * columns)
    const end = Math.min(works.length, (Math.ceil((offset + canvasHeight) / rowHeight) + 1) * columns)
    for (const [index, piece] of pieces) {
      if (index < first || index >= end) { piece.release(); pieces.delete(index) }
    }
    for (let index = first; index < end; index++) {
      let piece = pieces.get(index)
      if (!piece) {
        piece = loadPiece(index)
        pieces.set(index, piece)
        const pose = poses.get(index)
        if (pose) piece.rotate(pose.yaw, pose.pitch)
      }
      // Offset each origin along the camera's vertical axis, keeping all rows at the same viewing angle.
      const y = (canvasHeight / 2 + offset - baseline - Math.floor(index / columns) * rowHeight) / unit
      piece.group.position.set((firstX + (index % columns) * cellWidth - width / 2) / unit, y * run, -y * rise)
    }
    render()
  }
  function resize(next: CollectionSize, offset: number) {
    layout = next
    const { width, canvasHeight, unit } = next
    if (!unit) return
    camera.left = -width / (2 * unit); camera.right = -camera.left
    camera.top = canvasHeight / (2 * unit); camera.bottom = -camera.top
    camera.position.set(0, 15 * rise, 15 * run)
    camera.lookAt(0, 0, 0)
    camera.updateProjectionMatrix()
    renderer.setSize(width, canvasHeight, false)
    scroll(offset)
  }
  return {
    scroll, resize,
    rotate(index: number, yaw: number, pitch: number) {
      if (yaw === restingYaw && pitch === 0) poses.delete(index)
      else poses.set(index, { yaw, pitch })
      pieces.get(index)?.rotate(yaw, pitch)
    },
    dispose() {
      alive = false
      cancelAnimationFrame(frame)
      for (const piece of pieces.values()) piece.release()
      pieces.clear()
      disposeObject(scene)
      plane.dispose(); unitBox.dispose(); plaster.dispose(); shadow.map?.dispose(); shadow.dispose()
      renderer.dispose()
      renderer.forceContextLoss()
    },
  }
}
