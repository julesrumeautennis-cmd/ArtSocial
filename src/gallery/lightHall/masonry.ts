import * as THREE from 'three'
import { Faces, type V3, type UV } from '../museumGeometry'
import { W, plasterZ } from '../space'

export const portal = { left: -8.54, right: -6.91, head: 3.02, depth: 1.34 }
const beds = [
  0,
  0.46,
  1.03,
  1.53,
  2.02,
  2.56,
  portal.head,
  3.58,
  4.16,
  4.69,
  5.26,
  5.78,
  6.36,
  6.89,
  7.48,
  8.04,
  8.65,
]
const grit = (seed: number) => THREE.MathUtils.euclideanModulo(Math.sin(seed * 91.271 + 0.4) * 38196.73, 1)

// Each stock face is a crop inside one photographed stone. Short returns use a
// correspondingly small part of the face; the grain keeps its physical scale.
export function stoneUV(index: number, s: number, t: number): UV {
  return [((index % 3) + 0.012 + s * 0.976) / 3, (3 - Math.floor(index / 3) + 0.016 + t * 0.968) / 4]
}

interface Cut {
  left: number
  right: number
  run: number
}

function block(f: Faces, at: V3, u: V3, v: V3, seed: number, value: number, cut?: Cut) {
  const w = Math.hypot(...u),
    h = Math.hypot(...v)
  const normal = new THREE.Vector3(...u).cross(new THREE.Vector3(...v)).normalize()
  const field = grit(seed),
    warmth = grit(seed + 11),
    index = Math.floor(12 * grit(seed + 9))
  const face = new THREE.Color(1.01 + warmth * 0.035, 1.008, 1.035 - warmth * 0.043).multiplyScalar(
    value * (0.92 + field * 0.14)
  )
  const bed = new THREE.Color(0.71, 0.72, 0.705).multiplyScalar(value)
  const uvWidth = Math.min((cut?.run ?? w) / 1.3, 1),
    uvHeight = Math.min(h / 0.65, 1)
  const point = (x: number, y: number, depth: number): V3 => [
    at[0] + (x / w) * u[0] + (y / h) * v[0] + normal.x * depth,
    at[1] + (x / w) * u[1] + (y / h) * v[1] + normal.y * depth,
    at[2] + (x / w) * u[2] + (y / h) * v[2] + normal.z * depth,
  ]
  const tex = ([x, y]: UV) => {
    const s = (1 - uvWidth) * field + uvWidth * ((x + (cut?.left ?? 0)) / (cut?.run ?? w))
    const t = (1 - uvHeight) * warmth + (uvHeight * y) / h
    return stoneUV(index, field < 0.5 ? 1 - s : s, t)
  }
  const coords = (inset: number): UV[] => {
    const l = cut && cut.left > 0.00001 ? 0 : inset
    const r = cut && cut.right > 0.00001 ? w : w - inset
    return [
      [l, inset],
      [r, inset],
      [r, h - inset],
      [l, h - inset],
    ]
  }
  // A 3.4 mm lime joint sits 4 mm behind the face. Neighbouring blocks each
  // supply half the joint, then a small eased edge and their own setting depth.
  const rings = [coords(0), coords(0.0017), coords(0.0042)]
  const depths = [-0.0045, -0.0045, (field - 0.5) * 0.0018]
  const geo = rings.map((r, k) => r.map(([x, y]) => point(x, y, depths[k])))
  const uv = rings.map((r) => r.map(tex))
  f.quad(geo[2][0], geo[2][1], geo[2][2], geo[2][3], face, uv[2])
  for (let k = 0; k < 2; k++) {
    for (let i = 0; i < 4; i++) {
      const j = (i + 1) % 4
      if ((i === 1 && cut && cut.right > 0.00001) || (i === 3 && cut && cut.left > 0.00001)) continue
      f.quad(
        geo[k][i],
        geo[k][j],
        geo[k + 1][j],
        geo[k + 1][i],
        k === 0 ? bed : face.clone().multiplyScalar(i === 2 ? 0.94 : 0.88),
        [uv[k][i], uv[k][j], uv[k + 1][j], uv[k + 1][i]]
      )
    }
  }
}

