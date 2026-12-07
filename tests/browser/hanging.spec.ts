import { test, expect, type Page } from '@playwright/test'
import { signInArtist } from './account'
import { catalogue } from '../../src/core/catalogue'
import type { Artwork, Exhibition, Placement } from '../../src/core/types'

function withoutWebGL(page: Page) {
  return page.addInitScript(() => {
    const get = HTMLCanvasElement.prototype.getContext
    HTMLCanvasElement.prototype.getContext = function (this: HTMLCanvasElement, type, ...args) {
      return type === 'webgl2' ? null : Reflect.apply(get, this, [type, ...args])
    } as typeof get
  })
}

async function openStudy(page: Page, stage: 'editor' | 'storage' | 'review', artworks: Artwork[], placements: Placement[], legacy = false) {
  const draft: Exhibition = { ...catalogue[0], id: 'hanging-study', status: 'draft',
    roomVersion: legacy ? undefined : 'dulwich', artworks, placements }
  const owner = await signInArtist(page)
  await page.addInitScript(({ draft, stage, owner }) => {
    const key = 'artsocial.account.' + owner + '.draft.' + draft.id
    if (localStorage.getItem(key)) return
    localStorage.setItem(key, JSON.stringify(draft))
    localStorage.setItem('artsocial.account.' + owner + '.studio.' + draft.id, JSON.stringify({
      stage, surface: 'north', artworkId: draft.artworks[0].id, media: ['painting', 'photograph'],
    }))
  }, { draft, stage, owner })
  await page.goto('/studio/' + draft.id)
  return owner
}

test.describe('Library', () => {
  test.use({ hasTouch: true, viewport: { width: 390, height: 844 } })
  test('reveals help and dimensions on demand', async ({ page }) => {
    await withoutWebGL(page)
    const art = catalogue[0].artworks.slice(0, 2).map((work, i) => ({ ...work, width: 70 + i, height: 50 }))
    await openStudy(page, 'editor', art, [])
    const library = page.getByRole('region', { name: 'Library', exact: true })
    const help = library.getByRole('button', { name: 'Library help' })
    const tip = library.getByText('Drag a work onto the surface.', { exact: false })
    await expect(tip).toBeHidden()
    await expect(library.getByText(/×/)).toHaveCount(0)
    await help.hover()
    await expect(tip).toBeVisible()
    await page.mouse.move(0, 0)
    await expect(tip).toBeHidden()
    await help.focus()
    await expect(tip).toBeVisible()
    await help.press('Escape')
    await expect(tip).toBeHidden()
    await help.tap()
    await expect(tip).toBeVisible()
    await library.getByRole('heading', { name: 'Library' }).tap()
    await expect(tip).toBeHidden()
    await library.getByRole('button', { name: new RegExp(art[0].title) }).tap()
    await expect(library.getByText('70 × 50 cm')).toBeVisible()
    await library.getByRole('button', { name: new RegExp(art[1].title) }).press('Enter')
    await expect(library.getByText('71 × 50 cm')).toBeVisible()
    await expect(library.getByText('70 × 50 cm')).toHaveCount(0)
  })
})

test('older drafts retain entered measurements and unfinished images receive a proportional proposal', async ({ page }) => {
  const [first, second] = catalogue[0].artworks
  await openStudy(page, 'review', [{ ...first, width: 100, height: 70 }, { ...second, width: 0, height: 0 }], [], true)
  const width = page.getByLabel('Width (cm)', { exact: true })
  const height = page.getByLabel('Height (cm)', { exact: true })
  await expect(width).toBeEditable()
  await expect(width).toHaveValue('100')
  await expect(height).toHaveValue('70')
  await page.getByRole('button', { name: 'Next artwork' }).click()
  await expect(width).toHaveValue('70')
  expect(Number(await height.inputValue())).toBeCloseTo(70 * 996 / 1686, 2)
  await page.getByRole('button', { name: 'Previous' }).click()
  await expect(height).toHaveValue('70')
  await width.fill('80')
  expect(Number(await height.inputValue())).toBeCloseTo(80 * 1619 / 1686, 2)
})

