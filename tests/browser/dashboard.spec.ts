import { test, expect } from '@playwright/test'
import { catalogue } from '../../src/core/catalogue'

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
  await page.addInitScript(show => {
    const save = (key: string, value: unknown) => localStorage.setItem(key, JSON.stringify(value))
    save('artsocial.profile.v1', { name: 'Student studio', bio: 'Prints and paintings.', website: 'https://example.org', cv: 'https://example.org/cv.pdf' })
    const local = { ...show, artworks: [{ ...show.artworks[0], title: 'Unpublished replacement' }] }
    save('artsocial.draft.v1.' + show.id, local)
    save('artsocial.draft.v1.unfinished', { ...show, id: 'unfinished', title: 'Winter in progress', status: 'draft', placements: [], artworks: [] })
  }, published)
  await page.goto('/')
  const resume = page.getByRole('button', { name: 'Resume draft' })
  await resume.click()
  await expect(page).toHaveURL(/\/studio\/unfinished$/)
  await page.getByRole('button', { name: 'Exit studio' }).click()
  await expect(resume).toBeFocused()
  await page.getByRole('navigation', { name: 'Main navigation' }).getByText('Profile', { exact: true }).click()
  await expect(page.getByRole('heading', { name: 'Published exhibitions' })).toBeVisible()
  await expect(page.getByText('Water Lilies', { exact: true })).toBeVisible()
  await expect(page.getByText('Unpublished replacement', { exact: true })).toHaveCount(0)
  await expect(page.getByRole('link', { name: 'View CV' })).toHaveAttribute('href', 'https://example.org/cv.pdf')
  await expect(page.getByRole('link', { name: 'Website' })).toHaveAttribute('href', 'https://example.org/')
  await page.getByRole('button', { name: 'Edit profile' }).click()
  await expect(page.getByLabel('Name', { exact: true })).toBeFocused()
  await page.getByRole('button', { name: 'Cancel', exact: true }).click()
  await expect(page.getByRole('button', { name: 'Edit profile' })).toBeFocused()
})
