import { test, expect, type Page } from '@playwright/test'
import { signInArtist } from './account'
import { catalogue } from '../../src/core/catalogue'
import type { Exhibition } from '../../src/core/types'

async function waitForArtworkTexture(page: Page, url: string) {
  await page.evaluate(async source => {
    const image = new Image()
    image.src = source
    await image.decode()
    await new Promise<void>(resolve => requestAnimationFrame(() => requestAnimationFrame(() => resolve())))
  }, url)
}

async function saveCopies(page: Page, copies: Exhibition[]) {
  const owner = await signInArtist(page)
  await page.goto('/profile')
  await page.evaluate(({exhibitions, owner}) => {
    for (const show of exhibitions) localStorage.setItem('artsocial.account.' + owner + '.draft.' + show.id, JSON.stringify(show))
  }, {exhibitions: copies, owner})
  await page.reload()
  return owner
}

function reserveDraft(): Exhibition {
  const edition = catalogue[0]
  return {
    ...edition, id: 'reserve-gestures', title: 'Reserve studies', status: 'draft', placements: [],
    artworks: Array.from({ length: 14 }, (_, index) => ({
      ...edition.artworks[index % edition.artworks.length], id: 'study-' + index, title: 'Study ' + (index + 1),
    })),
  }
}

test('an artist can choose the gallery on the first screen of a new exhibition', async ({ page }) => {
  await signInArtist(page)
  await page.goto('/')
  await page.getByRole('button', { name: 'Create exhibition', exact: true }).first().click()
  const room = page.getByLabel('Gallery room')
  await expect(room.locator('optgroup[label="Install your artworks"] option')).toHaveText(['Dulwich Gallery', 'Light Hall', 'Garden Salon'])
  await room.selectOption({ label: 'Light Hall' })
  await page.reload()
  await expect(room).toHaveValue('light-hall')
  await expect(page.locator('[data-gallery-room="light-hall"]')).toBeVisible()
  await page.getByRole('button', { name: 'Start exhibition' }).click()
  await expect(page.getByRole('button', { name: 'Photography' })).toBeVisible()
})

