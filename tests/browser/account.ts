import { expect, type Page } from '@playwright/test'
import { provisionTestAccount } from '../accounts.ts'

const accounts = new WeakMap<Page, string>()
export async function signInArtist(page: Page, fixture?: Awaited<ReturnType<typeof provisionTestAccount>>) {
  const existing = accounts.get(page)
  if (existing && !fixture) return existing
  const account = fixture || await provisionTestAccount()
  await page.goto('/auth')
  await page.getByLabel('Username', { exact: true }).fill(account.username)
  await page.getByLabel('Password', { exact: true }).fill(account.password)
  await page.getByRole('button', { name: 'Sign in', exact: true }).click()
  await expect(page).toHaveURL(/\/$/)
  accounts.set(page, account.id)
  return account.id
}
