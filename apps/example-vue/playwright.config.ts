import { defineConfig, devices } from '@playwright/test'

// news.vue fetches `http://localhost:3000/post` with a hardcoded port, so the
// server must run on 3000 for that page's data to load during e2e runs.
const PORT = Number(process.env.PORT) || 3000
const isProd = process.env.E2E_PROD === '1'

export default defineConfig({
  testDir: './e2e',
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 2 : 0,
  reporter: 'html',
  use: {
    baseURL: `http://localhost:${PORT}`,
    trace: 'on-first-retry',
  },
  webServer: {
    command: isProd ? 'bun run build && bun run start' : 'bun run dev',
    url: `http://localhost:${PORT}`,
    reuseExistingServer: !process.env.CI,
    env: { PORT: String(PORT) },
    timeout: 120_000,
  },
  projects: [
    { name: 'chromium', use: { ...devices['Desktop Chrome'] } },
  ],
})
