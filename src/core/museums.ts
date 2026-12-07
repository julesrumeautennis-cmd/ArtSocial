import type { Artwork, MuseumId } from './types.ts'

export interface MuseumTemplate {
  id: MuseumId
  title: string
  artist: string
  venue: string
  description: string
  cover: string
  artworks: (Artwork & { sourceUrl: string })[]
  url: string
}

const images = '/dashboard/les-nympheas/'

function composition(id: string, title: string, width: number, room: 'I' | 'II', sourceFile: string) {
  return { id, title, width, height: 200, medium: 'painting' as const, texture: 'Oil on canvas',
    sourceUrl: 'https://commons.wikimedia.org/wiki/File:' + sourceFile,
    image: images + id + '.webp', description: 'Claude Monet. Musée de l’Orangerie, Paris, room ' + room + '.' }
}

export const museumTemplates: MuseumTemplate[] = [{
  id: 'les-nympheas',
  title: 'Les Nymphéas',
  artist: 'Claude Monet',
  venue: 'Musée de l’Orangerie, Paris',
  description: 'Walk through the two oval rooms of the Musée de l’Orangerie in Paris to see Monet’s eight Water Lilies compositions in their original arrangement.',
  cover: images + 'room.webp',
  url: 'https://3d-museum.julesrumeau.com/',
  artworks: [
    composition('setting-sun', 'Setting Sun', 600, 'I', 'Claude_Monet_-_The_Water_Lilies_-_Setting_Sun_-_Google_Art_Project.jpg'),
    composition('the-clouds', 'The Clouds', 1275, 'I', 'Claude_Monet_-_The_Water_Lilies_-_The_Clouds_-_Google_Art_Project.jpg'),
    composition('green-reflections', 'Green Reflections', 850, 'I', 'Claude_Monet_-_The_Water_Lilies_-_Green_Reflections_-_Google_Art_Project.jpg'),
    composition('morning', 'Morning', 1275, 'I', 'Claude_Monet_-_The_Water_Lilies_-_Morning_-_Google_Art_Project.jpg'),
    composition('tree-reflections', 'Tree Reflections', 850, 'II', 'Claude_Monet_-_The_Water_Lilies_-_Tree_Reflections_-_Google_Art_Project.jpg'),
    composition('morning-with-willows', 'Morning with Willows', 1275, 'II', 'Mus%C3%A9e_de_L%27Orangerie_Water_Lilies_Pano_2.jpg'),
    composition('the-two-willows', 'The Two Willows', 1700, 'II', 'Claude_Monet_-_The_Water_Lilies_-_The_Two_Willows_-_Google_Art_Project.jpg'),
    composition('clear-morning-with-willows', 'Clear Morning with Willows', 1275, 'II', 'Claude_Monet_-_The_Water_Lilies_-_Clear_Morning_with_Willows_-_Google_Art_Project.jpg'),
  ],
}]

export function getMuseumTemplate(id: unknown): MuseumTemplate | undefined {
  return museumTemplates.find(template => template.id === id)
}