test('an artist publishes and revises an introduction to an existing museum', async ({ page, request }) => {
  const owner = await signInArtist(page)
  await page.goto('/create')
  await page.getByLabel('Gallery room').selectOption({ label: 'Les Nymphéas' })
  await page.getByRole('button', { name: 'Start exhibition' }).click()
  const draftUrl = page.url()
  await page.getByLabel('Exhibition title').fill('Looking at water')
  await page.getByLabel('Curated by').fill('Student curator')
  await page.getByLabel('Description').fill('Follow the water from one oval room to the next.')
  await page.reload()
  await expect(page.getByLabel('Exhibition title')).toHaveValue('Looking at water')
  await page.getByRole('button', { name: 'Preview', exact: true }).click()
  await expect(page.getByRole('heading', { name: 'Looking at water' })).toBeVisible()
  await expect(page.getByRole('button', { name: /Works 8/ })).toBeVisible()
  await page.getByRole('button', { name: 'Exit exhibition' }).click()
  await page.getByRole('button', { name: 'Publish exhibition' }).click()
  await expect(page).toHaveURL(/\/visit\//)
  const publishedUrl = page.url()
  const id = new URL(publishedUrl).pathname.split('/').pop()!
  const endpoint = '/api/exhibitions/' + id
  const show = await (await request.get(endpoint)).json()
  expect(id).not.toBe('les-nympheas')
  expect(show).toMatchObject({ artistId: owner, artist: 'Student curator', title: 'Looking at water', museumId: 'les-nympheas', views: 0, placements: [] })
  expect(show.artworks).toHaveLength(8)
  expect((await (await request.post(endpoint + '/visits')).json()).views).toBe(1)
  await page.goto('/storage')
  await expect(page.getByRole('heading', { name: 'Your storage is empty' })).toBeVisible()
  await page.goto(draftUrl)
  await page.getByLabel('Exhibition title').fill('Looking at Monet’s water')
  await page.getByRole('button', { name: 'Publish exhibition' }).click()
  await expect(page).toHaveURL(publishedUrl)
  expect(await (await request.get(endpoint)).json()).toMatchObject({ title: 'Looking at Monet’s water', views: 1, museumId: 'les-nympheas' })
})

test('a six-work desktop reserve fits on screen and stays interactive after losing WebGL', async ({ page }) => {
  const draft = reserveDraft()
  draft.artworks = draft.artworks.slice(0, 6)
  await saveCopies(page, [draft])
  await page.goto('/storage')
  const collection = page.getByRole('group', { name: 'Artwork collection' })
  await expect(collection).toHaveAttribute('data-collection-renderer', 'webgl')
  const works = collection.getByRole('button', { name: /^Inspect / })
  await expect(works).toHaveCount(6)
  await expect(page.getByRole('button', { name: /^Scroll (left|right)$/ })).toHaveCount(0)
  const captions = collection.locator('.as-storage-caption')
  for (const caption of await captions.all()) await expect(caption).toBeInViewport({ ratio: .99 })
  const positions = await works.evaluateAll(items => items.map(item => item.getBoundingClientRect().bottom))
  expect(Math.min(...positions.slice(3))).toBeGreaterThan(Math.max(...positions.slice(0, 3)))
  for (const work of await works.all()) await expect(work).toBeInViewport({ ratio: .99 })

  await collection.locator('canvas').evaluate(canvas =>
    (canvas as HTMLCanvasElement).getContext('webgl2')!.getExtension('WEBGL_lose_context')!.loseContext())
  await expect(collection).toHaveAttribute('data-collection-renderer', '2d')
  const third = works.nth(2)
  await third.focus()
  const frame = third.locator('img')
  await expect(frame).toBeVisible()
  const normal = await frame.evaluate(img => getComputedStyle(img.parentElement!).transform)
  await third.press('Shift+ArrowLeft')
  await expect.poll(() => frame.evaluate(img => getComputedStyle(img.parentElement!).transform)).not.toBe(normal)
  await third.press('Enter')
  await expect(page.getByRole('heading', { name: 'Study 3' })).toBeVisible()
})

test('the studio reserve turns a work before inspection and scrolls through a long collection', async ({ page }) => {
  const draft = reserveDraft()
  const owner = await saveCopies(page, [draft])
  await page.evaluate(({owner, id}) => localStorage.setItem('artsocial.account.' + owner + '.studio.' + id,
    JSON.stringify({ stage: 'storage', surface: 'north', media: ['painting'] })), { owner, id: draft.id })
  await page.goto('/studio/' + draft.id)
  const collection = page.getByRole('group', { name: 'Artwork collection' })
  await expect(collection).toHaveAttribute('data-collection-renderer', 'webgl')
  const first = collection.getByRole('button', { name: 'Inspect Study 1 from Reserve studies', exact: true })
  await expect(first).toBeInViewport()
  await waitForArtworkTexture(page, draft.artworks[0].image)
  const box = (await first.boundingBox())!
  const x = Math.round(box.x + box.width / 2), y = Math.round(box.y + box.height / 2)
  const sample = () => page.screenshot({ clip: { x: x - 32, y: y - 28, width: 64, height: 56 } })
  const inclined = await sample()
  await page.mouse.move(x, y)
  await expect.poll(async () => !(await sample()).equals(inclined)).toBe(true)
  const facing = await sample()
  await page.mouse.down()
  await page.mouse.move(x + 104, y + 19, { steps: 10 })
  await expect.poll(async () => !(await sample()).equals(facing)).toBe(true)
  await page.mouse.up()
  await expect(page.getByRole('heading', { name: 'Artwork storage' })).toBeVisible()
  await expect(first).toBeFocused()
  const draftBytes = await page.evaluate(({id, owner}) => localStorage.getItem('artsocial.account.' + owner + '.draft.' + id), { id: draft.id, owner })
  expect(JSON.parse(draftBytes!).artworks).toEqual(draft.artworks)

  await first.press('ArrowDown')
  const fourth = collection.getByRole('button', { name: 'Inspect Study 4 from Reserve studies', exact: true })
  await expect(fourth).toBeFocused()
  // The native page scroll reveals the next rows over the same continuous background.
  const viewport = (await collection.boundingBox())!
  await page.mouse.move(viewport.x + viewport.width / 2, viewport.y + 90)
  await page.mouse.wheel(0, 1750)
  await expect(first).not.toBeInViewport()
  await page.keyboard.press('End')
  const last = collection.getByRole('button', { name: 'Inspect Study 14 from Reserve studies', exact: true })
  await expect(last).toBeFocused()
  await expect(last).toBeInViewport({ ratio: .6 })
  await waitForArtworkTexture(page, draft.artworks[13].image)
  const lastFacing = await last.screenshot()
  await last.press('Shift+ArrowLeft')
  await expect.poll(async () => !(await last.screenshot()).equals(lastFacing)).toBe(true)
  await expect(last).toBeFocused()
  await last.press('Enter')
  await expect(page.getByRole('heading', { name: 'Study 14' })).toBeVisible()
  await page.getByRole('button', { name: 'All artworks', exact: true }).click()
  await expect(last).toBeFocused()
  await expect(last).toBeInViewport({ ratio: .6 })
})

test('a touch drag rotates a work, a vertical swipe browses, and a tap opens the work', async ({ browser, baseURL }) => {
  const context = await browser.newContext({ baseURL, viewport: { width: 414, height: 860 }, isMobile: true, hasTouch: true, reducedMotion: 'reduce' })
  try {
    const page = await context.newPage()
    const draft = reserveDraft()
    await saveCopies(page, [draft])
    await page.getByRole('button', { name: 'Your Storage', exact: true }).tap()
    const collection = page.getByRole('group', { name: 'Artwork collection' })
    await expect(collection).toHaveAttribute('data-collection-renderer', 'webgl')
    const first = collection.getByRole('button', { name: 'Inspect Study 1 from Reserve studies', exact: true })
    await waitForArtworkTexture(page, draft.artworks[0].image)
    const initial = (await first.boundingBox())!
    const cdp = await context.newCDPSession(page)
    async function swipe(startX: number, startY: number, endX: number, endY = startY) {
      await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x: startX, y: startY }] })
      for (let step = 1; step <= 8; step++) {
        await cdp.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [{ x: startX + (endX - startX) * step / 8, y: startY + (endY - startY) * step / 8 }] })
      }
      await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] })
    }
    const x = initial.x + initial.width / 2, y = initial.y + initial.height / 2
    const sample = () => page.screenshot({ clip: { x: Math.round(x) - 22, y: Math.round(y) - 24, width: 44, height: 48 } })
    const inclined = await sample()
    const scrollPosition = () => page.evaluate(() => window.scrollY)
    const atRest = await scrollPosition()
    await swipe(x, y, Math.min(x + 90, 405))
    await expect(page.getByRole('heading', { name: 'Artwork storage' })).toBeVisible()
    expect(await scrollPosition()).toBe(atRest)
    await expect.poll(async () => !(await sample()).equals(inclined)).toBe(true)
    await swipe(205, 700, 205, 175)
    await expect.poll(scrollPosition).toBeGreaterThan(atRest)
    await expect(first).not.toBeInViewport()
    const name = await collection.getByRole('button', { name: /^Inspect / }).evaluateAll(elements => {
      return elements.find(element => {
        const b = element.getBoundingClientRect(), x = b.x + b.width / 2, y = b.y + b.height / 2
        return b.width > 0 && x > 20 && x < window.innerWidth - 20 && element.contains(document.elementFromPoint(x, y))
      })?.getAttribute('aria-label')
    })
    expect(name).toMatch(/^Inspect Study \d+ from Reserve studies$/)
    await collection.getByRole('button', { name: name!, exact: true }).tap()
    await expect(page.getByRole('heading', { name: name!.split(' from ')[0].slice(8) })).toBeVisible()
    await expect(page.getByRole('button', { name: 'Edit artwork' })).toHaveCount(0)
  } finally { await context.close() }
})

