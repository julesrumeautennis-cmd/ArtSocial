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
  // Keep small works legible on the rail while preserving each measured aspect.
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

// Soft, oblique daylight falls across the plaster. UVs stay fixed to the architecture.
function plasterSurface(wall: boolean) {
  const material = new THREE.ShaderMaterial({
    uniforms: {
      base: { value: new THREE.Color(wall ? 0xf2f0ea : 0xe9e8e3) },
      light: { value: new THREE.Color(wall ? 0xfffefa : 0xfbfaf7) },
    },
    vertexShader: `varying vec2 surfaceUv;
      void main() {
        surfaceUv = uv;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }`,
    fragmentShader: `uniform vec3 base;
      uniform vec3 light;
      varying vec2 surfaceUv;
      void main() {
        vec2 uv = surfaceUv;
        float sky = smoothstep(0.06, 0.90, uv.x);
        float strip = uv.x + uv.y * ${wall ? '.10' : '.29'};
        float sun = smoothstep(0.36, 0.40, strip) * (1.0 - smoothstep(0.69, 0.75, strip));
        float mullion = smoothstep(0.006, 0.020, abs(strip - 0.538));
        float illumination = 0.16 + 0.38 * sky + 0.43 * sun * mullion;
        gl_FragColor = vec4(mix(base, light, illumination), 1.0);
        #include <colorspace_fragment>
      }`,
  })
  return material
}

export function railSize(width: number, height: number, count: number, turningSpan: number) {
  // A short desktop collection can share the room without shrinking the works into thumbnails.
  const fits = count === 1 || (width >= 900 && width / count >= 270)
  const step = fits ? Math.min(620, width / count) : Math.min(620, width * (width < 680 ? .79 : .42))
  const lead = fits ? (width - (count - 1) * step) / 2 : Math.max(step * .54, width * .36)
  const unit = Math.min(step * .62, height * .40, step * .90 / turningSpan)
  return { width, height, step, lead, unit, baseline: height * .56 + unit * .34,
    span: fits ? width : Math.max(width, lead * 2 + (count - 1) * step) }
}

type RailSize = ReturnType<typeof railSize>
export const restingYaw = -.63

export function storageScene(canvas: HTMLCanvasElement, works: Artwork[]) {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: false, powerPreference: 'low-power' })
  renderer.setPixelRatio(Math.min(devicePixelRatio || 1, 1.75))
  const scene = new THREE.Scene()
  scene.background = new THREE.Color(0xfbfaf7)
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
  const floor = new THREE.Mesh(plane, plasterSurface(false))
  floor.rotation.x = -Math.PI / 2

  // A continuous plaster wall and floor share a soft band of indirect shadow at their joint.
  const backWall = new THREE.Mesh(plane, plasterSurface(true))
  const wash = document.createElement('canvas')
  wash.width = 2; wash.height = 128
  const ctx = wash.getContext('2d')!
  const gradient = ctx.createLinearGradient(0, 0, 0, 128)
  gradient.addColorStop(0, 'rgba(120,114,98,.18)')
  gradient.addColorStop(.25, 'rgba(160,155,143,.095)')
  gradient.addColorStop(1, 'rgba(160,155,143,0)')
  ctx.fillStyle = gradient; ctx.fillRect(0, 0, 2, 128)
  const washMap = new THREE.CanvasTexture(wash)
  washMap.colorSpace = THREE.SRGBColorSpace
  const band = new THREE.Mesh(plane, new THREE.MeshBasicMaterial({ map: washMap, transparent: true, depthWrite: false }))
  band.rotation.x = -Math.PI / 2
  const shell = new THREE.Group()
  shell.add(floor, band, backWall)
  shell.rotation.y = -.065
  scene.add(shell)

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
      // The floor, plinths and shadows share materials. Only the loaded work owns its geometry here.
      disposeObject(model)
    } }
  }

  const pieces = new Map<number, ReturnType<typeof loadPiece>>()
  let layout: RailSize
  function scroll(left: number) {
    if (!layout || !layout.unit) return
    const { width, height, lead, step, unit, baseline } = layout
    const x = (left + width / 2) / unit
    const y = (baseline - height / 2) / (unit * run)
    camera.position.set(x, y + 15 * rise, 15 * run)
    camera.lookAt(x, y, 0)
    shell.position.x = x
    // Keep only the visible stretch and one neighbouring work at either end resident.
    const first = Math.max(0, Math.floor((left - lead) / step) - 1)
    const last = Math.min(works.length - 1, Math.ceil((left + width - lead) / step) + 1)
    for (const [index, piece] of pieces) {
      if (index < first || index > last) { piece.release(); pieces.delete(index) }
    }
    for (let index = first; index <= last; index++) {
      if (!pieces.has(index)) pieces.set(index, loadPiece(index))
      pieces.get(index)!.group.position.x = (lead + index * step) / unit
    }
    render()
  }
  function resize(next: RailSize, left: number) {
    layout = next
    const { width, height, unit } = next
    if (!unit) return
    const viewW = width / unit, viewH = height / unit
    camera.left = -viewW / 2; camera.right = viewW / 2
    camera.top = viewH / 2; camera.bottom = -viewH / 2
    camera.far = 80
    camera.updateProjectionMatrix()
    const backZ = -(next.baseline - height * .23) / (unit * rise)
    const floorDepth = viewH / rise * 2 + 8
    floor.scale.set(viewW * 2 + 8, floorDepth, 1)
    floor.position.z = backZ + floorDepth / 2
    backWall.scale.set(viewW * 2 + 8, viewH * 2, 1)
    backWall.position.set(0, viewH, backZ - .01)
    const bandDepth = viewH * .13 / rise
    band.scale.set(floor.scale.x, bandDepth, 1)
    band.position.set(0, .0003, backZ + bandDepth / 2)
    renderer.setSize(width, height, false)
    scroll(left)
  }
  return {
    scroll, resize,
    rotate(index: number, yaw: number, pitch: number) { pieces.get(index)?.rotate(yaw, pitch) },
    dispose() {
      alive = false
      cancelAnimationFrame(frame)
      for (const piece of pieces.values()) piece.release()
      pieces.clear()
      disposeObject(scene)
      unitBox.dispose(); plaster.dispose(); shadow.map?.dispose(); shadow.dispose()
      renderer.dispose()
      renderer.forceContextLoss()
    },
  }
}
