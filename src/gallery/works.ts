import * as THREE from 'three'
import { estimateStudy } from './silhouette'
import type { Artwork, GalleryProps, Placement, Surface } from '../core/types'
import { box, disposeObject, surfacePoint, wallAngle } from './space'

const mat = (color: number, roughness = .7) => new THREE.MeshStandardMaterial({ color, roughness })
const solid = (color: number) => new THREE.MeshBasicMaterial({ color })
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
  alive: () => boolean
  invalidate: () => void
  error: (message: string) => void
  study: (message: string) => void
}

function imageFace(work: Artwork, url: string, width: number, height: number, ctx: LoadContext, paint = false) {
  const group = new THREE.Group()
  const base = plane(width, height, solid(0xf4f1ea))
  group.add(base)
  if (!url) { group.add(caption('Image unavailable', width * .8, height * .2)); return group }
  const loader = new THREE.TextureLoader(ctx.manager)
  const imageMat = new THREE.MeshBasicMaterial({ color: 0xffffff, toneMapped: false })
  const face = plane(width, height, imageMat)
  face.position.z = .0003
  group.add(face)
  const image = loader.load(url, t => {
    if (!ctx.alive()) { t.dispose(); return }
    const source = t.image as HTMLImageElement
    const ratio = source.naturalWidth / source.naturalHeight
    const limit = ctx.textureLimit ?? 2048
    const scale = Math.min(1, limit / Math.max(source.naturalWidth, source.naturalHeight))
    if (scale < 1) {
      const display = document.createElement('canvas')
      display.width = Math.max(1, Math.round(source.naturalWidth * scale))
      display.height = Math.max(1, Math.round(source.naturalHeight * scale))
      const graphics = display.getContext('2d')
      if (graphics) {
        graphics.drawImage(source, 0, 0, display.width, display.height)
        const displayTexture: THREE.Texture<HTMLImageElement | HTMLCanvasElement> = t
        displayTexture.image = display
        displayTexture.needsUpdate = true
      }
    }
    if (ratio > 0) {
      face.scale.x = Math.min(1, height * ratio / width)
      face.scale.y = Math.min(1, width / ratio / height)
    }
    ctx.invalidate()
  }, undefined, () => {
    if (!ctx.alive()) return
    face.visible = false
    const note = caption('Image unavailable', width * .78, height * .25)
    note.position.z = .001
    group.add(note)
    ctx.error('An artwork image could not be loaded.')
    ctx.invalidate()
  })
  image.colorSpace = THREE.SRGBColorSpace
  image.anisotropy = 4
  imageMat.map = image
  if (paint) {
    const relief = finishTexture(work.texture || '')
    relief.texture.repeat.set(Math.max(1, width * 8), Math.max(1, height * 8))
    // An independent varnish layer keeps the source color image and its aspect intact.
    const varnish = plane(width, height, new THREE.MeshPhongMaterial({
      color: 0x000000, specular: 0x6f6a5e, shininess: 24, bumpMap: relief.texture,
      bumpScale: relief.amount, transparent: true, opacity: .17,
      blending: THREE.AdditiveBlending, depthWrite: false,
    }))
    varnish.position.z = .00065
    group.add(varnish)
  }
  return group
}

function frame(work: Artwork, ctx: LoadContext, width: number, height: number, depth: number, inStorage: boolean) {
  const group = new THREE.Group()
  const painted = work.medium === 'painting'
  const backing = mat(painted ? 0xb4a387 : 0x302e2a)
  const stretcherDepth = Math.min(.008, depth * .2)
  const front = depth - Math.min(.002, depth * .15)
  const backingDepth = front - stretcherDepth
  box(group, backing, width, height, backingDepth, 0, 0, stretcherDepth + backingDepth / 2)
  const edge = Math.min(painted ? .009 : .015, width * .025, height * .025)
  const gap = Math.min(.004, edge / 2)
  const innerWidth = width - 2 * (edge + gap), innerHeight = height - 2 * (edge + gap)
  const face = imageFace(work, work.image, innerWidth, innerHeight, ctx, painted)
  face.position.z = front
  group.add(face)
  if (!inStorage) {
    const rear = shadow(width / .85, height / .85)
    rear.position.set(.009, -.013, .0003)
    group.add(rear)
  }
  const rail = mat(painted ? 0xb09a7b : 0x282928, painted ? .52 : .36)
  const lip = depth
  for (const sign of [-1, 1]) {
    box(group, rail, edge, height, lip, sign * (width / 2 - edge / 2), 0, lip / 2)
    box(group, rail, width - edge * 2, edge, lip, 0, sign * (height / 2 - edge / 2), lip / 2)
  }
  // Exposed wood, stretcher bars and a brace become visible on the reverse in storage.
  const bar = mat(0xb59872)
  const thickness = Math.min(.047, width / 8, height / 8)
  if (painted) {
    for (const sign of [-1, 1]) {
      box(group, bar, thickness, height, stretcherDepth, sign * (width - thickness) / 2, 0, stretcherDepth / 2)
      box(group, bar, width - thickness * 2, thickness, stretcherDepth, 0, sign * (height - thickness) / 2, stretcherDepth / 2)
    }
    if (width > .6) box(group, bar, thickness, height - thickness * 2, stretcherDepth, 0, 0, stretcherDepth / 2)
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
      item = caption(p.text, metres(p.width, .55), metres(p.height, .2))
      item.position.copy(surfacePoint(p.surface, p.x, p.y, .0025))
      if (p.surface === 'floor') item.rotation.x = -Math.PI / 2
      else item.rotation.y = wallAngle[p.surface]
    } else continue
    item.userData.surface = p.surface satisfies Surface
    group.add(item)
  }
  return { group, colliders }
}
