import * as THREE from 'three'
import type { Artwork } from '../core/types'
import { buildWorks } from '../gallery/works'
import { disposeObject } from '../gallery/space'

type Bounds = { left: number; top: number; width: number; height: number; columns: number }
const tilt = .37
const rise = Math.sin(tilt)
const run = Math.cos(tilt)

function envelope(work: Artwork) {
  const aspect = work.imageAspect || (work.width > 0 && work.height > 0 ? work.width / work.height : 1)
  const w = work.width > 0 ? work.width : work.height > 0 ? work.height * aspect : 70 * Math.min(1, aspect)
  const h = work.height > 0 ? work.height : w / aspect
  // Compress size differences in the contact sheet while preserving each measured aspect.
  const long = Math.max(w, h)
  const scale = THREE.MathUtils.clamp(Math.sqrt(long / 75), .62, 1.48) / long
  const d = work.medium === 'sculpture' ? (work.depth || w * .65) * scale : (work.depth || 2.7) * scale
  return { w: w * scale, h: h * scale, d: Math.min(d, 1.5) }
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

export function storageScene(canvas: HTMLCanvasElement, works: Artwork[], position: (index: number, box: Bounds) => void) {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: false, powerPreference: 'low-power' })
  renderer.setPixelRatio(Math.min(devicePixelRatio || 1, 1.75))
  const scene = new THREE.Scene()
  scene.background = new THREE.Color(0xfbfaf7)
  const camera = new THREE.OrthographicCamera(-1, 1, 1, -1, .01, 4000)
  const manager = new THREE.LoadingManager()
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
  const paintedEdge = new THREE.MeshStandardMaterial({ color: 0x88765c, roughness: .9 })
  const photoEdge = new THREE.MeshStandardMaterial({ color: 0x524f46, roughness: .78 })
  const plaster = new THREE.MeshStandardMaterial({ color: 0xdbd9d1, roughness: 1 })
  const paper = new THREE.MeshBasicMaterial({ color: 0xf9f7ef })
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

  const thumbnails = new Map<string, { mesh: THREE.Mesh<THREE.PlaneGeometry, THREE.MeshBasicMaterial>; width: number; height: number }[]>()
  // Keep a bounded number of meshes in memory across the entire private collection.
  let remainingModels = 6
  const pieces = works.map(work => {
    const { w, h, d } = envelope(work)
    const group = new THREE.Group()
    scene.add(group)
    const sculpture = work.medium === 'sculpture'
    const bottom = sculpture ? .14 : .13
    if (sculpture) {
      const plinth = new THREE.Mesh(unitBox, plaster)
      plinth.scale.set(w + .09, bottom, d + .09)
      plinth.position.y = bottom / 2
      group.add(plinth)
    }
    if (sculpture && remainingModels > 0) {
      remainingModels--
      const preview = { ...work, width: w * 100, height: h * 100, depth: d * 100 }
      const { group: study } = buildWorks({ mode: 'storage', activeArtworkId: work.id, artworks: [preview], placements: [] },
        { manager, textureLimit: 448, anisotropy: 2, alive: () => alive, invalidate: render, error: render, study: render })
      study.position.y = bottom
      group.add(study)
    } else {
      const depth = sculpture ? .015 : Math.max(.023, d)
      const edge = work.medium === 'photograph' ? photoEdge : paintedEdge
      const back = new THREE.Mesh(unitBox, sculpture ? plaster : edge)
      back.scale.set(w, h, depth)
      back.position.y = bottom + h / 2
      group.add(back)
      const border = Math.min(w, h) * (work.medium === 'photograph' ? .045 : .009)
      const mat = new THREE.Mesh(plane, paper)
      mat.scale.set(w * .991, h * .991, 1)
      mat.position.set(0, back.position.y, depth / 2 + .0001)
      group.add(mat)
      const art = new THREE.Mesh(plane, new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, polygonOffset: true, polygonOffsetFactor: -2 }))
      art.visible = false
      art.position.copy(mat.position); art.position.z += .0001
      group.add(art)
      const url = work.image || work.views?.[0]
      if (url) {
        const list = thumbnails.get(url) || []
        list.push({ mesh: art, width: w - border * 2, height: h - border * 2 })
        thumbnails.set(url, list)
      }
    }
    // A broad cast shadow and a shorter contact shadow anchor the lifted frame or plinth.
    for (const cast of [false, true]) {
      const shade = new THREE.Mesh(plane, shadow)
      shade.rotation.x = -Math.PI / 2
      shade.scale.set(w * (cast ? 1.58 : 1.24) + .16, d + (cast ? .85 : .34), 1)
      shade.position.set(cast ? .12 + h * .08 : .025, cast ? .001 : .002, cast ? -.07 - h * .10 : -.01)
      group.add(shade)
    }
    return { group, w: w + (sculpture ? .09 : 0), h: h + bottom, d: d + .09 }
  })

  function layout() {
    const { width, height } = canvas.getBoundingClientRect()
    if (!width || !height) return
    const aspect = width / height
    const cellW = pieces.reduce((max, p) => Math.max(max, p.w + .44), 1.05)
    const cellH = pieces.reduce((max, p) => Math.max(max, p.h * run + p.d * rise + .39), 1)
    // Choose the row count that gives the largest readable projection at this viewport.
    let columns = 1, best = Infinity
    for (let c = 1; c <= pieces.length; c++) {
      const span = Math.max(c * cellW / aspect, Math.ceil(pieces.length / c) * cellH)
      if (span < best) { best = span; columns = c }
    }
    const rows = Math.ceil(pieces.length / columns)
    const viewH = Math.max(rows * cellH * 1.09, columns * cellW / aspect * 1.08, 2.05)
    const viewW = viewH * aspect
    const centerY = .55
    const cameraDistance = Math.max(viewH, viewW, rows * cellH / rise) * 2 + 10
    camera.far = cameraDistance * 3
    camera.position.set(0, centerY + cameraDistance * rise, cameraDistance * run)
    camera.lookAt(0, centerY, 0)
    camera.left = -viewW / 2; camera.right = viewW / 2
    camera.top = viewH / 2; camera.bottom = -viewH / 2
    camera.updateProjectionMatrix()
    camera.updateMatrixWorld()
    pieces.forEach(({ group, w, h, d }, i) => {
      const row = Math.floor(i / columns)
      const rowLength = Math.min(columns, pieces.length - row * columns)
      group.position.set((i % columns - (rowLength - 1) / 2) * cellW, 0, (row - (rows - 1) / 2) * cellH / rise)
      group.rotation.y = -.15 + .047 * ((i * 7) % 4)
      group.updateMatrixWorld(true)
      const bounds = new THREE.Box2()
      for (const x of [-w / 2, w / 2]) for (const y of [0, h]) for (const z of [-d / 2, d / 2]) {
        const point = new THREE.Vector3(x, y, z).applyMatrix4(group.matrixWorld).project(camera)
        bounds.expandByPoint(new THREE.Vector2((point.x + 1) * 50, (1 - point.y) * 50))
      }
      position(i, { left: bounds.min.x, top: bounds.min.y, width: bounds.max.x - bounds.min.x, height: bounds.max.y - bounds.min.y, columns })
    })
    const backZ = Math.min(-.6, (centerY * -run - viewH * .39) / rise)
    const floorDepth = viewH / rise * 2 + 8
    floor.scale.set(viewW * 2 + 8, floorDepth, 1)
    floor.position.z = backZ + floorDepth / 2
    backWall.scale.set(viewW * 2 + 8, viewH * 2, 1)
    backWall.position.set(0, viewH, backZ - .01)
    const bandDepth = viewH * .13 / rise
    band.scale.set(floor.scale.x, bandDepth, 1)
    band.position.set(0, .0003, backZ + bandDepth / 2)
    renderer.setSize(width, height, false)
    render()
  }
  const observer = new ResizeObserver(layout)
  observer.observe(canvas)
  layout()

  const queue = thumbnails.entries()
  const resolution = Math.min(768, Math.max(96, Math.floor(Math.sqrt(8000000 / Math.max(1, thumbnails.size)))))
  async function loadNext() {
    for (let entry = queue.next(); alive && !entry.done; entry = queue.next()) {
      const [url, uses] = entry.value
      const img = new Image()
      img.crossOrigin = 'anonymous'; img.src = url
      try {
        await img.decode()
        if (!alive) return
        const factor = Math.min(1, resolution / Math.max(img.naturalWidth, img.naturalHeight))
        const tile = document.createElement('canvas')
        tile.width = Math.max(1, Math.round(img.naturalWidth * factor))
        tile.height = Math.max(1, Math.round(img.naturalHeight * factor))
        const context = tile.getContext('2d')!
        context.imageSmoothingQuality = 'high'
        context.drawImage(img, 0, 0, tile.width, tile.height)
        const map = new THREE.CanvasTexture(tile)
        map.colorSpace = THREE.SRGBColorSpace
        map.anisotropy = Math.min(4, renderer.capabilities.getMaxAnisotropy())
        const aspect = img.naturalWidth / img.naturalHeight
        for (const { mesh, width, height } of uses) {
          mesh.scale.set(Math.min(width, height * aspect), Math.min(height, width / aspect), 1)
          mesh.material.map = map; mesh.material.needsUpdate = true; mesh.visible = true
        }
        render()
      } catch { /* Keep the measured mount selectable when an original is unavailable. */ }
    }
  }
  for (let i = 0; i < 4; i++) void loadNext()
  return () => {
    alive = false
    observer.disconnect()
    cancelAnimationFrame(frame)
    disposeObject(scene)
    renderer.dispose()
    renderer.forceContextLoss()
  }
}