for (const fallback of [false, true]) {
  test('grab, move and correct an installed work directly on the ' + (fallback ? '2D wall' : '3D wall'), async ({ page }) => {
    if (fallback) await withoutWebGL(page)
    const art = catalogue[0].artworks.slice(0, 2).map(work => ({ ...work, width: 120, height: 90 }))
    const placements: Placement[] = art.map((work, i) => ({
      id: 'installation-' + i, artworkId: work.id, surface: 'north', x: 600 + i * 220, y: 210,
    }))
    const owner = await openStudy(page, 'editor', art, placements)
    const surface = page.locator(fallback ? '.ag-flat-surface' : 'canvas')
    await expect(surface).toBeVisible()
    await expect(page.getByText('Loading gallery…')).toBeHidden()
    await expect(page.getByRole('button', { name: 'Position', exact: true })).toHaveAttribute('aria-expanded', 'false')
    const location = () => page.evaluate(owner => {
      const draft: Exhibition = JSON.parse(localStorage.getItem('artsocial.account.' + owner + '.draft.hanging-study')!)
      const p = draft.placements.find(p => p.id === 'installation-0')!
      return { x: p.x, y: p.y, count: draft.placements.length }
    }, owner)
    // Start away from the centre of the work to catch snapping the centre to the pointer.
    const wall = (await surface.boundingBox())!
    const grip = { x: wall.x + wall.width / 2 + 15, y: wall.y + wall.height / 2 + 9 }
    async function drag(fromX: number, toX: number) {
      await page.mouse.move(fromX, grip.y)
      await page.mouse.down()
      await page.mouse.move(toX, grip.y, { steps: 10 })
      await page.mouse.up()
    }
    await drag(grip.x, grip.x - 100)
    await expect.poll(async () => (await location()).x).toBeLessThan(550)
    const moved = await location()
    expect(Math.abs(moved.y - 210)).toBeLessThanOrEqual(1)
    await drag(grip.x - 100, grip.x)
    await expect.poll(location).toEqual({ x: 600, y: 210, count: 2 })
    const pixelsPerCm = 100 / (600 - moved.x)
    await drag(grip.x, grip.x + 220 * pixelsPerCm)
    expect(await location()).toEqual({ x: 600, y: 210, count: 2 })
    await drag(grip.x, wall.x + 3)
    expect(await location()).toEqual({ x: 600, y: 210, count: 2 })
    await drag(grip.x, grip.x - 100)
    await page.reload()
    await expect(surface).toBeVisible()
    expect(await location()).toEqual(moved)
  })
}

for (const fallback of [false, true]) {
  test('visitors can read a saved wall label and return to the ' + (fallback ? 'flat gallery' : '3D gallery'), async ({ page }) => {
    if (fallback) await withoutWebGL(page)
    const art = { ...catalogue[0].artworks[0], width: 60, height: 50 }
    const heading = 'Étude des reflets'
    const body = 'A note on the artist’s work. 光と水。'
    const show = { ...catalogue[0], id: 'label-reading-study', artworks: [art], placements: [
      { id: 'work', artworkId: art.id, surface: 'north', x: 600, y: 155 },
      { id: 'caption', surface: 'north', x: 683, y: 155, width: 80, height: 34, text: heading + '\n\n' + body },
    ] }
    await page.route('**/api/exhibitions/' + show.id, route => route.fulfill({ json: show }))
    await page.route('**/api/exhibitions/' + show.id + '/visits', route => route.fulfill({ json: { views: 1 } }))
    await page.goto('/visit/' + show.id)
    await page.getByRole('button', { name: 'Enter gallery' }).click()
    if (fallback) {
      await page.getByRole('button', { name: new RegExp(heading) }).click()
    } else {
      const view = page.locator('canvas')
      await expect(view).toBeVisible()
      await expect(page.getByText('Loading gallery…')).toBeHidden()
      const wall = (await view.boundingBox())!
      // In the starting view the label is immediately to the right of the painting.
      await view.click({ position: { x: wall.width / 2 + wall.height * .12, y: wall.height / 2 } })
    }
    const reader = page.getByRole('dialog', { name: 'Wall label', exact: true })
    await expect(reader.locator('article')).toHaveJSProperty('textContent', heading + '\n\n' + body)
    await reader.getByRole('button', { name: 'Close wall label' }).press('Escape')
    await expect(reader).toBeHidden()
    if (!fallback) await expect(page.locator('canvas')).toBeFocused()
    await page.getByRole('button', { name: /^Works/ }).press('Enter')
    const list = page.getByRole('dialog', { name: 'Exhibition works' })
    const labelEntry = list.getByRole('button', { name: new RegExp(heading) })
    await labelEntry.press('Enter')
    await expect(reader).toBeVisible()
    await reader.getByRole('button', { name: 'Close wall label' }).press('Enter')
    await expect(labelEntry).toBeFocused()
    await list.getByRole('button', { name: /^Water Lilies/ }).click()
    await expect(page.getByRole('link', { name: 'Open original image' })).toBeVisible()
  })
}

