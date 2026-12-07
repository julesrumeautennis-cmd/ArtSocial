import { expect, test } from '@playwright/test'
import { getMuseumTemplate } from '../../src/core/museums'

const museum = getMuseumTemplate('les-nympheas')!

test('a visitor enters the museum once and returns to the original search', async ({ page }) => {
  await page.route(museum.url, route => route.fulfill({ contentType: 'text/html', body: '<main>Museum tour</main>' }))
  let visits = 0
  await page.route('**/api/exhibitions/' + museum.id + '/visits', route => route.fulfill({ json: { views: ++visits } }))
  await page.goto('/explore?q=Nymph')
  const card = page.getByRole('button', { name: 'Visit ' + museum.title, exact: true })
  await card.click()
  await expect(page).toHaveURL('/visit/' + museum.id)
  await expect(page.getByRole('heading', { name: museum.title })).toBeVisible()
  await expect(page.locator('iframe')).toHaveCount(0)
  expect(visits).toBe(0)

  await page.getByRole('button', { name: 'Works 8' }).click()
  await page.getByRole('button', { name: new RegExp(museum.artworks[0].title) }).click()
  await expect(page.getByRole('link', { name: 'View image source' })).toHaveAttribute('href', museum.artworks[0].sourceUrl)
  await page.getByRole('button', { name: 'Close artwork catalogue' }).click()
  await page.getByRole('button', { name: 'Enter gallery' }).click()
  await expect(page.frameLocator('iframe').getByText('Museum tour')).toBeVisible()
  await expect.poll(() => visits).toBe(1)
  await expect(page.getByRole('link', { name: 'Open museum tour in a new tab' })).toHaveAttribute('href', museum.url)
  await page.getByRole('button', { name: 'Exit exhibition' }).click()
  await expect(page).toHaveURL('/explore?q=Nymph')
  await expect(card).toBeFocused()
})

test.describe('on a landscape phone', () => {
  test.use({ viewport: { width: 844, height: 390 }, hasTouch: true, isMobile: true })

  test('a shared museum exhibition credits its curator and the original artist', async ({ page }) => {
    const show = { id: 'a-morning-at-the-museum', museumId: museum.id, artistId: 'artist-1',
      title: 'A morning at the museum', artist: 'Sam', description: 'An early visit.', cover: museum.cover, artworks: museum.artworks, placements: [], status: 'published' }
    await page.route('**/api/exhibitions/' + show.id, route => route.fulfill({ json: show }))
    await page.route('**/api/exhibitions/' + show.id + '/visits', route => route.fulfill({ json: { views: 1 } }))
    await page.route(museum.url, route => route.fulfill({ contentType: 'text/html', body: '<main>Museum tour</main>' }))
    await page.goto('/visit/' + show.id)
    await expect(page.getByText('Curated by Sam')).toBeVisible()
    await page.getByRole('button', { name: 'Works 8' }).tap()
    await page.getByRole('button', { name: new RegExp(museum.artworks[0].title) }).tap()
    await expect(page.getByText(museum.artist, { exact: true })).toBeVisible()
    await page.getByRole('button', { name: 'Close artwork catalogue' }).tap()
    await page.getByRole('button', { name: 'Enter gallery' }).tap()
    await expect(page.frameLocator('iframe').getByText('Museum tour')).toBeVisible()
    await expect(page.locator('iframe')).toBeInViewport({ ratio: 1 })
    const exit = page.getByRole('button', { name: 'Exit exhibition' })
    await expect(exit).toBeInViewport({ ratio: 1 })
    await exit.tap()
    await expect(page).toHaveURL('/')
  })
})
