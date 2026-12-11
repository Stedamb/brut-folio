import { expect, test } from '@playwright/test'

import { webUrl } from './helpers'

// The stack was started by the root command (global setup) on an empty database
// directory and the env example, so a rendered homepage proves migrate + seed + both apps worked.
test('the seeded homepage shows the hero and a feed item of every kind', async ({ page }) => {
  const response = await page.goto(webUrl() + '/')
  expect(response?.status()).toBe(200)
  await expect(page.locator('main, body').first()).toBeAttached()

  // One sample of each kind from the seed: a photo series, a video, a website, a post and a reading.
  for (const title of ['Supernova', 'Video incorporato di esempio', 'Sito di esempio', 'Un post di esempio', 'Un saggio da leggere']) {
    await expect(page.getByRole('heading', { name: title, level: 2 })).toBeAttached()
  }
})

test('each section has a page in both languages', async ({ page }) => {
  const sections = [
    ['/foto', 'Supernova'],
    ['/en/photos', 'Supernova'],
    ['/video', 'Video incorporato di esempio'],
    ['/en/videos', 'Video incorporato di esempio'],
    ['/siti', 'Sito di esempio'],
    ['/en/websites', 'Sito di esempio'],
    ['/blog', 'Un post di esempio'],
    ['/en/blog', 'Un post di esempio'],
    ['/letture', 'Un saggio da leggere'],
    ['/en/reading', 'Un saggio da leggere'],
  ]
  for (const [path, title] of sections) {
    const response = await page.goto(webUrl() + path)
    expect(response?.status(), path).toBe(200)
    await expect(page.getByRole('heading', { name: title, level: 2 }), path).toBeAttached()
  }
})

test('AE2: an old project address lands on the photo section', async ({ page }) => {
  await page.goto(webUrl() + '/projects/supernova')
  await expect(page).toHaveURL(/\/foto\/supernova$/)
})

test('the language switch on a photo series goes to its English address', async ({ page }) => {
  await page.goto(webUrl() + '/foto/supernova')
  // The navbar renders the switch twice (inline and in the collapsed menu); only one is visible.
  await page.locator('a[hreflang="en"]:visible').first().click()
  await expect(page).toHaveURL(/\/en\/photos\/supernova$/)
})

test('the admin login page is served', async ({ page }) => {
  await page.goto('/admin/login')
  await expect(page.locator('#field-email')).toBeVisible()
})
