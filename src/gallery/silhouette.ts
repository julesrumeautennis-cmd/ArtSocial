import * as THREE from 'three'
import { MarchingCubes } from 'three/examples/jsm/objects/MarchingCubes.js'

interface Mask {
  data: Uint8Array
  width: number
  height: number
  left: number
  top: number
  right: number
  bottom: number
  rows: { lo: number, hi: number }[]
}

function readMask(image: HTMLImageElement): Mask | null {
  const canvas = document.createElement('canvas')
  const scale = Math.min(1, 168 / Math.max(image.naturalWidth, image.naturalHeight))
  const w = canvas.width = Math.max(1, Math.round(image.naturalWidth * scale))
  const h = canvas.height = Math.max(1, Math.round(image.naturalHeight * scale))
  if (Math.min(w, h) < 9) return null
  const ctx = canvas.getContext('2d', { willReadFrequently: true })
  if (!ctx) return null
  ctx.drawImage(image, 0, 0, w, h)
  const pixels = ctx.getImageData(0, 0, w, h).data
  const data = new Uint8Array(w * h)
  const boundary: number[] = []
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    if (!x || !y || x === w - 1 || y === h - 1) boundary.push((x + y * w) * 4)
  }
  if (boundary.filter(i => pixels[i + 3] < 40).length > boundary.length * .45) {
    for (let i = 0; i < data.length; i++) data[i] = Number(pixels[4 * i + 3] > 96)
  } else {
    const bg = [0, 1, 2].map(ch => boundary.map(i => pixels[i + ch]).sort((a, b) => a - b)[Math.floor(boundary.length / 2)])
    const diff = (i: number) => Math.max(...bg.map((b, ch) => Math.abs(pixels[i + ch] - b)))
    const deviations = boundary.map(diff).sort((a, b) => a - b)
    // A complex border gives no reliable separation between object and surroundings.
    if (deviations[Math.floor(deviations.length * .83)] > 26) return null
    const threshold = Math.max(22, deviations[Math.floor(deviations.length * .85)] * 1.7 + 8)
    for (let i = 0; i < data.length; i++) data[i] = Number(pixels[4 * i + 3] > 96 && diff(4 * i) > threshold)
  }
  // Drop isolated compression specks and retain genuine disjoint components and holes.
  const visited = new Uint8Array(data.length), queue = new Int32Array(data.length)
  const minArea = Math.max(3, Math.round(data.length * .0018))
  for (let from = 0; from < data.length; from++) {
    if (!data[from] || visited[from]) continue
    let head = 0, tail = 1
    queue[0] = from; visited[from] = 1
    while (head < tail) {
      const i = queue[head++], x = i % w
      for (const j of [x ? i - 1 : -1, x < w - 1 ? i + 1 : -1, i - w, i + w]) {
        if (j >= 0 && j < data.length && data[j] && !visited[j]) { visited[j] = 1; queue[tail++] = j }
      }
    }
    if (tail < minArea) for (let j = 0; j < tail; j++) data[queue[j]] = 0
  }
  let left = w, right = 0, top = h, bottom = 0, count = 0
  const rows = Array.from({ length: h }, () => ({ lo: w, hi: -1 }))
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    if (!data[x + y * w]) continue
    count++; left = Math.min(left, x); right = Math.max(right, x); top = Math.min(top, y); bottom = Math.max(bottom, y)
    rows[y].lo = Math.min(rows[y].lo, x); rows[y].hi = Math.max(rows[y].hi, x)
  }
  if (count < data.length * .022 || count > data.length * .94 || right - left < 5 || bottom - top < 5) return null
  return { data, width: w, height: h, left, right, top, bottom, rows }
}

function at(mask: Mask, u: number, v: number) {
  const x = Math.round(mask.left + u * (mask.right - mask.left))
  const y = Math.round(mask.bottom - v * (mask.bottom - mask.top))
  return { x, row: mask.rows[y], inside: mask.data[x + y * mask.width] === 1 }
}

