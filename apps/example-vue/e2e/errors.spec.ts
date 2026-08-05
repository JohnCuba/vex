import { test, expect } from '@playwright/test'

test('scoped 404 page renders for unmatched routes under /users', async ({ page }) => {
  const response = await page.goto('/users/1/2/3')

  expect(response?.status()).toBe(404)
  await expect(page.getByRole('heading', { name: '404 — no such user page' })).toBeVisible()

  await page.getByRole('link', { name: 'Users' }).click()
  await expect(page).toHaveURL('/users')
})

test('root 404 page renders for unmatched routes outside /users', async ({ page }) => {
  const response = await page.goto('/totally/unknown/path')

  expect(response?.status()).toBe(404)
  await expect(page.getByRole('heading', { name: '404 — page not found' })).toBeVisible()

  await page.getByRole('link', { name: 'Home' }).click()
  await expect(page).toHaveURL('/')
})

test('unmatched API-style request returns 404 with custom page content', async ({ request }) => {
  const response = await request.get('/users/1/2/3')

  expect(response.status()).toBe(404)
  expect(await response.text()).toContain('no such user page')
})
