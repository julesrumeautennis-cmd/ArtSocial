import { test, expect, type Page } from '@playwright/test'
import { catalogue } from '../../src/core/catalogue'
import type { Exhibition } from '../../src/core/types'

async function saveCopies(page: Page, copies: Exhibition[]) {
  await page.goto('/profile')
  await page.evaluate(exhibitions => {
    for (const show of exhibitions) localStorage.setItem('artsocial.draft.v1.' + show.id, JSON.stringify(show))
  }, copies)
  await page.reload()
}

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
  await saveCopies(page, [draft])
  await page.evaluate(id => localStorage.setItem('artsocial.studio.v1.' + id,
    JSON.stringify({ stage: 'overview', surface: 'north', media: ['painting'] })), draft.id)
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
    const root = String(test.info().project.use.baseURL)
    for (const [slug, room] of [['the-shape-of-light', 'light-hall'], ['studies-in-stillness', 'salon']]) {
      await page.goto(root + '/visit/' + slug)
      const scene = page.locator('[data-gallery-mode="visit"]')
      await expect(scene).toHaveAttribute('data-gallery-room', room)
      await expect(scene).toHaveAttribute('data-gallery-renderer', 'webgl')
      await page.getByRole('button', { name: 'Enter gallery' }).tap()
      await expect(page.getByRole('button', { name: 'Move forward' })).toBeVisible()
      await page.getByRole('button', { name: /Works \d/ }).tap()
      await expect(page.getByRole('heading', { name: 'Exhibition works' })).toBeVisible()
      await expect(page.locator('dialog .ag-catalogue-items button')).toHaveCount(4)
    }
    expect(errors).toEqual([])
    await page.goto(root + '/storage')
    await expect(page.getByRole('heading', { name: 'Your storage is empty' })).toBeVisible()
    await expect(page.getByRole('button', { name: 'Create exhibition' })).toHaveCount(0)
    await page.getByRole('button', { name: 'Back to profile' }).tap()
    await expect(page).toHaveURL(/\/profile$/)
  } finally { await context.close() }
})
