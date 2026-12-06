import { formatCentimetres } from '../core/artwork-size'
import { placementSize, validatePlacement } from '../core/layout'
import type { GalleryProps, Placement, Surface } from '../core/types'

const prefix = 'application/x-artsocial-drag-'

export function dropPreview(props: GalleryProps, transfer: DataTransfer, surface: Surface, [x, y]: [number, number]) {
  const type = transfer.types.find(t => t.startsWith(prefix))
  let key = props.activeArtworkId
  if (type) {
    try { key = decodeURIComponent(type.slice(prefix.length)) } catch { return undefined }
  }
  if (!key) return undefined
  // Browsers lowercase custom MIME types. Preserve the canonical identifier at drop.
  const sameId = (id?: string) => id?.toLowerCase() === key?.toLowerCase()
  const existing = props.placements.find(p => sameId(p.id) || sameId(p.artworkId))
  const art = props.artworks.find(w => sameId(w.id))
  if (!existing && !art) return undefined
  const placement: Placement = { ...(existing || { id: 'preview', artworkId: art!.id }), surface, x, y }
  const size = placementSize(placement, props.artworks)
  const issue = validatePlacement(placement, props.artworks, props.placements, props.roomVersion)
  return { ...size, issue, caption: issue || formatCentimetres(size.width) + ' × ' + formatCentimetres(size.height) + ' cm' }
}
export function showPreview(el: HTMLElement, preview: NonNullable<ReturnType<typeof dropPreview>>, x: number, y: number, pxPerCmX: number, pxPerCmY: number) {
  const w = preview.width * pxPerCmX, h = preview.height * pxPerCmY
  el.dataset.drop = preview.issue ? 'invalid' : 'valid'
  el.dataset.caption = preview.caption
  Object.assign(el.style, { display: 'block', left: x - w / 2 + 'px', top: y - h / 2 + 'px', width: w + 'px', height: h + 'px' })
}
export function hidePreview(el: HTMLElement) {
  delete el.dataset.drop
  delete el.dataset.caption
  el.style.display = 'none'
}