const N = 44, MARGIN = 3, SPAN = N - MARGIN * 2 - 1
// A bounded visual hull with elliptical horizontal sections. The front mask cuts
// through every slice, retaining photographed perforations down to grid resolution.
function hull(front: Mask, side: Mask | null) {
  const material = new THREE.MeshBasicMaterial()
  const iso = new MarchingCubes(N, material, false, false, 22000)
  iso.isolation = 0
  iso.field.fill(-1)
  for (let y = MARGIN; y < N - MARGIN; y++) {
    const v = (y - MARGIN) / SPAN
    for (let x = MARGIN; x < N - MARGIN; x++) {
      const u = (x - MARGIN) / SPAN
      const f = at(front, u, v)
      if (!f.inside) continue
      const rx = Math.max(1, (f.row.hi - f.row.lo + 1) / 2)
      const nx = (f.x - (f.row.lo + f.row.hi) / 2) / rx
      for (let z = MARGIN; z < N - MARGIN; z++) {
        const t = (z - MARGIN) / SPAN
        let nz: number
        if (side) {
          const s = at(side, 1 - t, v)
          if (!s.inside) continue
          nz = (s.x - (s.row.lo + s.row.hi) / 2) / Math.max(1, (s.row.hi - s.row.lo + 1) / 2)
        } else {
          const rowWidth = (2 * rx) / (front.right - front.left + 1)
          nz = (2 * t - 1) / Math.max(.12, Math.sqrt(rowWidth))
        }
        iso.field[x + y * N + z * N * N] = THREE.MathUtils.clamp((1 - nx * nx - nz * nz) * 5 + .03, -1, 1)
      }
    }
  }
  iso.update()
  const count = Math.min(iso.count, iso.positionArray.length / 3)
  const geo = new THREE.BufferGeometry()
  geo.setAttribute('position', new THREE.BufferAttribute(iso.positionArray.slice(0, count * 3), 3))
  geo.setAttribute('normal', new THREE.BufferAttribute(iso.normalArray.slice(0, count * 3), 3))
  iso.geometry.dispose(); material.dispose()
  if (count < 18 || iso.count > count) { geo.dispose(); return null }
  geo.normalizeNormals()
  return geo
}

function projectedMesh(geo: THREE.BufferGeometry, front: Mask, texture: THREE.Texture, side: Mask | null, sideTexture: THREE.Texture | null, width: number, height: number, depth: number) {
  geo.computeBoundingBox()
  const bounds = geo.boundingBox!, size = bounds.getSize(new THREE.Vector3())
  const p = geo.attributes.position, n = geo.attributes.normal
  const uvs = new Float32Array(p.count * 2)
  // Three contiguous material groups keep rendering cost independent of triangle count.
  const triangles: number[][] = [[], [], []]
  for (let i = 0; i < p.count; i += 3) {
    const nz = (n.getZ(i) + n.getZ(i + 1) + n.getZ(i + 2)) / 3
    const nx = (n.getX(i) + n.getX(i + 1) + n.getX(i + 2)) / 3
    const materialIndex = nz > .36 && (!side || nz >= nx) ? 0 : side && nx > .36 ? 1 : 2
    const mask = materialIndex === 1 && side ? side : front
    for (let j = i; j < i + 3; j++) {
      const x = (p.getX(j) - bounds.min.x) / size.x
      const y = (p.getY(j) - bounds.min.y) / size.y
      const z = (p.getZ(j) - bounds.min.z) / size.z
      uvs[j * 2] = (mask.left + (materialIndex === 1 ? 1 - z : x) * (mask.right - mask.left) + .5) / mask.width
      uvs[j * 2 + 1] = 1 - (mask.bottom - y * (mask.bottom - mask.top) + .5) / mask.height
      triangles[materialIndex].push(j)
    }
  }
  const indices = triangles.flat()
  geo.setIndex(indices)
  geo.setAttribute('uv', new THREE.BufferAttribute(uvs, 2))
  let start = 0
  triangles.forEach((set, i) => { if (set.length) geo.addGroup(start, set.length, i); start += set.length })
  geo.translate(-(bounds.min.x + bounds.max.x) / 2, -bounds.min.y, -(bounds.min.z + bounds.max.z) / 2)
  geo.scale(width / size.x, height / size.y, depth / size.z)
  return new THREE.Mesh(geo, [
    new THREE.MeshBasicMaterial({ map: texture, toneMapped: false }),
    new THREE.MeshBasicMaterial({ map: sideTexture, toneMapped: false }),
    new THREE.MeshStandardMaterial({ color: 0xb0ada3, roughness: .93 }),
  ])
}

export async function estimateStudy(frontUrl: string, sideUrl: string | undefined, width: number, height: number, depth: number, manager: THREE.LoadingManager, alive: () => boolean) {
  const loader = new THREE.TextureLoader(manager)
  const [texture, sideTexture] = await Promise.all([loader.loadAsync(frontUrl).catch(() => null), sideUrl ? loader.loadAsync(sideUrl).catch(() => null) : null])
  let used = false, usedSide = false
  try {
    if (!texture || !alive()) return null
    const front = readMask(texture.image)
    if (!front) return null
    const side = sideTexture ? readMask(sideTexture.image) : null
    const geometry = hull(front, side)
    if (!geometry) return null
    texture.colorSpace = THREE.SRGBColorSpace
    if (sideTexture) sideTexture.colorSpace = THREE.SRGBColorSpace
    const mesh = projectedMesh(geometry, front, texture, side, side ? sideTexture : null, width, height, depth)
    used = true; usedSide = !!side
    return { mesh, side: usedSide }
  } finally {
    if (!used) texture?.dispose()
    if (!usedSide) sideTexture?.dispose()
  }
}
