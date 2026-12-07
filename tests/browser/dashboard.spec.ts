import { test, expect } from '@playwright/test'
import { catalogue } from '../../src/core/catalogue'
import { signInArtist } from './account'

for (const viewport of [{ width: 1280, height: 720 }, { width: 390, height: 750 }]) {
  test.describe(`dashboard navigation at ${viewport.width}px`, () => {
    test.use({ viewport, isMobile: viewport.width < 500, hasTouch: viewport.width < 500 })
    test('navigation stays accessible at the bottom of Home and Explore', async ({ page }) => {
      const shows = Array.from({ length: 12 }, (_, i) => ({ ...catalogue[0], id: 'study-' + i, title: 'Study ' + i }))
      await page.route('**/api/exhibitions', route => route.fulfill({ json: shows }))
      for (const path of ['/', '/explore?q=Study']) {
        await page.goto(path)
        await expect(page.getByRole('heading', { name: 'Study 11', exact: false })).toBeVisible()
        await page.mouse.wheel(0, 100000)
        await expect.poll(() => page.evaluate(() => scrollY > 100 && innerHeight + scrollY >= document.documentElement.scrollHeight - 1)).toBe(true)
        const nav = page.getByRole('navigation', { name: 'Main navigation' })
        await expect(nav).toBeInViewport({ ratio: 1 })
        const destination = nav.getByRole('button', { name: path === '/' ? 'Explore' : 'Home' })
        await destination.click({ trial: true })
        await destination.focus()
        await page.keyboard.press('Enter')
        await expect(destination).toHaveAttribute('aria-current', 'page')
      }
    })
  })
}

test('exit and browser Back return to the exact search, card and scroll position', async ({ page }) => {
  const monet = catalogue[0]
  const above = Array.from({ length: 15 }, (_, i) => ({ ...monet, id: 'demo-' + i, title: 'Light study ' + i, updatedAt: '2027-01-01T00:00:00Z' }))
  await page.route('**/api/exhibitions', r => r.fulfill({ json: [...above, ...catalogue] }))
  await page.goto('/explore?collection=student')
  const search = page.getByRole('searchbox')
  await search.fill('Monet')
  await page.getByLabel('Sort exhibitions').selectOption('recent')
  await page.reload()
  await expect(search).toHaveValue('Monet')
  await expect(page.getByLabel('Sort exhibitions')).toHaveValue('recent')
  const card = page.locator('[data-return-key="explore-the-shape-of-light"]')
  await card.scrollIntoViewIfNeeded()
  await card.focus()
  const top = await page.evaluate(() => scrollY)
  expect(top).toBeGreaterThan(100)
  const url = page.url()
  expect(new URL(url).searchParams.get('collection')).toBe('student')
  for (const useBrowser of [false, true]) {
    await card.press('Enter')
    await expect(page).toHaveTitle('The Shape of Light · ArtSocial')
    if (useBrowser) await page.goBack()
    else await page.getByRole('button', { name: 'Exit exhibition' }).click()
    await expect(page).toHaveURL(url)
    await expect(search).toHaveValue('Monet')
    await expect(card).toBeFocused()
    expect(Math.abs(await page.evaluate(() => scrollY) - top)).toBeLessThan(3)
  }
  await search.fill('No matching collection')
  await page.getByRole('button', { name: 'Clear search' }).click()
  await expect(search).toBeFocused()
  await expect(search).toHaveValue('')
})

test('Home resumes a private draft and the portfolio shows the published artwork and contact links', async ({ page }) => {
  const published = catalogue[0]
  const id = await signInArtist(page)
  await page.goto('/profile')
  await expect(page.getByRole('heading', { name: 'Manage your exhibitions' })).toBeVisible()
  await expect(page.getByRole('heading', { name: 'No exhibitions yet.' })).toBeVisible()
  await expect(page.getByText('Change password', { exact: true })).toHaveCount(0)
  await expect(page.getByRole('heading', { name: 'No published artworks yet.' })).toBeVisible()
  await expect(page.getByText('Unranked', { exact: true })).toBeVisible()
  await page.getByRole('button', { name: 'Edit profile' }).click()
  await page.getByLabel('Name', { exact: true }).fill('Student studio')
  await page.getByLabel('Bio', { exact: true }).fill('Prints and paintings.')
  await page.getByLabel('Website', { exact: true }).fill('https://example.org')
  await page.getByLabel('CV link', { exact: true }).fill('https://example.org/cv.pdf')
  await page.getByRole('button', { name: 'Save changes' }).click()
  await expect(page.getByRole('heading', { name: 'Student studio' })).toBeVisible()
  const own = { ...published, artistId: id, views: 60, artworks: [...published.artworks, published.artworks[0]] }
  const other = { ...catalogue[1], artistId: 'art-showcase', views: 90 }
  const lower = { ...catalogue[2], artistId: 'student-studio', views: 27 }
  await page.route('**/api/exhibitions', r => r.fulfill({ json: [lower, other, own] }))
  await page.evaluate(({ id, show }) => {
    const prefix = 'artsocial.account.' + id + '.draft.'
    const local = { ...show, artworks: [{ ...show.artworks[0], title: 'Unpublished replacement' }] }
    localStorage.setItem(prefix + show.id, JSON.stringify(local))
    localStorage.setItem(prefix + 'unfinished', JSON.stringify({ ...show, id: 'unfinished', title: 'Winter in progress', status: 'draft', placements: [], artworks: [] }))
  }, { id, show: published })
  await page.goto('/')
  const resume = page.getByRole('button', { name: 'Resume draft' })
  await resume.click()
  await expect(page).toHaveURL(/\/studio\/unfinished$/)
  await page.getByRole('button', { name: 'Exit studio' }).click()
  await expect(resume).toBeFocused()
  await page.getByRole('navigation', { name: 'Main navigation' }).getByText('Profile', { exact: true }).click()
  await expect(page.getByRole('button', { name: 'Edit Winter in progress' })).toBeVisible()
  await expect(page.locator('main h2')).toHaveText(['Manage your exhibitions', 'Published artworks'])
  await expect(page.getByRole('button', { name: 'Your Storage' })).toBeVisible()
  await expect(page.getByRole('button', { name: /Publish an exhibition/ })).toBeVisible()
  await expect(page.getByText('Followers', { exact: true })).toBeVisible()
  await expect(page.getByText('Rank by views', { exact: true })).toBeVisible()
  await expect(page.getByText('#2', { exact: true })).toBeVisible()
  await expect(page.getByRole('button', { name: 'View Water Lilies in The Shape of Light' })).toHaveCount(1)
  await expect(page.getByRole('button', { name: 'View Cliff Walk at Pourville in The Shape of Light' })).toBeVisible()
  await expect(page.getByText('Unpublished replacement', { exact: true })).toHaveCount(0)
  await expect(page.getByRole('link', { name: 'View CV' })).toHaveAttribute('href', 'https://example.org/cv.pdf')
  await expect(page.getByRole('link', { name: 'Website' })).toHaveAttribute('href', 'https://example.org/')
  await page.getByRole('button', { name: 'Edit profile' }).click()
  await expect(page.getByLabel('Name', { exact: true })).toBeFocused()
  await page.getByRole('button', { name: 'Cancel', exact: true }).click()
  await expect(page.getByRole('button', { name: 'Edit profile' })).toBeFocused()
})


