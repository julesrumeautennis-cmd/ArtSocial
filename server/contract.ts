import type { Artwork, Exhibition, Placement, Profile } from '../src/core/types.ts'
import { validatePlacement } from '../src/core/layout.ts'
import { isRoomVersion } from '../src/core/rooms.ts'
import { getMuseumTemplate } from '../src/core/museums.ts'

export class RequestError extends Error {
  status: number
  constructor(status: number, message: string) { super(message); this.status = status }
}
export const mediaPath = /^\/media\/[a-f0-9]{64}\.(?:jpg|png|webp|glb)$/
const demoImage = /^\/demo\/[0-9]+\.webp$/
const ownId = /^[a-zA-Z0-9][a-zA-Z0-9_-]{0,79}$/
const invalid = (reason: string): never => { throw new RequestError(422, reason) }

function object(value: unknown): Record<string, unknown> {
  if (!value || typeof value !== 'object' || Array.isArray(value)) return invalid('Invalid exhibition data.')
  return value as Record<string, unknown>
}
function field(value: unknown, max: number, label: string, required = false): string {
  if (typeof value !== 'string' || value.length > max || (required && !value.trim())) return invalid('Check the ' + label + '.')
  return value.trim()
}
function key(value: unknown): string {
  if (typeof value !== 'string' || !ownId.test(value)) return invalid('Invalid item identifier.')
  return value
}
function dimension(value: unknown): number {
  if (typeof value !== 'number' || !Number.isFinite(value) || value <= 0 || value > 20000) return invalid('Check the artwork dimensions.')
  return value
}
function artwork(value: unknown, exists: (uri: string) => boolean): Artwork {
  const r = object(value)
  function asset(value: unknown, model = false) {
    if (typeof value !== 'string' || !(mediaPath.test(value) || demoImage.test(value)) ||
        value.endsWith('.glb') !== model || !exists(value)) return invalid('An artwork file is missing. Upload the file again.')
    return value
  }
  if (r.medium !== 'painting' && r.medium !== 'photograph' && r.medium !== 'sculpture') return invalid('Choose an artwork medium.')
  const imageAspect = r.imageAspect
  if (imageAspect !== undefined && (typeof imageAspect !== 'number' || !Number.isFinite(imageAspect) || imageAspect <= 0)) {
    return invalid('Check the source image proportions.')
  }
  if (r.mount !== undefined && r.mount !== 'floor' && r.mount !== 'wall') return invalid('Choose a mounting surface.')
  if (r.views !== undefined && (!Array.isArray(r.views) || r.views.length > 24)) return invalid('Check the sculpture references.')
  return {
    id: key(r.id), title: field(r.title, 200, 'artwork title', true), medium: r.medium, image: asset(r.image),
    width: dimension(r.width), height: dimension(r.height), imageAspect, depth: r.depth == null ? undefined : dimension(r.depth),
    texture: field(r.texture, 400, 'technique'), description: field(r.description, 6000, 'artwork description'),
    mount: r.mount, views: (r.views as unknown[] | undefined)?.map(view => asset(view)),
    model: r.model ? asset(r.model, true) : undefined,
  }
}
function placement(value: unknown): Placement {
  const r = object(value)
  const surface = r.surface
  if (surface !== 'north' && surface !== 'south' && surface !== 'west' && surface !== 'east' && surface !== 'floor') return invalid('Choose a wall or the gallery floor.')
  if (typeof r.x !== 'number' || typeof r.y !== 'number') return invalid('Check the installation position.')
  const base = { id: key(r.id), surface, x: r.x, y: r.y } as Placement
  if (r.artworkId) return { ...base, artworkId: key(r.artworkId) }
  const text = r.text
  if (typeof text !== 'string' || !text.trim() || text.length > 2000) return invalid('Check the wall label text.')
  return { ...base, text, width: dimension(r.width), height: dimension(r.height) }
}
function publicProfile(value: unknown, exists: (uri: string) => boolean): Profile | undefined {
  if (!value) return
  const r = object(value)
  const link = (val: unknown) => {
    if (typeof val !== 'string' || val.length > 2000) return undefined
    try { const url = new URL(val); return ['https:', 'http:'].includes(url.protocol) ? url.href : undefined }
    catch { return undefined }
  }
  return { name: field(r.name, 140, 'profile name', true), bio: field(r.bio || '', 3000, 'profile biography'),
    website: link(r.website), cv: link(r.cv),
    socials: Array.isArray(r.socials) ? [...new Set(r.socials.slice(0, 4).map(link).filter((url): url is string => !!url))] : undefined,
    email: typeof r.email === 'string' && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(r.email) ? r.email.slice(0, 254) : undefined,
    avatar: typeof r.avatar === 'string' && mediaPath.test(r.avatar) && !r.avatar.endsWith('.glb') && exists(r.avatar) ? r.avatar : undefined }
}
export function exhibitionRecord(value: unknown, id: string, exists: (uri: string) => boolean): Exhibition {
  const r = object(value)
  if (r.id !== id) return invalid('The exhibition identifier has changed.')
  const details = { id: key(id), title: field(r.title, 180, 'exhibition title', true), artist: field(r.artist, 140, 'artist name', true),
    description: field(r.description || '', 6000, 'exhibition description'), artistProfile: publicProfile(r.artistProfile, exists),
    status: 'published' as const, views: 0, updatedAt: new Date().toISOString() }
  if (r.museumId !== undefined) {
    const museum = getMuseumTemplate(r.museumId)
    if (!museum) return invalid('Choose an existing museum.')
    if (r.roomVersion !== undefined || !Array.isArray(r.placements) || r.placements.length) return invalid('The museum has a fixed installation.')
    return { ...details, museumId: museum.id, cover: museum.cover, artworks: museum.artworks, placements: [] }
  }
  if (r.roomVersion !== undefined && !isRoomVersion(r.roomVersion)) return invalid('Unknown exhibition room.')
  if (!Array.isArray(r.artworks) || !r.artworks.length || r.artworks.length > 100) return invalid('Include between 1 and 100 artworks.')
  if (!Array.isArray(r.placements) || r.placements.length > 250) return invalid('Check the gallery installation.')
  const artworks = r.artworks.map(item => artwork(item, exists))
  const placements = r.placements.map(placement)
  if (new Set(artworks.map(a => a.id)).size !== artworks.length || new Set(placements.map(p => p.id)).size !== placements.length) return invalid('Each item needs its own identifier.')
  if (!placements.some(item => item.artworkId)) return invalid('Install at least one artwork before publishing.')
  for (const item of placements) {
    const problem = validatePlacement(item, artworks, placements, r.roomVersion)
    if (problem) return invalid(problem)
  }
  const installed = artworks.filter(a => placements.some(p => p.artworkId === a.id))
  const cover = typeof r.cover === 'string' && installed.some(a => a.image === r.cover) ? r.cover :
    installed[0].image
  return { ...details, roomVersion: r.roomVersion, cover, artworks: installed, placements }
}
