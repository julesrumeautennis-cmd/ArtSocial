import * as THREE from 'three'
import { estimateStudy } from './silhouette'
import type { Artwork, GalleryProps, Placement, Surface } from '../core/types'
import { box, disposeObject, surfacePoint, wallAngle } from './space'
import { museumLabel } from './museumLabel'
import { hasLabelText } from './labelTypography'

const mat = (color: number, roughness = .7) => new THREE.MeshStandardMaterial({ color, roughness })
const plane = (width: number, height: number, material: THREE.Material) => new THREE.Mesh(new THREE.PlaneGeometry(width, height), material)
const metres = (n: number | undefined, fallback: number) => n !== undefined && Number.isFinite(n) && n > 0 ? n / 100 : fallback

function canvasTexture(width: number, height: number, draw: (ctx: CanvasRenderingContext2D) => void) {
  const canvas = document.createElement('canvas')
  canvas.width = width
  canvas.height = height
  const ctx = canvas.getContext('2d')
  if (ctx) draw(ctx)
  return new THREE.CanvasTexture(canvas)
}

function caption(text: string, width: number, height: number, paper = true) {
  const rows = text.split(/\r?\n/)
  const pxWidth = 768, pxHeight = Math.max(24, Math.min(1536, Math.round(pxWidth * height / width)))
  const texture = canvasTexture(pxWidth, pxHeight, ctx => {
    if (paper) {
      ctx.fillStyle = '#f8f6ef'
      ctx.fillRect(0, 0, pxWidth, pxHeight)
    }
    let font = Math.min(70, Math.max(14, Math.floor(pxHeight * .38)))
    const margin = paper ? 24 : 10
    function wrap(size: number) {
      ctx.font = '500 ' + size + 'px Arial, sans-serif'
      const lines: string[] = []
      for (const row of rows) {
        let line = ''
        for (const word of row.split(/\s+/)) {
          const next = line ? line + ' ' + word : word
          if (line && ctx.measureText(next).width > pxWidth - margin * 2) { lines.push(line); line = word }
          else line = next
        }
        lines.push(line)
      }
      return lines
    }
    let lines = wrap(font)
    while (font > 8 && lines.length * font * 1.23 > pxHeight * .9) lines = wrap(--font)
    ctx.fillStyle = '#24241f'
    ctx.textBaseline = 'top'
    const top = (pxHeight - lines.length * font * 1.23) / 2
    lines.forEach((line, i) => ctx.fillText(line, margin, top + i * font * 1.23, pxWidth - 2 * margin))
  })
  texture.colorSpace = THREE.SRGBColorSpace
  return plane(width, height, new THREE.MeshBasicMaterial({ map: texture, transparent: !paper, depthWrite: paper }))
}

function shadow(width: number, height: number, floor = false) {
  const texture = canvasTexture(80, 80, ctx => {
    if (!floor) {
      ctx.shadowColor = 'rgba(49,38,27,.48)'
      ctx.shadowBlur = 3.5
      ctx.fillStyle = '#382e24'
      ctx.fillRect(6, 6, 68, 68)
      return
    }
    const g = ctx.createRadialGradient(40, 40, 6, 40, 40, 39)
    g.addColorStop(0, 'rgba(37,29,21,.32)')
    g.addColorStop(.73, 'rgba(37,29,21,.13)')
    g.addColorStop(1, 'rgba(37,29,21,0)')
    ctx.fillStyle = g
    ctx.fillRect(0, 0, 80, 80)
  })
  const mesh = plane(width, height, new THREE.MeshBasicMaterial({ map: texture, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -1 }))
  mesh.raycast = () => {}
  if (floor) mesh.rotation.x = -Math.PI / 2
  return mesh
}

function finishTexture(technique: string) {
  const coarse = /impasto|oil|thick|knife/i.test(technique)
  const texture = canvasTexture(128, 128, ctx => {
    const image = ctx.createImageData(128, 128)
    for (let y = 0; y < 128; y++) {
      for (let x = 0; x < 128; x++) {
        const angle = Math.PI * 2 / 128
        const fibre = coarse
          ? Math.sin(x * angle * 12 + Math.sin(y * angle * 3) * 3) * Math.cos(y * angle * 6)
          : (Math.sin(x * angle * 31) + Math.cos(y * angle * 28)) * .45
        const i = (y * 128 + x) * 4
        image.data[i] = image.data[i + 1] = image.data[i + 2] = 126 + fibre * 60
        image.data[i + 3] = 255
      }
    }
    ctx.putImageData(image, 0, 0)
  })
  texture.wrapS = texture.wrapT = THREE.RepeatWrapping
  return { texture, amount: coarse ? .0015 : .00032 }
}

