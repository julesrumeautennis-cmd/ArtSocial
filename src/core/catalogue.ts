import type { Artwork, Exhibition, Placement, RoomVersion, Wall } from './types.ts'
import { DEFAULT_LABEL_SIZE, suggestLabelPosition } from './layout.ts'

import { museumTemplates } from './museums.ts'

const museum = 'Art Institute of Chicago'

function study(id: number, title: string, credit: string, width: number, height: number, texture = 'Oil on canvas'): Artwork {
  return { id: String(id), title, medium: 'painting', image: '/demo/' + id + '.webp', width, height,
    texture, description: credit + '. Collection of the ' + museum + '.' }
}

function edition(id: string, title: string, artist: string, description: string, cover: number, roomVersion: RoomVersion, artworks: Artwork[]): Exhibition {
  const walls: Wall[] = ['north', 'north', 'east', roomVersion === 'dulwich' ? 'west' : 'south']
  const x = [465, 735, 182, roomVersion === 'dulwich' ? 190 : 575]
  const first = artworks[0]
  const placements: Placement[] = artworks.map((art, index) => art.mount === 'floor'
    ? { id: 'place-' + art.id, artworkId: art.id, surface: 'floor', x: 820, y: 380 }
    : { id: 'place-' + art.id, artworkId: art.id, surface: walls[index], x: x[index], y: 153 })
  const [labelX, labelY] = suggestLabelPosition({ artworks, placements, roomVersion }, 'north', first.id)
  const labelText = first.title + '\n' + first.description.replace('. Collection of the ' + museum + '.', '\n' + museum)
  placements.push({ id: 'gallery-text', text: labelText, surface: 'north',
    x: labelX, y: labelY, ...DEFAULT_LABEL_SIZE })
  return { id, roomVersion, title, artist, description, cover: '/dashboard/exhibition-' + cover + '.webp', artworks, status: 'published',
    views: 0, updatedAt: '2026-12-05T12:00:00Z', placements }
}

export const catalogue: Exhibition[] = [
  edition('the-shape-of-light', 'The Shape of Light', 'Claude Monet', 'From a field at the end of summer to the steam above a railway platform, four paintings follow the ways light changes a place.', 1, 'light-hall', [
    study(16568, 'Water Lilies', 'Claude Monet, 1906', 94.1, 89.9),
    study(64818, 'Stacks of Wheat (End of Summer)', 'Claude Monet, 1890–91', 100.5, 60),
    study(16571, 'Arrival of the Normandy Train, Gare Saint-Lazare', 'Claude Monet, 1877', 80.2, 60.3),
    study(14620, 'Cliff Walk at Pourville', 'Claude Monet, 1882', 82.3, 66.5),
  ]),
  edition('after-the-tide', 'After the Tide', 'Homer, Renoir & Le Gray', 'Paint and albumen silver trace the sea, from open water and a working boat to the crest of a wave at Sète.', 2, 'dulwich', [
    study(25865, 'The Herring Net', 'Winslow Homer, 1885', 122.9, 76.5),
    study(81557, 'Seascape', 'Pierre-Auguste Renoir, 1879', 91.6, 72.6),
    study(16776, 'After the Hurricane, Bahamas', 'Winslow Homer, 1899', 54.2, 37.2, 'Watercolor on paper'),
    { ...study(36848, 'The Great Wave, Sète', 'Gustave Le Gray, 1857', 41.8, 34.1, 'Albumen print'), medium: 'photograph' },
  ]),
  edition('studies-in-stillness', 'Studies in Stillness', 'ArtSocial Editions', 'Three still lifes by Cézanne, Redon and Fantin-Latour share the room with a photographic volume study of Rodin’s Balzac.', 3, 'salon', [
    study(111436, 'The Basket of Apples', 'Paul Cézanne, c. 1893', 80, 65),
    study(110982, 'Still Life with Flowers', 'Odilon Redon, 1905', 65.5, 92.7),
    study(20534, 'Roses in a Bowl', 'Henri Fantin-Latour, 1881', 31.4, 26.2),
    { ...study(6727, 'Portrait of Balzac', 'Auguste Rodin, modeled 1893 and cast 1926–33. Volume estimated from the museum photograph', 73.7, 127.6, 'Bronze'), medium: 'sculpture', depth: 59.7, mount: 'floor' },
  ]),
  ...museumTemplates.map((museum): Exhibition => ({
    id: museum.id, museumId: museum.id, title: museum.title, artist: museum.artist,
    description: museum.description, cover: museum.cover, artworks: museum.artworks,
    placements: [], status: 'published', views: 0, updatedAt: '2026-12-06T00:00:00Z',
  })),
]