test('a photograph has a continuous mat on the sides or above and below at two viewing angles', async ({ page }) => {
  const works: Artwork[] = []
  for (const [width, height] of [[400, 180], [180, 400]]) {
    const image = await page.evaluate(([width, height]) => {
      const tile = document.createElement('canvas')
      tile.width = width
      tile.height = height
      const ctx = tile.getContext('2d')!
      ctx.fillStyle = '#1080cf'
      ctx.fillRect(0, 0, width, height)
      return tile.toDataURL()
    }, [width, height])
    works.push({ ...catalogue[0].artworks[0], id: String(width), title: 'Photograph ' + width,
      medium: 'photograph', image, width: 70, height: 65 })
  }
  await openStudy(page, 'storage', works, [])
  const canvas = page.locator('canvas')
  await expect(canvas).toBeVisible()
  async function mat(horiz: boolean) {
    await expect(page.getByText('Loading gallery…')).toBeHidden()
    const capture = (await canvas.screenshot()).toString('base64')
    return page.evaluate(async ({ capture, horiz }) => {
      const image = new Image()
      image.src = 'data:image/png;base64,' + capture
      await image.decode()
      const tile = document.createElement('canvas')
      tile.width = image.width
      tile.height = image.height
      const ctx = tile.getContext('2d')!
      ctx.drawImage(image, 0, 0)
      const { data } = ctx.getImageData(0, 0, tile.width, tile.height)
      const across = horiz ? tile.width : tile.height
      const along = horiz ? tile.height : tile.width
      let total = 0, paper = 0
      // Find the blue source image in each scan line, then sample both adjacent mat strips.
      for (let index = Math.round(across * .48); index < across * .60; index += 2) {
        const offset = (at: number) => 4 * (horiz ? at * tile.width + index : index * tile.width + at)
        let from = along, to = -1
        for (let at = 0; at < along; at++) {
          const p = offset(at)
          if (data[p] < 65 && data[p + 1] > 95 && data[p + 1] < 160 && data[p + 2] > 170) {
            from = Math.min(from, at)
            to = at
          }
        }
        if (to - from < 30) continue
        for (const depth of [.025, .05, .08]) {
          const step = Math.max(2, Math.round((to - from) * depth))
          for (const at of [from - step, to + step]) {
            const p = offset(at)
            if (Math.min(data[p], data[p + 1], data[p + 2]) > 160) paper++
            total++
          }
        }
      }
      return { total, brightFraction: paper / total }
    }, { capture, horiz })
  }
  for (const [i, work] of works.entries()) {
    await page.getByLabel('Inspect artwork').selectOption(work.id)
    const rect = (await canvas.boundingBox())!
    for (let angle = 0; angle < 2; angle++) {
      if (angle) {
        const x = rect.x + rect.width * .55, y = rect.y + rect.height * .45
        await page.mouse.move(x, y)
        await page.mouse.down()
        await page.mouse.move(x + 65, y + 10, { steps: 8 })
        await page.mouse.up()
      }
      const samples = await mat(i === 0)
      expect(samples.total).toBeGreaterThan(100)
      expect(samples.brightFraction).toBeGreaterThan(.98)
    }
  }
})