interface LoadContext {
  manager: THREE.LoadingManager
  textureLimit?: number
  anisotropy?: number
  alive: () => boolean
  invalidate: () => void
  error: (message: string) => void
  study: (message: string) => void
}

function imageFace(work: Artwork, url: string, width: number, height: number, ctx: LoadContext, paint = false, inset = 0) {
  const group = new THREE.Group()
  const relief = paint ? finishTexture(work.texture || '') : undefined
  const material = relief
    ? new THREE.MeshPhongMaterial({ bumpMap: relief.texture, bumpScale: relief.amount, specular: 0x343330, shininess: 28 })
    : new THREE.MeshBasicMaterial()
  material.toneMapped = false
  if (relief) relief.texture.repeat.set(Math.max(1, width * 8), Math.max(1, height * 8))
  const fit = { value: new THREE.Vector2(1, 1) }
  const paper = { value: new THREE.Color(0xf4f1ea) }
  // One opaque face draws both the paper and the unlit sRGB photograph. There
  // is no second polygon underneath the print or behind the exposed mat.
  material.onBeforeCompile = shader => {
    shader.uniforms.printFit = fit
    shader.uniforms.paperColor = paper
    shader.fragmentShader = 'uniform vec2 printFit;\nuniform vec3 paperColor;\n' + shader.fragmentShader
    shader.fragmentShader = shader.fragmentShader.replace('#include <map_fragment>', `
      float printCoverage = 0.0;
      #ifdef USE_MAP
        vec2 printUv = (vMapUv - 0.5) / printFit + 0.5;
        vec2 footprint = max(fwidth(printUv), vec2(0.000001));
        vec2 edgePixels = min(printUv, 1.0 - printUv) / footprint;
        printCoverage = clamp(min(edgePixels.x, edgePixels.y) + 0.5, 0.0, 1.0);
        vec4 ink = texture2D(map, printUv);
        diffuseColor.rgb = mix(paperColor, ink.rgb, printCoverage * ink.a);
      #else
        diffuseColor.rgb = paperColor;
      #endif
    `)
    if (paint) {
      shader.fragmentShader = shader.fragmentShader.replace('#include <opaque_fragment>',
        'outgoingLight = diffuseColor.rgb + reflectedLight.directSpecular * (0.12 * printCoverage);\n#include <opaque_fragment>')
    }
  }
  material.customProgramCacheKey = () => paint ? 'gallery-painted-print' : 'gallery-photographic-print'
  const face = plane(width, height, material)
  group.add(face)
  function missing() {
    if (!ctx.alive()) return
    group.remove(face)
    disposeObject(face)
    group.add(caption('Image unavailable', width, height))
    ctx.error('An artwork image could not be loaded.')
    ctx.invalidate()
  }
  if (!url) { missing(); return group }
  const image = new THREE.TextureLoader(ctx.manager).load(url, texture => {
    if (!ctx.alive()) { texture.dispose(); return }
    const source = texture.image
    const ratio = source.naturalWidth / source.naturalHeight
    const availableW = width - 2 * inset, availableH = height - 2 * inset
    fit.value.set(Math.min(availableW, availableH * ratio) / width, Math.min(availableH, availableW / ratio) / height)
    const scale = Math.min(1, (ctx.textureLimit ?? 2048) / Math.max(source.naturalWidth, source.naturalHeight))
    if (scale < 1) {
      const display = document.createElement('canvas')
      display.width = Math.max(1, Math.round(source.naturalWidth * scale))
      display.height = Math.max(1, Math.round(source.naturalHeight * scale))
      const graphics = display.getContext('2d')
      if (graphics) {
        graphics.imageSmoothingQuality = 'high'
        graphics.drawImage(source, 0, 0, display.width, display.height)
        const displayTexture: THREE.Texture<HTMLImageElement | HTMLCanvasElement> = texture
        displayTexture.image = display
        displayTexture.needsUpdate = true
      }
    }
    ctx.invalidate()
  }, undefined, missing)
  image.colorSpace = THREE.SRGBColorSpace
  image.wrapS = image.wrapT = THREE.ClampToEdgeWrapping
  image.minFilter = THREE.LinearMipmapLinearFilter
  image.magFilter = THREE.LinearFilter
  image.anisotropy = ctx.anisotropy ?? 8
  material.map = image
  return group
}

