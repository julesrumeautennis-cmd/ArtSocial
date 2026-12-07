import type { ReactNode } from 'react'

export type Medium = 'painting' | 'photograph' | 'sculpture'
export type Wall = 'north' | 'east' | 'south' | 'west'
export type Surface = Wall | 'floor'
export type RoomVersion = 'dulwich' | 'light-hall' | 'salon'

export type MuseumId = 'les-nympheas'

export interface Artwork {
  id: string
  title: string
  medium: Medium
  image: string
  /** Oriented pixel width divided by height. Older works can read this from the original. */
  imageAspect?: number
  width: number
  height: number
  depth?: number
  texture: string
  description: string
  notes?: string
  mount?: 'wall' | 'floor'
  views?: string[]
  model?: string
}

export interface Placement {
  id: string
  surface: Surface
  x: number
  y: number
  artworkId?: string
  text?: string
  width?: number
  height?: number
}

export interface Exhibition {
  museumId?: MuseumId
  artistId?: string
  id: string
  roomVersion?: RoomVersion
  title: string
  artist: string
  artistProfile?: Profile
  description: string
  cover: string
  artworks: Artwork[]
  placements: Placement[]
  status: 'draft' | 'published'
  views: number
  updatedAt: string
}

export interface Profile {
  name: string
  bio: string
  email?: string
  website?: string
  socials?: string[]
  cv?: string
  avatar?: string
}

export interface GalleryProps {
  mode: 'overview' | 'wall' | 'floor' | 'visit' | 'storage'
  roomVersion?: RoomVersion
  artworks: Artwork[]
  placements: Placement[]
  wall?: Wall
  activeArtworkId?: string
  drawLabel?: boolean
  onSurfaceSelect?: (surface: Surface) => void
  onPick?: (itemId: string) => void
  onPlace?: (surface: Surface, x: number, y: number, itemId?: string) => void
  onDrawLabel?: (surface: Surface, start: [number, number], end: [number, number]) => void
}

export interface StudioProps {
  exhibition: Exhibition
  onSave: (exhibition: Exhibition) => void
  onPublish: (exhibition: Exhibition) => Promise<void>
  onExit: () => void
}

export type DashboardPage = 'home' | 'explore' | 'profile' | 'messages'

export interface DashboardProps {
  page: DashboardPage
  artistId?: string
  profileStats?: { followers: number; rank: number | null; views: number }
  accountSettings?: ReactNode
  messages?: ReactNode
  onSignOut?: () => void
  onSignIn?: () => void
  mine: Exhibition[]
  published: Exhibition[]
  profile: Profile
  canCreate: boolean
  onNavigate: (page: DashboardPage) => void
  onCreate: () => void
  onStorage: () => void
  onEdit: (id: string) => void
  onVisit: (id: string) => void
  onProfileSave: (profile: Profile) => Promise<void>
}

export interface VisitProps {
  onEnter?: () => void
  exhibition: Exhibition
  onExit: () => void
}

// All dimensions are centimetres. X/Y refer to a placement's centre.
// Walls: x from the left as viewed, y above the floor. Floor: x from west, y from north.
export const ROOM = { width: 1200, depth: 850, height: 420 } as const
export const WALLS: Wall[] = ['north', 'east', 'south', 'west']
export const ITEM_MIME = 'application/x-artsocial-item'
