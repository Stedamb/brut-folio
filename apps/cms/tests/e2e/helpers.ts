import { expect, type APIRequestContext, type Page } from '@playwright/test'

export const cmsUrl = () => process.env.CMS_URL!
export const webUrl = () => process.env.WEB_URL!

export async function login(page: Page, who: 'owner' | 'demo') {
  const email = process.env[`${who.toUpperCase()}_EMAIL`]!
  const password = process.env[`${who.toUpperCase()}_PASSWORD`]!
  await page.goto('/admin/login')
  await page.locator('#field-email').fill(email)
  await page.locator('#field-password').fill(password)
  await page.getByRole('button', { name: 'Login' }).click()
  await expect(page).toHaveURL(/\/admin\/?$/)
}

/** Opens the admin edit view of the document with this title in a collection (by slug). Returns its id. */
export async function openDoc(page: Page, collection: string, title: string) {
  await page.goto(`/admin/collections/${collection}`)
  await page.getByRole('link', { name: title, exact: true }).first().click()
  await expect(page.locator('#field-title')).toHaveValue(title)
  return page.url().split('/').pop()!
}

/** Opens the edit view of the seeded photo series (collection slug `projects`) with this title. */
export const openProject = (page: Page, title: string) => openDoc(page, 'projects', title)

/**
 * Publishes a document through the REST API as the owner, for tests that need a specific date.
 * The admin date picker is awkward to drive, and what is under test is what the public site does
 * with a published item, not the picker.
 */
export async function publishAsOwner(request: APIRequestContext, collection: string, data: Record<string, unknown>) {
  const login = await request.post(`${cmsUrl()}/api/users/login`, {
    data: { email: process.env.OWNER_EMAIL, password: process.env.OWNER_PASSWORD },
  })
  expect(login.ok()).toBe(true)
  const { token } = await login.json()
  const created = await request.post(`${cmsUrl()}/api/${collection}`, {
    headers: { Authorization: `JWT ${token}` },
    data: { ...data, _status: 'published' },
  })
  expect(created.ok(), await created.text()).toBe(true)
}
