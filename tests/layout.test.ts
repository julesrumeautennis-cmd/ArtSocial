import test from 'node:test'
import assert from 'node:assert/strict'
import { DEFAULT_LABEL_SIZE, intersectsPassage, suggestLabelPosition, surfaceSize, validatePlacement } from '../src/core/layout.ts'
import { catalogue } from '../src/core/catalogue.ts'
import type { Artwork, Placement } from '../src/core/types.ts'

const art: Artwork[] = ['a','b'].map(id => ({ id, title: id, medium: 'painting', image: '/test.jpg', width: 100, height: 60, texture: 'Oil', description: '' }))
const one: Placement = { id: 'first', artworkId: 'a', surface: 'north', x: 100, y: 30 }
const two: Placement = { ...one, id: 'second', artworkId: 'b', x: 200 }
test('wall and floor bounds use the measured room and allow flush edges', () => {
  assert.deepEqual(surfaceSize('east'), { width: 850, height: 420 })
  assert.deepEqual(surfaceSize('floor'), { width: 1200, height: 850 })
  assert.equal(validatePlacement({ ...one, x: 50 }, art, []), null)
  assert.match(validatePlacement({ ...one, x: 49.9 }, art, [])!, /fit/)
  assert.match(validatePlacement({ ...one, y: 391 }, art, [])!, /fit/)
})
test('touching, overlapping, moving, and installing the same work twice', () => {
  assert.equal(validatePlacement(two, art, [one]), null)
  assert.match(validatePlacement({ ...two, x: 199.9 }, art, [one])!, /overlap/)
  assert.equal(validatePlacement({ ...one, x: 205 }, art, [one]), null)
  assert.match(validatePlacement({ ...one, id: 'copy' }, art, [one])!, /already/)
  assert.equal(validatePlacement({ ...two, surface: 'south', x: one.x }, art, [one]), null)
})
test('floor footprints and wall labels participate in collision checks', () => {
  const statue: Artwork = { ...art[0], medium: 'sculpture', mount: 'floor', height: 180, depth: 20 }
  const place: Placement = { ...one, surface: 'floor', y: 10 }
  assert.equal(validatePlacement(place, [statue], []), null)
  assert.match(validatePlacement({ ...place, y: 9 }, [statue], [])!, /fit/)
  assert.match(validatePlacement(one, [statue], [])!, /floor/)
  assert.match(validatePlacement(place, art, [])!, /floor/)
  assert.match(validatePlacement({ id: 'caption', text: 'A title', width: 5, height: 10, surface: 'north', x: 100, y: 25 }, art, [one])!, /overlap/)
})
test('all curated installations satisfy the same rules as student shows', () => {
  for (const exhibit of catalogue) for (const place of exhibit.placements) {
    assert.equal(validatePlacement(place, exhibit.artworks, exhibit.placements, exhibit.roomVersion), null, exhibit.title)
  }
})
test('work can fit under a ceiling fitting up to its clearance or stand beside it', () => {
  const flat: Artwork = { ...art[0], medium: 'sculpture', mount: 'floor', width: 24, depth: 20, height: 220 }
  const place: Placement = { ...one, surface: 'floor', x: 153, y: 531 }
  assert.equal(validatePlacement(place, [flat], [], 'light-hall'), null)
  const tall = { ...flat, height: 390 }
  assert.match(validatePlacement(place, [tall], [], 'light-hall')!, /glass/)
  assert.equal(validatePlacement({ ...place, x: 1070 }, [tall], [], 'light-hall'), null)
  const underPendant = { ...place, x: 320, y: 425 }
  assert.equal(validatePlacement(underPendant, [{ ...tall, height: 372 }], [], 'salon'), null)
  assert.match(validatePlacement(underPendant, [tall], [], 'salon')!, /pendant/)
  assert.equal(validatePlacement({ ...underPendant, x: 369 }, [tall], [], 'salon'), null)
})
test('glass is reserved in both new galleries and Garden Salon reserves its two planters', () => {
  const west = { ...one, surface: 'west' as const, x: 140, y: 140 }
  for (const room of ['light-hall', 'salon'] as const) assert.ok(validatePlacement(west, art, [], room))
  assert.equal(validatePlacement(west, art, [], 'dulwich'), null)
  const sculpture: Artwork = { ...art[0], medium: 'sculpture', mount: 'floor', width: 100, height: 140, depth: 70 }
  for (const y of [115, 735]) {
    const floor = { ...one, surface: 'floor' as const, x: 100, y }
    assert.ok(validatePlacement(floor, [sculpture], [], 'salon'))
    assert.equal(validatePlacement({ ...floor, x: 200 }, [sculpture], [], 'salon'), null)
    assert.equal(validatePlacement(floor, [sculpture], [], 'light-hall'), null)
  }
})
test('a museum label starts beside the selected work and clears adjoining works and doorways', () => {
  const selected: Placement = { ...one, surface: 'east', x: 245, y: 155 }
  const gallery = { artworks: art, placements: [selected], roomVersion: 'dulwich' as const }
  const offset = art[0].width / 2 + 12 + DEFAULT_LABEL_SIZE.width / 2
  // The right-hand side of this painting opens into the adjoining room.
  assert.deepEqual(suggestLabelPosition(gallery, 'east', 'a'), [selected.x - offset, 145])
  const north: Placement = { ...selected, surface: 'north' }
  assert.deepEqual(suggestLabelPosition({ ...gallery, placements: [north] }, 'north', 'a'), [north.x + offset, 145])
  const neighbour = { ...two, x: north.x + art[0].width, y: north.y }
  assert.deepEqual(suggestLabelPosition({ ...gallery, placements: [north, neighbour] }, 'north', 'a'), [north.x - offset, 145])
  const [x, y] = suggestLabelPosition(gallery, 'south')
  assert.equal(validatePlacement({ id: 'label', surface: 'south', x, y, ...DEFAULT_LABEL_SIZE }, art, gallery.placements, 'dulwich'), null)
})
test('new hangings keep the three passages open while touching the jamb or lintel is allowed', () => {
  const atDoor: Placement = { ...one, surface: 'east', x: 425, y: 140 }
  assert.equal(intersectsPassage(atDoor, art), true)
  assert.equal(validatePlacement(atDoor, art, []), null, 'legacy hangings use an infill panel')
  for (const surface of ['east', 'west'] as const) {
    assert.match(validatePlacement({ ...atDoor, surface }, art, [], 'dulwich')!, /doorway/)
    for (const x of [245, 605]) assert.equal(validatePlacement({ ...atDoor, surface, x }, art, [], 'dulwich'), null)
    assert.equal(validatePlacement({ ...atDoor, surface, y: 350 }, art, [], 'dulwich'), null)
  }
  const label: Placement = { id: 'label', text: 'A study', surface: 'south', x: 600, y: 275, width: 40, height: 10 }
  assert.match(validatePlacement(label, art, [], 'dulwich')!, /doorway/)
  assert.equal(validatePlacement({ ...label, y: 285 }, art, [], 'dulwich'), null)
  assert.equal(validatePlacement({ ...label, surface: 'north' }, art, [], 'dulwich'), null)
})
test('a floor sculpture cannot cross the ceiling or interpenetrate a wall-mounted relief', () => {
  const statue: Artwork = { ...art[1], medium: 'sculpture', mount: 'floor', depth: 100, height: 200 }
  const floor: Placement = { ...two, surface: 'floor', x: 100, y: 50 }
  assert.match(validatePlacement(floor, [art[0], statue], [one])!, /overlap/)
  assert.equal(validatePlacement({ ...floor, y: 52.7 }, [art[0], statue], [one]), null)
  assert.match(validatePlacement(floor, [{ ...statue, height: 421 }], [])!, /inside/)
})
