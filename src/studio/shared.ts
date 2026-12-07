import type { Exhibition, Medium, Surface } from '../core/types'

export type Stage = 'start' | 'materials' | 'import' | 'review' | 'prepare' | 'storage' | 'overview' | 'editor' | 'preview' | 'details'
export type Workspace = { stage: Stage; media: Medium[]; artworkId: string; surface: Surface; editingStored?: boolean; reviewBack?: 'editor'; layoutArtworkId?: string; previewBack?: Stage }
export type SaveChanges = (change: (current: Exhibition) => Exhibition) => void
export const mediaNames: Record<Medium, string> = { painting: 'Painting', photograph: 'Photography', sculpture: 'Sculpture' }
export const mediaTypes = ['painting', 'photograph'] as const
export const surfaceName = (surface: Surface) => surface === 'floor' ? 'Gallery floor' : surface[0].toUpperCase() + surface.slice(1) + ' wall'
export const mediaAccept = 'image/jpeg,image/png,image/webp'
export const acceptsImage = (file: File) => ['image/jpeg', 'image/png', 'image/webp'].includes(file.type) || (!file.type && /\.(jpe?g|png|webp)$/i.test(file.name))
export const messageFrom = (reason: unknown) => reason instanceof Error ? reason.message : 'Something went wrong. Please try again.'
export const sessionKey = (exhibition: Exhibition) => 'artsocial.account.' + exhibition.artistId + '.studio.' + exhibition.id

export { formatCentimetres as formatDimension } from '../core/artwork-size'
export const dimensionInput = (value: number) => value > 0 ? String(value < 0.01 ? Number(value.toPrecision(2)) : Number(value.toFixed(2))) : ''

export const validDimension = (value: number) => Number.isFinite(value) && value > 0 && value <= 20000

export function requireMeasurements(workspace: Workspace, exhibition: Exhibition): Workspace {
  if (['start', 'materials', 'import', 'review', 'storage'].includes(workspace.stage)) return workspace
  const missing = exhibition.artworks.find(a => !validDimension(a.width) || !validDimension(a.height))
  return missing ? { ...workspace, stage: 'review', artworkId: missing.id } : workspace
}

export function restore(exhibition: Exhibition): Workspace {
  const initial: Workspace = {
    stage: exhibition.museumId ? 'details' : exhibition.placements.length ? 'overview' : exhibition.artworks.length ? 'review' : 'start',
    media: mediaTypes.filter(medium => exhibition.artworks.some(work => work.medium === medium)),
    artworkId: exhibition.artworks[0]?.id || '', surface: 'north',
  }
  try {
    const stored = JSON.parse(localStorage.getItem(sessionKey(exhibition)) || 'null')
    if (!stored) return requireMeasurements(initial, exhibition)
    if (exhibition.museumId) {
      return { ...initial, stage: ['start', 'preview'].includes(stored.stage) ? stored.stage : 'details', previewBack: 'details' }
    }
    const media = mediaTypes.filter(type => stored.media?.includes(type))
    const early = ['start', 'materials', 'import']
    const later = ['review', 'prepare', 'storage', 'overview', 'editor', 'preview', 'details']
    const stage = early.includes(stored.stage) || (exhibition.artworks.length && later.includes(stored.stage)) ? stored.stage : initial.stage
    return requireMeasurements({
      stage: stage === 'import' && !media.length ? 'materials' : stage,
      media: media.length ? media : initial.media,
      artworkId: exhibition.artworks.find(work => work.id === stored.artworkId)?.id || initial.artworkId,
      editingStored: stored.editingStored === true,
      reviewBack: stored.reviewBack === 'editor' ? 'editor' : undefined,
      layoutArtworkId: exhibition.artworks.find(work => work.id === stored.layoutArtworkId)?.id,
      previewBack: ['details', 'overview', 'editor'].includes(stored.previewBack) ? stored.previewBack : 'overview',
      surface: ['north', 'east', 'south', 'west', 'floor'].includes(stored.surface) ? stored.surface : 'north',
    }, exhibition)
  } catch { return requireMeasurements(initial, exhibition) }
}

export function loadImage(url: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const image = new Image()
    image.onload = () => resolve(image)
    image.onerror = () => reject(new Error('The image could not be opened. Try a JPEG, PNG or WebP file.'))
    image.src = url
  })
}

export function itemId() {
  return Array.from(crypto.getRandomValues(new Uint8Array(16)), byte => byte.toString(16).padStart(2, '0')).join('')
}
