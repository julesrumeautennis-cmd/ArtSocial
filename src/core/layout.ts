import { ROOM, WALLS, type Artwork, type Exhibition, type Placement, type RoomVersion, type Surface, type Wall } from './types.ts'

/** Dimensions in centimetres. Depth is measured from the installation plane into the room. */
export const DEFAULT_LABEL_SIZE = { width: 30, height: 18 } as const
export const LABEL_DEPTH_CM = 0.3

type Passage = { center: number; width: number; height: number }
const axialPassage = { center: ROOM.depth / 2, width: 260, height: 320 }
export const GALLERY_PASSAGES: Partial<Record<Surface, Passage>> = {
  east: axialPassage,
  west: axialPassage,
  south: { center: ROOM.width / 2, width: 200, height: 280 },
}

export function surfaceSize(surface: Surface) {
  const width = surface === 'east' || surface === 'west' ? ROOM.depth : ROOM.width
  return { width, height: surface === 'floor' ? ROOM.depth : ROOM.height }
}

export function placementSize(placement: Placement, artworks: Artwork[]) {
  const art = artworks.find(item => item.id === placement.artworkId)
  if (!art) return { width: placement.width ?? 0, height: placement.height ?? 0 }
  return {
    width: art.width,
    height: placement.surface === 'floor' ? (art.depth ?? art.width) : art.height,
  }
}

export function suggestLabelPosition({ artworks, placements, roomVersion }: Pick<Exhibition, 'artworks' | 'placements' | 'roomVersion'>, wall: Wall, artworkId?: string): [number, number] {
  const { width, height } = surfaceSize(wall)
  const candidates: [number, number][] = []
  const hanging = artworkId && placements.find(p => p.artworkId === artworkId && p.surface === wall)
  if (hanging) {
    const offset = placementSize(hanging, artworks).width / 2 + 12 + DEFAULT_LABEL_SIZE.width / 2
    const halfHeight = DEFAULT_LABEL_SIZE.height / 2
    const y = Math.max(halfHeight, Math.min(height - halfHeight, hanging.y - 10))
    candidates.push([hanging.x + offset, y], [hanging.x - offset, y])
  }
  const centre: [number, number] = [width / 2, 145]
  candidates.push(centre, [width / 4, 145], [3 * width / 4, 145])
  return candidates.find(([x, y]) => validatePlacement(
    { id: '', surface: wall, x, y, ...DEFAULT_LABEL_SIZE }, artworks, placements, roomVersion,
  ) === null) ?? centre
}

type Interval = [number, number]
type Volume = [Interval, Interval, Interval]
const centred = (at: number, span: number): Interval => [at - span / 2, at + span / 2]
const epsilon = 0.000001

export function intersectsPassage(placement: Placement, artworks: Artwork[]): boolean {
  const passage = GALLERY_PASSAGES[placement.surface]
  if (!passage) return false
  const { width, height } = placementSize(placement, artworks)
  const [left, right] = centred(placement.x, width)
  const [jambLeft, jambRight] = centred(passage.center, passage.width)
  return Math.min(right, jambRight) - Math.max(left, jambLeft) > epsilon &&
    Math.min(placement.y + height / 2, passage.height) - Math.max(placement.y - height / 2, 0) > epsilon
}

function volume(placement: Placement, artworks: Artwork[]): Volume {
  const work = artworks.find(a => a.id === placement.artworkId)
  const width = work?.width ?? placement.width ?? 0
  const height = work?.height ?? placement.height ?? 0
  const depth = work ? work.depth ?? (work.medium === 'sculpture' ? width : 2.7) : LABEL_DEPTH_CM
  const { x, y } = placement
  // West-to-east, vertical, north-to-south, in centimetres.
  switch (placement.surface) {
    case 'north': return [centred(x, width), centred(y, height), [0, depth]]
    case 'east': return [[ROOM.width - depth, ROOM.width], centred(y, height), centred(x, width)]
    case 'south': return [centred(ROOM.width - x, width), centred(y, height), [ROOM.depth - depth, ROOM.depth]]
    case 'west': return [[0, depth], centred(y, height), centred(ROOM.depth - x, width)]
    case 'floor': return [centred(x, width), [0, height], centred(y, depth)]
  }
}

export function validatePlacement(candidate: Placement, artworks: Artwork[], placements: Placement[], roomVersion?: RoomVersion): string | null {
  if (candidate.surface !== 'floor' && !WALLS.includes(candidate.surface)) return 'Choose a gallery surface.'
  const art = artworks.find(item => item.id === candidate.artworkId)
  if (candidate.artworkId && !art) return 'Choose an artwork from the collection.'
  if (candidate.surface === 'floor' && (!art || art.medium !== 'sculpture' || art.mount === 'wall')) {
    return 'Only floor-mounted sculptures can stand on the floor.'
  }
  if (candidate.surface !== 'floor' && art?.medium === 'sculpture' && art.mount !== 'wall') {
    return 'Choose the floor for this sculpture or change its mount.'
  }
  const others = placements.filter(item => item.id !== candidate.id)
  if (art && others.some(item => item.artworkId === art.id)) return 'This artwork is already installed.'
  const size = placementSize(candidate, artworks)
  const bounds = surfaceSize(candidate.surface)
  if (![candidate.x, candidate.y, size.width, size.height].every(Number.isFinite) || size.width <= 0 || size.height <= 0) {
    return 'Enter positive dimensions and a position.'
  }
  if (candidate.x - size.width / 2 < -epsilon || candidate.y - size.height / 2 < -epsilon ||
      candidate.x + size.width / 2 > bounds.width + epsilon || candidate.y + size.height / 2 > bounds.height + epsilon) {
    return 'The whole work must fit on this surface.'
  }
  const envelope = volume(candidate, artworks)
  const room = [ROOM.width, ROOM.height, ROOM.depth]
  if (envelope.some(([lo, hi], axis) => !Number.isFinite(lo + hi) || hi <= lo || lo < -epsilon || hi > room[axis] + epsilon)) {
    return 'The work must fit inside the room, including its height and depth.'
  }
  if (roomVersion === 'dulwich' && intersectsPassage(candidate, artworks)) {
    return 'Keep the doorway clear. Move the work to the wall beside or above it.'
  }
  for (const other of others) {
    const neighbour = volume(other, artworks)
    if (envelope.every(([lo, hi], axis) => Math.min(hi, neighbour[axis][1]) - Math.max(lo, neighbour[axis][0]) > epsilon)) {
      return 'These works overlap. Their edges can touch.'
    }
  }
  return null
}