test('the private reserve shows every work, opens its owning exhibition, and saves privately', async ({ page }) => {
  const [first, second] = catalogue[0].artworks
  const local: Exhibition = { ...catalogue[0], id: 'my-river', title: 'River studies', status: 'draft',
    artworks: [first, second], placements: [] }
  // Two different owner copies may contain the same artwork ID. One also has an uninstalled work.
  const revision: Exhibition = { ...catalogue[0], title: 'Working edition', artworks: [first], placements: [catalogue[0].placements[0]] }
  await saveCopies(page, [local, revision])
  const shelf = page.getByRole('button', { name: 'Your Storage', exact: true })
  await shelf.click()
  await expect(page).toHaveURL(/\/storage$/)
  const group = page.getByRole('group', { name: 'Artwork collection' })
  await expect(group).toHaveAttribute('data-collection-renderer', 'webgl')
  await expect(group.getByRole('button')).toHaveCount(3)
  const fromEdition = 'Inspect ' + first.title + ' from Working edition'
  await group.getByRole('button', { name: fromEdition, exact: true }).click()
  await page.getByRole('button', { name: 'Edit artwork' }).click()
  await page.getByLabel('Title', { exact: true }).fill('Private retitle')
  await page.getByRole('button', { name: 'Save and return' }).click()
  await expect(page.getByRole('heading', { name: 'Private retitle' })).toBeVisible()
  await page.getByRole('button', { name: 'All artworks', exact: true }).click()
  await expect(group.getByRole('button', { name: 'Inspect Private retitle from Working edition' })).toBeFocused()
  await expect(group.getByRole('button', { name: 'Inspect ' + first.title + ' from River studies', exact: true })).toBeVisible()
  const response = await page.request.get('/api/exhibitions/' + revision.id)
  expect((await response.json()).artworks[0].title).toBe(first.title)
  await page.getByRole('button', { name: 'Back to profile' }).click()
  await expect(shelf).toBeFocused()
  await page.goto('/storage')
  await expect(group.getByRole('button', { name: 'Inspect Private retitle from Working edition' })).toBeVisible()
})

