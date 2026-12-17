import { defineConfig } from '@playwright/test'

const baseURL = 'http://127.0.0.1:4173/pace-lab/'
export default defineConfig({
  testDir: 'tests',
  use: { baseURL, trace: 'retain-on-failure' },
  webServer: {
    command: 'npm run preview -- --host 127.0.0.1 --port 4173 --strictPort --base /pace-lab/',
    url: baseURL,
  },
  projects: [
    { name: 'desktop', use: { viewport: { width: 1366, height: 900 } } },
    {
      name: 'mobile',
      use: { viewport: { width: 375, height: 812 }, isMobile: true, hasTouch: true },
    },
  ],
})
