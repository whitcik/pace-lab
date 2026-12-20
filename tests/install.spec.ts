import { expect, test } from '@playwright/test'
import { button } from './helpers'

test('opens Treadmill first and shows the beta notice only in Planner', async ({
  page,
  isMobile,
}) => {
  await page.goto('./')
  const nav = page.getByRole('navigation').getByRole('button')
  await expect(nav).toHaveText(['Treadmill', 'Planner', 'My plans'])
  const treadmill = button(page, 'Treadmill')
  await expect(treadmill).toHaveAttribute('aria-current', 'page')
  await expect(page.getByRole('slider', { name: 'Pace' })).toBeVisible()
  const notice = page.getByText('Beta Planner features may change.')
  await expect(notice).toHaveCount(0)
  const planner = button(page, 'Planner')
  await page.evaluate(() => document.fonts.ready)
  const headerPositions = () =>
    page.locator('header img, nav button').evaluateAll((items) =>
      items.map((item) => {
        const { x, y } = item.getBoundingClientRect()
        return { x, y }
      }),
    )
  const initialPositions = await headerPositions()
  await treadmill.press('Tab')
  await expect(planner).toBeFocused()
  if (isMobile) await planner.tap()
  else await planner.press('Enter')
  await expect(notice).toBeInViewport()
  expect(await headerPositions()).toEqual(initialPositions)
})

test('PaceLab installs from the deployment directory with home screen icons', async ({ page }) => {
  await page.goto('./')
  const client = await page.context().newCDPSession(page)
  const { url, data, errors } = await client.send('Page.getAppManifest')
  expect(errors).toEqual([])
  expect(url).toBe(new URL('manifest.webmanifest', page.url()).href)
  const manifest = JSON.parse(data!)
  expect(manifest.short_name).toBe('PaceLab')
  expect(manifest.display).toBe('standalone')
  expect(new URL(manifest.start_url, url).href).toBe(page.url())
  expect(new URL(manifest.scope, url).href).toBe(page.url())

  const favicon = await page
    .locator('link[rel="icon"]')
    .evaluate((link) => (link as HTMLLinkElement).href)
  const brand = page.locator('header img')
  await expect(brand).toHaveJSProperty('src', favicon)
  await brand.evaluate(async (image: HTMLImageElement) => {
    await image.decode()
    if (image.naturalWidth !== image.naturalHeight) throw new Error('Expected a square app icon')
  })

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
