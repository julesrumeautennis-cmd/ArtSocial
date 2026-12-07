import { randomUUID } from 'node:crypto'
import { expect, test } from '@playwright/test'
import { provisionTestAccount, testAccountConfig } from '../accounts.ts'
import { signInArtist } from './account'

test('register from Create, return to the studio, and keep drafts private across sign-ins and devices', async ({ page, browser, baseURL }) => {
  const username = 'studio' + randomUUID().slice(0, 8)
  const password = randomUUID()
  await page.goto('/create')
  await page.getByRole('button', { name: 'Create account', exact: true }).click()
  await page.getByLabel('Artist name').fill('First studio')
  await page.getByLabel('Username').fill(username)
  await page.getByLabel('Password').fill(password)
  await page.getByRole('button', { name: 'Create account', exact: true }).click()
  await expect(page).toHaveURL(/\/studio\/[a-f0-9]+$/)
  const draft = page.url()
  await page.getByLabel('Gallery room').selectOption('salon')
  await expect.poll(() => page.evaluate(async () => {
    const key = Object.keys(localStorage).find(k => k.startsWith('sb-') && k.endsWith('-auth-token'))!
    const session = JSON.parse(localStorage.getItem(key)!)
    const config = (globalThis as unknown as {artSocialConfig: {supabaseUrl:string;supabasePublishableKey:string}}).artSocialConfig
    const response = await fetch(config.supabaseUrl + '/rest/v1/artist_drafts?select=document', { headers: {
      apikey: config.supabasePublishableKey, Authorization: 'Bearer ' + session.access_token,
    } })
    return (await response.json())[0]?.document.roomVersion
  })).toBe('salon')
  await page.goto('/profile')
  await page.getByRole('button', {name:'Sign out'}).click()
  await expect(page.getByLabel('Username')).toBeVisible()
  await signInArtist(page)
  await page.goto(draft)
  await expect(page.getByRole('heading', {name:'Draft unavailable'})).toBeVisible()

  const otherDevice = await browser.newContext({ baseURL })
  try {
    const next = await otherDevice.newPage()
    await next.goto(draft)
    await next.getByLabel('Username').fill(username)
    await next.getByLabel('Password').fill(password)
    await next.getByRole('button', {name:'Sign in', exact:true}).click()
    await expect(next.getByLabel('Gallery room')).toHaveValue('salon')
  } finally { await otherDevice.close() }
})

test('two artists follow and exchange private messages and a third account has an empty inbox', async ({ page, browser, baseURL }) => {
  const recipientName = 'Ava ' + randomUUID().slice(0, 8)
  const peer = await provisionTestAccount(recipientName)
  const sender = await provisionTestAccount('River Studio')
  await signInArtist(page, sender)
  await page.goto('/messages')
  await page.getByRole('button', {name:'New message'}).click()
  await page.getByRole('searchbox', {name:'Find artists'}).fill(recipientName)
  await page.getByRole('button', {name:'Follow', exact:true}).click()
  await expect(page.getByRole('button', {name:'Following'})).toHaveAttribute('aria-pressed','true')
  await page.getByRole('button', {name:'Message ' + recipientName, exact:true}).click()
  const body = 'Your last exhibition stayed with me.'
  await page.getByLabel('Message', {exact:true}).fill(body)
  await page.getByRole('button', {name:'Send message'}).click()
  await expect(page.getByText(body, {exact:true})).toBeVisible()

  const recipient = await browser.newContext({baseURL})
  try {
    const inbox = await recipient.newPage()
    await signInArtist(inbox, peer)
    await inbox.goto('/profile')
    await expect(inbox.locator('dl div').filter({has:inbox.getByText('Followers', {exact:true})}).locator('dd')).toHaveText('1')
    await inbox.goto('/messages')
    await inbox.getByRole('button', {name: new RegExp(body)}).click()
    await inbox.getByLabel('Message', {exact:true}).fill('Thank you for visiting.')
    await inbox.getByRole('button', {name:'Send message'}).click()
    await expect(page.getByText('Thank you for visiting.', {exact:true})).toBeVisible()
  } finally { await recipient.close() }
  const outsider = await provisionTestAccount()
  const {url,publicKey} = testAccountConfig()
  const read = await fetch(url + '/rest/v1/artist_messages?select=body', {headers:{apikey:publicKey, Authorization:'Bearer ' + outsider.accessToken}})
  expect(read.ok).toBe(true)
  expect(await read.json()).toEqual([])
})

test('earlier browser drafts enter a private account only when explicitly recovered', async ({ page }) => {
  await page.goto('/profile')
  await page.evaluate(() => {
    const show = { id:'earlier-draft', title:'Private old portfolio', artist:'Earlier artist', artworks:[], placements:[],
      status:'draft', views:0, description:'', cover:'', updatedAt:new Date().toISOString() }
    localStorage.setItem('artsocial.draft.v1.' + show.id, JSON.stringify(show))
  })
  await expect(page.getByText('Private old portfolio')).toHaveCount(0)
  const owner = await signInArtist(page)
  await expect(page.getByText('Private old portfolio')).toHaveCount(0)
  await page.goto('/profile')
  await page.getByRole('button', {name:'Recover my earlier drafts'}).click()
  await page.goto('/')
  await expect(page.getByRole('complementary', {name:'Latest private draft'})).toContainText('Private old portfolio')
  await expect(page.getByRole('button', {name:'Resume draft'})).toBeVisible()
  expect(await page.evaluate(owner => [
    localStorage.getItem('artsocial.draft.v1.earlier-draft') === null,
    !!localStorage.getItem('artsocial.account.' + owner + '.draft.earlier-draft'),
  ], owner)).toEqual([true, true])
})
