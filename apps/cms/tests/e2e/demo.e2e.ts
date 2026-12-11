import { expect, test } from '@playwright/test'

import { login, openDoc, openProject, publishAsOwner, webUrl } from './helpers'

const NOTICE = 'Modalità demo: le modifiche non vengono salvate'

test.describe('demo account', () => {
  test.beforeEach(async ({ page }) => {
    await login(page, 'demo')
  })

  test('Save shows the demo notice, autosave stays silent and nothing is saved', async ({ page }) => {
    await openProject(page, 'Supernova')
    await page.locator('#field-title').fill('Supernova edited by demo')

    // Projects use drafts with autosave, so the save action is "Publish changes".
    await page.getByRole('button', { name: /^(Publish changes|Pubblica le modifiche)$/ }).click()
    await expect(page.locator('[data-sonner-toast]').filter({ hasText: /Demo mode|Modalità demo/ })).toBeVisible()

    // Past the autosave interval (800 ms default): no error toast, blocked autosaves are hidden.
    await page.waitForTimeout(4000)
    const visibleErrors = page.locator('[data-sonner-toast][data-type="error"]:visible')
    await expect(visibleErrors).toHaveCount(0)

    await page.reload()
    await expect(page.locator('#field-title')).toHaveValue('Supernova')
    await page.goto(webUrl() + '/foto/supernova')
    await expect(page.locator('main h3', { hasText: 'Supernova' })).toBeVisible()
  })

  test('AE3: editing a video shows the notice and the public page is unchanged', async ({ page }) => {
    await openDoc(page, 'video-entries', 'Video incorporato di esempio')
    await page.locator('#field-title').fill('Video edited by demo')
    await page.getByRole('button', { name: /^(Publish changes|Pubblica le modifiche)$/ }).click()
    await expect(page.locator('[data-sonner-toast]').filter({ hasText: /Demo mode|Modalità demo/ })).toBeVisible()

    await page.goto(webUrl() + '/video')
    await expect(page.getByRole('heading', { name: 'Video incorporato di esempio', level: 2 })).toBeAttached()
    await expect(page.getByText('Video edited by demo')).toHaveCount(0)
  })

  test('hides users and form submissions, shows the banner and a disabled schedule control', async ({ page }) => {
    await expect(page.getByRole('status').filter({ hasText: /Demo mode|Modalità demo/ })).toBeVisible()

    await page.goto('/admin')
    await expect(page.getByRole('link', { name: 'Photo series' }).first()).toBeAttached()
    await expect(page.getByRole('link', { name: /^(users|utenti)$/i })).toHaveCount(0)
    await expect(page.getByRole('link', { name: /form submissions/i })).toHaveCount(0)

    await openProject(page, 'Supernova')
    const schedule = page.getByRole('button', { name: /Schedule publish|Pianifica pubblicazione/ })
    await expect(schedule).toBeVisible()
    await expect(schedule).toBeDisabled()
  })
})

test.describe('owner', () => {
  test('publishing a title change shows on the public page after reload', async ({ page }) => {
    await login(page, 'owner')
    await openProject(page, 'Sintel')
    await page.locator('#field-title').fill('Sintel retitled')
    await page.getByRole('button', { name: 'Publish changes' }).click()
    await expect(page.locator('[data-sonner-toast]').filter({ hasText: /updated successfully/i })).toBeVisible()

    await page.goto(webUrl() + '/foto/sintel')
    await expect(page.locator('main h3', { hasText: 'Sintel retitled' })).toBeVisible()
  })
})

test('AE4: a website the owner publishes with the latest date tops the homepage feed', async ({ page, request }) => {
  await publishAsOwner(request, 'websites', {
    title: 'Newest site',
    slug: 'newest-site',
    sortDate: '2099-01-01T00:00:00.000Z',
    kind: 'personal',
    url: 'https://example.com/newest',
  })
  await page.goto(webUrl() + '/')
  await expect(page.locator('main article h2').first()).toHaveText('Newest site')
})