// Sweep the mitred frame section around four corners. The continuous ring
// closes the outside and the reveal without boxes intersecting at their joints.
function moulding(width: number, height: number, depth: number, edge: number, painted: boolean) {
  const bevel = Math.min(.0018, edge * .2, depth * .15)
  const sections = [[0, bevel], [0, depth - bevel], [bevel, depth], [edge - bevel, depth],
    [edge, depth - bevel], [edge, 0], [bevel, 0], [0, bevel]]
  const points: number[] = [], colors: number[] = []
  const finish = new THREE.Color(painted ? 0xac8a61 : 0x302f2b)
  const reflectance = [.82, 1.08, 1.0, .78, .57, .60, .72]
  function corner(i: number, inset: number, z: number) {
    return [(i === 1 || i === 2 ? 1 : -1) * (width / 2 - inset), (i >= 2 ? 1 : -1) * (height / 2 - inset), z]
  }
  for (let band = 0; band < sections.length - 1; band++) {
    const [a, za] = sections[band], [b, zb] = sections[band + 1]
    for (let i = 0; i < 4; i++) {
      const j = (i + 1) % 4
      const quad = [corner(i, a, za), corner(j, a, za), corner(j, b, zb), corner(i, b, zb)]
      const shade = reflectance[band] * (i % 2 ? .94 : 1)
      for (const k of [0, 1, 2, 0, 2, 3]) { points.push(...quad[k]); colors.push(finish.r * shade, finish.g * shade, finish.b * shade) }
    }
  }
  const geometry = new THREE.BufferGeometry()
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(points, 3))
  geometry.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3))
  geometry.computeVertexNormals()
  return new THREE.Mesh(geometry, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: painted ? .48 : .39 }))
}

function frame(work: Artwork, ctx: LoadContext, width: number, height: number, depth: number, inStorage: boolean) {
  const group = new THREE.Group()
  const painted = work.medium === 'painting'
  const edge = Math.min(painted ? .011 : .015, width * .028, height * .028)
  const innerW = width - 2 * edge, innerH = height - 2 * edge
  group.add(moulding(width, height, depth, edge, painted))
  const front = imageFace(work, work.image, innerW, innerH, ctx, painted, Math.min(painted ? .002 : .008, innerW * .015, innerH * .015))
  front.position.z = depth - Math.min(.002, depth * .16)
  group.add(front)
  const barDepth = Math.min(.009, depth * .27)
  // The back faces away from the print. A recessed canvas back leaves space
  // for its stretcher, all inside the frame's recorded x/y/z envelope.
  const backing = plane(innerW, innerH, mat(painted ? 0xb1a183 : 0x958e7c))
  backing.rotation.y = Math.PI
  backing.position.z = painted ? barDepth + depth * .02 : Math.min(.001, depth * .04)
  group.add(backing)
  if (painted && inStorage) {
    const wood = mat(0xb59a73)
    const thickness = Math.min(.047, innerW / 8, innerH / 8)
    for (const sign of [-1, 1]) {
      box(group, wood, thickness, innerH, barDepth, sign * (innerW - thickness) / 2, 0, barDepth / 2)
      box(group, wood, innerW - thickness * 2, thickness, barDepth, 0, sign * (innerH - thickness) / 2, barDepth / 2)
    }
    if (width > .6) box(group, wood, thickness, innerH - thickness * 2, barDepth, 0, 0, barDepth / 2)
  }
  if (!inStorage) {
    const rear = shadow(width / .85, height / .85)
    rear.position.set(.009, -.013, .0003)
    group.add(rear)
  }
  return group
}

