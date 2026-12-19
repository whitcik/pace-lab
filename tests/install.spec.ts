import { expect, test } from '@playwright/test'
import { openPlanner } from './helpers'

test('PaceLab installs from the deployment directory with home screen icons', async ({ page }) => {
  await openPlanner({ page })
  const client = await page.context().newCDPSession(page)
  const { url, data, errors } = await client.send('Page.getAppManifest')
  expect(errors).toEqual([])
  expect(url).toBe(new URL('manifest.webmanifest', page.url()).href)
  const manifest = JSON.parse(data!)
  expect(manifest.short_name).toBe('PaceLab')
  expect(manifest.display).toBe('standalone')
  expect(new URL(manifest.start_url, url).href).toBe(page.url())
  expect(new URL(manifest.scope, url).href).toBe(page.url())

  const icons = await page.evaluate(
    async ({ icons, url }) => {
      const apple = document.querySelector<HTMLLinkElement>('link[rel="apple-touch-icon"]')!
      return Promise.all(
        [...icons, { src: apple.href, purpose: 'apple' }].map(async ({ src, purpose = 'any' }) => {
          const image = new Image()
          image.src = new URL(src, url).href
          await image.decode()
          return [purpose, image.naturalWidth, image.naturalHeight]
        }),
      )
    },
    { icons: manifest.icons as { src: string; purpose?: string }[], url },
  )
  expect(icons).toEqual(
    expect.arrayContaining([
      ['any', 192, 192],
      ['any', 512, 512],
      ['maskable', 512, 512],
      ['apple', 180, 180],
    ]),
  )
  const { installabilityErrors } = await client.send('Page.getInstallabilityErrors')
  expect(installabilityErrors).toEqual([])
})
