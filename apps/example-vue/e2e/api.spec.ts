import { test, expect } from '@playwright/test'

test('GET / responds with the API route text', async ({ request }) => {
  const response = await request.get('/')

  expect(response.ok()).toBeTruthy()
  expect(await response.text()).toBe('Hi from Get')
})

test('GET /post responds with post JSON', async ({ request }) => {
  const response = await request.get('/post')

  expect(response.ok()).toBeTruthy()
  expect(await response.json()).toEqual({ id: 1, title: 'First post' })
})