test('Home ranks every published exhibition and opens it from the cover', async ({ page }) => {
  const shows = catalogue.map((show, index) => ({ ...show, views: (index + 1) * 100 }))
  const artistExhibition = { ...shows[0], id: 'winter-in-print', title: 'Winter in Print', artist: 'Maya Hart', views: 500 }
  const draft = { ...artistExhibition, id: 'unpublished', title: 'Unpublished', status: 'draft', views: 900 }
  await page.route('**/api/exhibitions', r => r.fulfill({ json: [draft, ...shows, artistExhibition] }))
  await page.route('**/api/exhibitions/winter-in-print', r => r.fulfill({ json: artistExhibition }))
  await page.goto('/')
  const trending = page.getByRole('region', { name: 'Trending exhibitions' })
  const cards = trending.getByRole('article')
  await expect(cards.getByRole('heading')).toHaveText([artistExhibition, ...shows.toReversed()].map(show => show.title))
  await expect(cards.first()).toContainText('500 views')
  await expect(cards.first()).toContainText('4 artworks')
  const base = await cards.first().evaluate(card => card.getBoundingClientRect().height)
  await cards.first().hover({ position: { x: 100, y: 25 } })
  await expect.poll(() => cards.first().evaluate(card => card.getBoundingClientRect().height)).toBeGreaterThan(base)
  await cards.first().click({ position: { x: 100, y: 25 } })
  await expect(page).toHaveTitle('Winter in Print · ArtSocial')
})

test('Explore starts with themes and each theme presents its real artwork', async ({ page }) => {
  await page.goto('/explore')
  await expect(page.getByRole('button', { name: /Visit / })).toHaveCount(0)
  const themes = [
    { name: 'Impressionism', slug: 'impressionism', exhibition: 'The Shape of Light', artwork: 'Cliff Walk at Pourville' },
    { name: 'Maritime art', slug: 'maritime-art', exhibition: 'After the Tide', artwork: 'The Herring Net' },
    { name: 'Still life', slug: 'still-life', exhibition: 'Studies in Stillness', artwork: 'The Basket of Apples' },
    { name: 'Early photography', slug: 'early-photography', exhibition: 'After the Tide', artwork: 'The Great Wave, Sète' },
  ]
  for (const theme of themes) {
    const style = page.getByRole('button', { name: theme.name, exact: true })
    await style.click()
    await expect(style).toHaveAttribute('aria-pressed', 'true')
    await expect(page).toHaveURL(new RegExp('style=' + theme.slug))
    const results = page.getByRole('region', { name: theme.name, exact: true })
    await expect(results.getByRole('button', { name: 'Visit ' + theme.exhibition })).toBeVisible()
    await expect(results.getByText(theme.artwork, { exact: true })).toBeVisible()
  }
  await page.getByRole('button', { name: 'Impressionism', exact: true }).click()
  await expect(page.getByRole('button', { name: 'Visit Les Nymphéas' })).toBeVisible()
  await page.getByRole('searchbox').fill("Musee de l'Orangerie")
  await expect(page.getByRole('button', { name: 'Visit Les Nymphéas' })).toBeVisible()
  await expect(page.getByText('Musée de l’Orangerie, Paris', { exact: true })).toBeVisible()
  await page.getByRole('searchbox').fill('nympheas')
  await expect(page.getByRole('button', { name: 'Visit Les Nymphéas' })).toBeVisible()
  await page.getByRole('searchbox').fill('Stillness')
  await expect(page.getByRole('button', { name: 'Visit Studies in Stillness' })).toBeVisible()
  await expect(page).not.toHaveURL(/style=/)
})
