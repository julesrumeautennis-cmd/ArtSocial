import { ROOM, WALLS, type Artwork, type Placement, type Surface } from './types.ts'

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

export function validatePlacement(candidate: Placement, artworks: Artwork[], placements: Placement[]): string | null {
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
  const epsilon = 0.000001
  if (candidate.x - size.width / 2 < -epsilon || candidate.y - size.height / 2 < -epsilon ||
      candidate.x + size.width / 2 > bounds.width + epsilon || candidate.y + size.height / 2 > bounds.height + epsilon) {
    return 'The whole work must fit on this surface.'
  }
  for (const other of others) {
    if (candidate.surface !== other.surface) continue
    const box = placementSize(other, artworks)
    if (Math.abs(candidate.x - other.x) < (size.width + box.width) / 2 - epsilon &&
        Math.abs(candidate.y - other.y) < (size.height + box.height) / 2 - epsilon) {
      return 'These works overlap. Their edges can touch.'
    }
  }
  return null
}
