import { GALLERY_PASSAGES, intersectsPassage } from '../core/layout.ts'
import type { GalleryProps, Wall } from '../core/types.ts'
import { D, H, W } from './space.ts'

export interface Chamber {
  name: 'gallery' | 'east' | 'west' | 'south'
  cx: number
  cz: number
  width: number
  depth: number
  spring: number
  pigment: number
  dado: number
}

export const reveal = .57
export const chambers: Chamber[] = [
  { name: 'gallery', cx: 0, cz: 0, width: W, depth: D, spring: H, pigment: 0xeae5db, dado: 0xd5cdbf },
  { name: 'east', cx: W / 2 + reveal + 2.88, cz: 0, width: 5.76, depth: 6.12, spring: 3.78, pigment: 0xae7461, dado: 0x956656 },
  { name: 'west', cx: -W / 2 - reveal - 2.88, cz: 0, width: 5.76, depth: 6.12, spring: 3.78, pigment: 0xbd9786, dado: 0xab8a7b },
  { name: 'south', cx: 0, cz: D / 2 + reveal + 1.93, width: 4.6, depth: 3.86, spring: 3.12, pigment: 0xc9cfc3, dado: 0xaeb6a6 },
]

export const opposite: Record<Wall, Wall> = { north: 'south', south: 'north', east: 'west', west: 'east' }

export function closedPassages(props: Pick<GalleryProps, 'roomVersion' | 'placements' | 'artworks'>) {
  const closed = new Set<Wall>()
  if (props.roomVersion === undefined) {
    for (const p of props.placements) {
      if (p.surface !== 'floor' && intersectsPassage(p, props.artworks)) closed.add(p.surface)
    }
  }
  return closed
}

// All visitor coordinates are metres. The three reveals overlap both walkable
// rooms by a body radius so the visitor can cross the threshold continuously.
export function walkable(x: number, z: number, closed: Set<Wall>) {
  const radius = .18
  for (const room of chambers) {
    if (room.name !== 'gallery' && closed.has(room.name)) continue
    if (Math.abs(x - room.cx) <= room.width / 2 - radius && Math.abs(z - room.cz) <= room.depth / 2 - radius) return true
  }
  for (const side of ['east', 'west', 'south'] as const) {
    if (closed.has(side)) continue
    const opening = GALLERY_PASSAGES[side]!
    const local = side === 'east' ? z : side === 'west' ? -z : -x
    const width = side === 'south' ? W : D
    const outward = side === 'east' ? x - W / 2 : side === 'west' ? -x - W / 2 : z - D / 2
    if (outward >= -radius - .01 && outward <= reveal + radius + .01 &&
        Math.abs(local - (opening.center / 100 - width / 2)) <= opening.width / 200 - radius) return true
  }
  return false
}
