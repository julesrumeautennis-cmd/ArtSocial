import * as THREE from 'three'
import { Faces, octagon, tint, type V3 } from './museumGeometry'
import { lightwell } from './museumLight'
import type { Chamber } from './museumPlan'

function interpolate(a: V3, b: V3, s: number): V3 {
  return [a[0] + (b[0] - a[0]) * s, a[1] + (b[1] - a[1]) * s, a[2] + (b[2] - a[2]) * s]
}

export function vaultedCeiling(room: Chamber, plaster: THREE.Material, detail: THREE.Material, glazing: THREE.Material) {
  const ceiling = new THREE.Group()
  const shell = new Faces(), ornament = new Faces(), sheets = new Faces()
  const { w, d, cut, sill, head } = lightwell(room)
  const base = room.spring, rim = base + .31
  const cornice = [
    [0, -.073, 0xc4b9a7], [.025, -.037, 0xe3dac9], [.045, -.037, 0xc7bcab],
    [.060, -.018, 0xdbd0bb], [.082, -.013, 0xa39683], [.098, .010, 0xe7dbc2],
    [.122, .018, 0xc7bba4], [.162, .050, 0xbdb29b], [.184, .071, 0xe3d6bf],
    [.2, .090, 0xa99270], [.218, .115, 0xd7c6a9], [.246, .119, 0xc4baa6],
    [.253, .169, 0x998e7c], [.281, .172, 0xeee5d3], [.301, .150, 0xc4b9a6],
    [.31, .148, 0xe9e0cf],
  ]
  const band = (inset: number, y: number) => octagon(room.width - 2 * inset, room.depth - 2 * inset, .01, base + y)
  for (let j = 0; j < cornice.length - 1; j++) {
    const [y, inset, color] = cornice[j], [ny, ni] = cornice[j + 1]
    ornament.skin(band(inset, y), band(ni, ny), tint(color))
  }

  const curve = (t: number, down = 0) => {
    const angle = t * Math.PI / 2, s = 1 - Math.cos(angle)
    const cw = THREE.MathUtils.lerp(room.width - .296, w + .22, s)
    const cd = THREE.MathUtils.lerp(room.depth - .296, d + .22, s)
    return octagon(cw, cd, .01 + (cut + .035 - .01) * s, rim + (sill - rim) * Math.sin(angle) - down)
  }
  const n = 20
  for (let row = 0; row < n; row++) {
    const t0 = row / n, t1 = (row + 1) / n, a = curve(t0), b = curve(t1)
    for (let side = 0; side < 8; side++) {
      const next = (side + 1) % 8
      const cell = [a[side], a[next], b[next], b[side]]
      const light = (t: number) => .86 + .15 * Math.sin(t * Math.PI * .93)
        + .034 * Math.cos(side * Math.PI / 4 + .45) - .08 * Math.exp(-t / .06)
      shell.quad(cell[0], cell[1], cell[2], cell[3],
        [tint(0xf1eadc, light(t0)), tint(0xf1eadc, light(t0)), tint(0xf1eadc, light(t1)), tint(0xf1eadc, light(t1))])
    }
  }
  // Fine double beads bound plaster fields bowed up the cove. Profile relief
  // and short shadows remain legible when seen from below at visitor height.
  for (const t of [.145, .17, .78, .81]) {
    ornament.skin(curve(t, .009), curve(t + .009, .015), tint(t < .2 ? 0xb2a58c : 0xcabb9d))
    ornament.skin(curve(t + .009, .015), curve(t + .018, .008), tint(0xf2ebdb))
  }
  const foot = curve(.17), top = curve(.79)
  for (let side = 0; side < 8; side++) {
    const next = (side + 1) % 8
    const length = Math.hypot(top[next][0] - top[side][0], top[next][2] - top[side][2])
    const parts = Math.max(1, Math.round(length / 1.34))
    for (let k = 0; k < parts; k++) {
      const u = k / parts
      const width = .025 / Math.max(.5, Math.hypot(foot[next][0] - foot[side][0], foot[next][2] - foot[side][2]))
      for (let j = 0; j < 12; j++) {
        const a = curve(.17 + .62 * j / 12, .015), b = curve(.17 + .62 * (j + 1) / 12, .015)
        const p = (ring: V3[], at: number) => interpolate(ring[side], ring[next], at)
        ornament.quad(p(a, u), p(a, u + width), p(b, u + width), p(b, u), tint(0xbab09c))
        ornament.quad(p(a, u + width), p(a, u + width * 2), p(b, u + width * 2), p(b, u + width), tint(0xf4eddf))
      }
    }
  }

  const curb = (offset: number, y: number) => octagon(w + offset * 2, d + offset * 2, cut + offset * .5, y)
  const sills = [[.11, sill, 0xccbea4], [.1, sill + .013, 0xb4a17c], [.065, sill + .026, 0xe9e2ce],
    [.04, sill + .060, 0xa59a84], [0, sill + .064, 0xe0d5bb], [0, sill + .095, 0x817d70]]
  for (let j = 0; j < sills.length - 1; j++) {
    ornament.skin(curb(sills[j][0], sills[j][1]), curb(sills[j + 1][0], sills[j + 1][1]), tint(sills[j][2]))
  }
  const low = curb(0, sill + .095), high = curb(0, head)
  for (let side = 0; side < 8; side++) {
    const next = (side + 1) % 8
    const length = Math.hypot(low[next][0] - low[side][0], low[next][2] - low[side][2])
    const glass = Math.max(1, Math.round(length / .58))
    for (let i = 0; i < glass; i++) {
      const a = i / glass, b = (i + 1) / glass, steel = Math.min(.035 / length, (b - a) * .15)
      const at = (r: V3[], s: number) => interpolate(r[side], r[next], s)
      ornament.quad(at(low, a), at(low, a + steel), at(high, a + steel), at(high, a), tint(0x8c9086))
      const edge = tint(0xc5d2d3), sky = tint(0xf6f7ed)
      sheets.quad(at(low, a + steel), at(low, b), at(high, b), at(high, a + steel), [edge, edge, sky, sky])
    }
  }
  ornament.skin(high, curb(-.043, head + .025), tint(0xa5a99e))
  // Cut each glazing bar to the octagon, including its four diagonal hips.
  const lidW = w - .086, lidD = d - .086
  const roofY = head + .035
  const perimeter = octagon(lidW, lidD, cut - .021, roofY)
  const middle: V3 = [0, roofY + .12, 0]
  for (let i = 0; i < 8; i++) {
    const next = (i + 1) % 8
    sheets.quad(perimeter[i], perimeter[next], middle, middle,
      [tint(0xe2e9e6), tint(0xe0e7e8), tint(0xf9faf1), tint(0xf9faf1)])
  }
  function bar(horizontal: boolean, at: number, thickness: number) {
    const span = horizontal ? lidW : lidD, cross = horizontal ? lidD : lidW
    const half = span / 2 - Math.max(0, Math.abs(at) - (cross / 2 - cut + .021))
    const y = roofY - .016
    const points: V3[] = horizontal ? [[-half,y,at - thickness],[half,y,at - thickness],[half,y,at + thickness],[-half,y,at + thickness]]
      : [[at - thickness,y,-half],[at + thickness,y,-half],[at + thickness,y,half],[at - thickness,y,half]]
    ornament.quad(points[0], points[1], points[2], points[3], tint(0xa0a499))
  }
  for (let i = -3; i <= 3; i++) bar(false, i * lidW / 8, i % 2 ? .012 : .021)
  for (let i = -1; i <= 1; i++) bar(true, i * lidD / 4, i ? .014 : .023)
  const glass = sheets.mesh(glazing)
  glass.renderOrder = 1
  ceiling.add(shell.mesh(plaster), ornament.mesh(detail), glass)
  ceiling.position.set(room.cx, 0, room.cz)
  return ceiling
}
