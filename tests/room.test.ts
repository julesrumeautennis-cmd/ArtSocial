import assert from 'node:assert/strict'
import { test } from 'node:test'
import { closedPassages, walkable } from '../src/gallery/museumPlan.ts'
import { catalogue } from '../src/core/catalogue.ts'
import type { Placement } from '../src/core/types.ts'

test('the visitor can walk continuously through each doorway and stays inside the rooms', () => {
  const open = closedPassages(catalogue[0])
  assert.equal(open.size, 0)
  for (let cm = 0; cm <= 1000; cm += 5) {
    assert.equal(walkable(cm / 100, 0, open), true)
    assert.equal(walkable(-cm / 100, 0, open), true)
    if (cm <= 700) assert.equal(walkable(0, cm / 100, open), true)
  }
  assert.equal(walkable(6.2, 2.5, open), false)
  assert.equal(walkable(-6.2, -2.5, open), false)
  assert.equal(walkable(2, 4.5, open), false)
  assert.equal(walkable(0, -4.5, open), false)
  assert.equal(walkable(14, 0, open), false)
  assert.equal(walkable(0, 10, open), false)
})

test('a legacy work and a legacy wall text close just their respective passages', () => {
  const artworks = catalogue[0].artworks
  const placements: Placement[] = [
    { id: 'old-work', artworkId: artworks[0].id, surface: 'west', x: 425, y: 160 },
    { id: 'old-label', text: 'Gallery notes', surface: 'south', x: 600, y: 200, width: 80, height: 25 },
  ]
  const closed = closedPassages({ artworks, placements })
  assert.deepEqual([...closed].sort(), ['south', 'west'])
  assert.equal(walkable(-6, 0, closed), false)
  assert.equal(walkable(0, 4.25, closed), false)
  assert.equal(walkable(6, 0, closed), true)
  const open = closedPassages({ artworks, placements: [{ ...placements[0], x: 140 }] })
  assert.equal(walkable(-6, 0, open), true)
})
