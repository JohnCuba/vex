import { test, expect } from '@playwright/test'

test('users page renders and links to news', async ({ page }) => {
  await page.goto('/users')

  await expect(page.getByRole('heading', { name: "It's Users" })).toBeVisible()

  await page.getByRole('link', { name: 'News' }).click()
  await expect(page).toHaveURL('/news')
})

test('news page renders title and loaded post data', async ({ page }) => {
  await page.goto('/news')

  await expect(page).toHaveTitle('Vex')
  await expect(page.getByRole('heading', { name: "It's NEWS" })).toBeVisible()
  await expect(page.getByText('First post')).toBeVisible()

  await page.getByRole('link', { name: 'Users' }).click()
  await expect(page).toHaveURL('/users')
})

test('user detail page renders route param', async ({ page }) => {
  await page.goto('/users/42')

  await expect(page.getByRole('heading', { name: 'User 42' })).toBeVisible()
})

test('me page renders', async ({ page }) => {
  await page.goto('/users/me')

  await expect(page.getByRole('heading', { name: "It's you!" })).toBeVisible()
})