function sculpture(work: Artwork, ctx: LoadContext, w: number, h: number, d: number, plan: boolean, photo: string) {
  const group = new THREE.Group()
  const shade = shadow(w * 1.42, d * 1.48, true)
  shade.position.y = .002
  group.add(shade)
  const study = new THREE.Group()
  group.add(study)
  function photoOnly() {
    ctx.study('Photographic study · Supplied views only')
    const url = photo || work.image || work.views?.[0] || ''
    const bounds = new THREE.BoxGeometry(w, h, d)
    const corners = new THREE.EdgesGeometry(bounds)
    bounds.dispose()
    const outline = new THREE.LineSegments(corners, new THREE.LineBasicMaterial({ color: 0x706b60, transparent: true, opacity: .42 }))
    outline.position.y = h / 2
    study.add(outline)
    const image = imageFace(work, url, w, plan ? d : h, ctx)
    if (plan) { image.rotation.x = -Math.PI / 2; image.position.y = h + .002 }
    else image.position.set(0, h / 2, d / 2 + .001)
    study.add(image)
    const tagWidth = Math.min(.5, Math.max(.27, w))
    const note = caption('Photographic study', tagWidth, tagWidth * .14)
    note.rotation.x = -Math.PI / 2
    note.position.set(0, .004, d / 2 + .055)
    study.add(note)
    ctx.invalidate()
  }
  async function showStudy() {
    const front = work.image || work.views?.[0]
    if (!front) { photoOnly(); return }
    try {
      const result = await estimateStudy(front, work.views?.find(v => v !== front), w, h, d, ctx.manager, ctx.alive)
      if (!ctx.alive()) { if (result) disposeObject(result.mesh); return }
      if (!result) { photoOnly(); return }
      study.add(result.mesh)
      const message = result.side ? 'Estimated volume · Second view used as a side projection' : 'Estimated volume · Unseen surfaces shown in grey'
      ctx.study(message)
      const note = caption('Estimated volume', Math.min(.44, Math.max(.23, w)), .048)
      note.rotation.x = -Math.PI / 2
      note.position.set(0, .004, d / 2 + .044)
      study.add(note)
      ctx.invalidate()
    } catch { if (ctx.alive()) photoOnly() }
  }
  if (work.model) {
    const modelUrl = work.model
    import('./model').then(({ loadModel }) => ctx.alive() ? loadModel(modelUrl, ctx.manager) : null).then(gltf => {
      if (!gltf) return
      if (!ctx.alive()) { disposeObject(gltf.scene); return }
      const bounds = new THREE.Box3().setFromObject(gltf.scene, true)
      const size = bounds.getSize(new THREE.Vector3()), center = bounds.getCenter(new THREE.Vector3())
      if (bounds.isEmpty() || Math.min(size.x, size.y, size.z) <= 0) {
        disposeObject(gltf.scene)
        ctx.error('The sculpture model has no usable volume. Showing its photographic study.')
        showStudy()
        return
      }
      const scaled = new THREE.Group()
      scaled.scale.set(w / size.x, h / size.y, d / size.z)
      gltf.scene.position.sub(new THREE.Vector3(center.x, bounds.min.y, center.z))
      scaled.add(gltf.scene)
      group.add(scaled)
      ctx.invalidate()
    }).catch(() => {
      if (!ctx.alive()) return
      ctx.error('A sculpture model is unavailable. Showing its photographic study.')
      showStudy()
    })
  } else showStudy()
  return group
}

export function buildWorks(props: GalleryProps, ctx: LoadContext, storagePhoto?: string) {
  const group = new THREE.Group()
  const colliders: THREE.Box3[] = []
  const byId = new Map(props.artworks.map(w => [w.id, w]))
  const storage = props.mode === 'storage'
  const selected = byId.get(props.activeArtworkId || '') || props.artworks[0]
  const placements: Placement[] = storage
    ? selected ? [{ id: 'study', surface: 'floor', x: 0, y: 0, artworkId: selected.id }] : []
    : props.placements
  const labelCount = placements.filter(hasLabelText).length
  const labelPixels = Math.min(1200, ctx.textureLimit ?? 1200, Math.floor(Math.sqrt(6e6 / Math.max(1, labelCount))))
  for (const p of placements) {
    if (props.mode === 'wall' && p.surface !== (props.wall || 'north')) continue
    if (props.mode === 'floor' && p.surface !== 'floor') continue
    const work = byId.get(p.artworkId || '')
    let item: THREE.Object3D
    if (work) {
      const w = metres(work.width, .5), h = metres(work.height, .5), d = metres(work.depth, work.medium === 'sculpture' ? w : .027)
      item = work.medium === 'sculpture'
        ? sculpture(work, ctx, w, h, d, props.mode === 'floor', storagePhoto || '')
        : frame(work, ctx, w, h, d, storage)
      if (!storage) {
        item.position.copy(surfacePoint(p.surface, p.x, p.y, 0))
        if (p.surface !== 'floor') {
          item.rotation.y = wallAngle[p.surface]
          if (work.medium === 'sculpture') {
            item.translateY(-h / 2)
            item.translateZ(d / 2)
          }
        } else if (work.medium !== 'sculpture') item.rotation.x = -Math.PI / 2
        else {
          colliders.push(new THREE.Box3(
            item.position.clone().add(new THREE.Vector3(-w / 2 - .18, 0, -d / 2 - .18)),
            item.position.clone().add(new THREE.Vector3(w / 2 + .18, h, d / 2 + .18)),
          ))
        }
      } else if (work.medium !== 'sculpture') item.position.y = h / 2
      item.userData.artworkId = work.id
    } else if (p.text) {
      const label = museumLabel(p.text, metres(p.width, .55), metres(p.height, .2), p.surface, { ...ctx, textureLimit: labelPixels })
      label.mountAt(p.x, p.y)
      item = label.group
      item.userData.mountLabel = label.mountAt
      item.position.copy(surfacePoint(p.surface, p.x, p.y))
      if (p.surface === 'floor') item.rotation.x = -Math.PI / 2
      else item.rotation.y = wallAngle[p.surface]
    } else continue
    item.userData.mountOffset = item.position.clone().sub(surfacePoint(p.surface, p.x, p.y))
    item.userData.placementId = p.id
    item.userData.surface = p.surface satisfies Surface
    group.add(item)
  }
  return { group, colliders }
}
