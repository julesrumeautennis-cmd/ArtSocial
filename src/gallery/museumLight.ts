import * as THREE from 'three'
import type { Chamber } from './museumPlan'

export function lightwell(room: Chamber) {
  const hall = room.name === 'gallery', vestibule = room.name === 'south'
  const w = room.width * (hall ? .62 : .54), d = room.depth * (hall ? .43 : .51)
  const sill = room.spring + (vestibule ? .78 : hall ? 1.65 : 1.25)
  return { w, d, cut: Math.min(w, d) * .21, sill, head: sill + (vestibule ? .28 : .52) }
}

// Reverse-project a sample to the octagonal lantern and its glazing bars.
// The penumbra broadens between the glass, the hanging walls and the parquet.
export function daylight(x: number, y: number, z: number, well: ReturnType<typeof lightwell>) {
  const height = well.head - y
  const u = x - .46 * height, v = z - .21 * height
  const ax = Math.abs(u), az = Math.abs(v)
  const signed = Math.min(well.w / 2 - ax, well.d / 2 - az,
    (well.w / 2 + well.d / 2 - well.cut - ax - az) / Math.SQRT2)
  const blur = .034 + .024 * Math.max(0, height)
  const sky = THREE.MathUtils.smoothstep(signed, -blur, blur)
  const bar = (n: number, spacing: number) => Math.abs(n - Math.round(n / spacing) * spacing)
  const division = Math.min(bar(u, well.w / 8), bar(v, well.d / 4))
  const framing = .46 + .54 * THREE.MathUtils.smoothstep(division, .012, blur * .86)
  return sky * framing
}

// Diffuse light borrowed from the garden window. The west sash also admits
// the low branch of the same oblique sunlight used for the roof lantern.
export function windowLight(room: Chamber, x: number, y: number, z: number) {
  if (room.name === 'gallery') return 0
  const south = room.name === 'south', west = room.name === 'west'
  const inward = Math.max(0, south ? room.depth / 2 - z : room.width / 2 - (west ? -x : x))
  const lateral = south ? x : z
  const spread = .88 + .33 * inward
  const fill = .90 * Math.exp(-inward / 2.15 - .5 * (lateral / spread) ** 2 - .13 * (y - 1.1) ** 2)
  if (!west) return fill
  const lift = inward / .46, at = Math.abs(lateral - lift * .21), v = y + lift
  const head = room.spring - .53, rise = .95 * .88
  const cap = head - rise + rise * Math.sqrt(Math.max(0, 1 - (at / .95) ** 2))
  const d = Math.min(.95 - at, v - .91, cap - v)
  return fill + 1.05 * THREE.MathUtils.smoothstep(d, -.12, .12)
}