test('a room change validates installed works and the new choice survives a reload', async ({ page }) => {
  const work = catalogue[0].artworks[0]
  const draft: Exhibition = { ...catalogue[1], id: 'room-choice', status: 'draft',
    artworks: [work], placements: [{ id: 'on-west', artworkId: work.id, surface: 'west', x: 145, y: 155 }] }
  const owner = await saveCopies(page, [draft])
  await page.evaluate(({owner, id}) => localStorage.setItem('artsocial.account.' + owner + '.studio.' + id,
    JSON.stringify({ stage: 'overview', surface: 'north', media: ['painting'] })), { owner, id: draft.id })
  await page.goto('/studio/' + draft.id)
  const room = page.getByLabel('Gallery room')
  await room.selectOption('salon')
  await expect(page.getByRole('alert')).toBeVisible()
  await expect(room).toHaveValue('dulwich')
  const clear: Exhibition = { ...draft, placements: [] }
  await saveCopies(page, [clear])
  await page.goto('/studio/' + draft.id)
  await room.selectOption('light-hall')
  await page.reload()
  await expect(room).toHaveValue('light-hall')
  await expect(page.locator('[data-gallery-mode="overview"]')).toHaveAttribute('data-gallery-room', 'light-hall')
})

test('the two public editions enter different 3D rooms on a landscape phone', async ({ browser }) => {
  const context = await browser.newContext({ isMobile: true, hasTouch: true, viewport: { width: 860, height: 430 }, reducedMotion: 'reduce' })
  try {
    const page = await context.newPage()
    const errors: string[] = []
    page.on('pageerror', error => errors.push(error.message))
    page.on('console', message => {
      if (message.type() === 'error' && /webgl|shader/i.test(message.text())) errors.push(message.text())
    })
    page.on('response', response => {
      if (new URL(response.url()).pathname.startsWith('/gallery/') && response.status() >= 400) errors.push(response.url())
    })
    const root = String(test.info().project.use.baseURL)
    for (const [slug, room] of [['the-shape-of-light', 'light-hall'], ['studies-in-stillness', 'salon']]) {
      await page.goto(root + '/visit/' + slug)
      const scene = page.locator('[data-gallery-mode="visit"]')
      await expect(scene).toHaveAttribute('data-gallery-room', room)
      await expect(scene).toHaveAttribute('data-gallery-renderer', 'webgl')
      await page.getByRole('button', { name: 'Enter gallery' }).tap()
      await expect(page.getByText('Loading gallery…')).toBeHidden()
      await expect(page.getByRole('button', { name: 'Move forward' })).toBeVisible()
      await page.getByRole('button', { name: /Works \d/ }).tap()
      await expect(page.getByRole('heading', { name: 'Exhibition works' })).toBeVisible()
      await expect(page.locator('dialog .ag-catalogue-items button')).toHaveCount(4)
    }
    expect(errors).toEqual([])
    await page.goto(root + '/storage')
    await expect(page.getByLabel('Username', {exact:true})).toBeVisible()
    await expect(page.getByRole('button', { name: 'Create exhibition' })).toHaveCount(0)
  } finally { await context.close() }
})