function course(
  row: number,
  seed: number,
  left: number,
  right: number,
  stone: (l: number, r: number, id: number) => void
) {
  const span = right - left
  const count = Math.max(1, Math.round(span / 1.24))
  let start = left
  for (let i = 0; i < count; i++) {
    const id = seed + row * 57 + i * 1.71
    const stagger = row % 2 ? -0.25 : 0.18
    const end = i === count - 1 ? right : left + (span / count) * (i + 1 + stagger + 0.25 * (grit(id) - 0.5))
    stone(start, end, id)
    start = end
  }
}

export function dressedWall(
  f: Faces,
  left: number,
  right: number,
  height: number,
  seed: number,
  northStart?: number,
  face = plasterZ
) {
  for (let row = 0; row < beds.length - 1 && beds[row] < height; row++) {
    const y = beds[row],
      h = Math.min(height, beds[row + 1]) - y
    const lay = (l: number, r: number, id: number) => {
      const a = Math.max(l, left),
        b = Math.min(r, right)
      if (b - a <= 0.001) return
      block(f, [a, y, face], [b - a, 0, 0], [0, h, 0], id, 1, { left: a - l, right: r - b, run: r - l })
    }
    if (northStart === undefined) {
      course(row, seed, left, right, lay)
    } else {
      // The long north face is split into editable and architectural meshes at
      // x = -6.065. A stone crossing that boundary still has one continuous face.
      const end = W / 2 - plasterZ
      if (y < portal.head) {
        course(row, seed + 230, northStart, portal.left, lay)
        course(row, seed, portal.right, end, lay)
      } else if (y === portal.head) {
        const bearing = 0.26
        course(row, seed + 230, northStart, portal.left - bearing, lay)
        lay(portal.left - bearing, portal.right + bearing, seed + 890)
        course(row, seed, portal.right + bearing, end, lay)
      } else course(row, seed, northStart, end, lay)
    }
  }
}

export function stoneReveal(f: Faces, seed: number) {
  const { left, right, head, depth } = portal
  // The stone skins have recessed beds. Build the continuous rough opening
  // behind them so the oblique sun cannot leak between perpendicular stones.
  const inset = 0.012,
    l = left - inset,
    r = right + inset,
    h = head + inset
  const z = plasterZ - inset,
    back = plasterZ - depth - 0.05
  const bedding = new THREE.Color(0.72, 0.71, 0.68)
  f.quad([l, 0, back], [l, 0, z], [l, h, z], [l, h, back], bedding)
  f.quad([r, 0, z], [r, 0, back], [r, h, back], [r, h, z], bedding)
  f.quad([l, h, back], [r, h, back], [r, h, z], [l, h, z], bedding)
  f.quad([l - 0.35, 0, z], [l, 0, z], [l, h + 0.35, z], [l - 0.35, h + 0.35, z], bedding)
  f.quad([r, 0, z], [r + 0.35, 0, z], [r + 0.35, h + 0.35, z], [r, h + 0.35, z], bedding)
  f.quad([l, h, z], [r, h, z], [r, h + 0.35, z], [l, h + 0.35, z], bedding)
  for (let row = 0; beds[row] < head; row++) {
    const y = beds[row],
      h = beds[row + 1] - y
    const header = row % 2 === 0 ? 0.35 : 0.54
    for (const side of [-1, 1]) {
      const x = side === -1 ? left : right
      const id = (side === -1 ? seed + 230 : seed) + row * 57
      for (const [d0, d1, key] of [
        [0, header, id],
        [header, depth, id + 616],
      ]) {
        const start = side === -1 ? d0 : d1
        block(f, [x, y, plasterZ - start], [0, 0, side * (d1 - d0)], [0, h, 0], key, 0.98)
      }
    }
  }
  block(f, [left, head, plasterZ - depth], [right - left, 0, 0], [0, 0, depth], seed + 890, 0.98)
  block(f, [left, 0, plasterZ], [right - left, 0, 0], [0, 0, -depth], seed + 617, 0.93)
}

export function dressedPier(
  f: Faces,
  x: number,
  w: number,
  front: number,
  back: number,
  height: number,
  seed: number
) {
  for (let row = 0; beds[row] < height; row++) {
    const y = beds[row],
      h = Math.min(height, beds[row + 1]) - y,
      id = seed + row * 57
    block(f, [x - w / 2, y, front], [w, 0, 0], [0, h, 0], id, 1)
    block(f, [x - w / 2, y, back], [0, 0, front - back], [0, h, 0], id, 0.98)
    block(f, [x + w / 2, y, front], [0, 0, back - front], [0, h, 0], id, 0.98)
  }
}
