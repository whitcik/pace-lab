import { expect, test } from '@playwright/test'

test('Cloudflare serves the app shell through the Worker and assets directly', async ({
  page,
  request,
}) => {
  test.skip(process.env.PACE_LAB_CLOUDFLARE !== '1', 'Requires the local Cloudflare Worker')

  const shell = await page.goto('./')
  expect(shell?.status()).toBe(200)
  expect(shell?.headers()['cache-control']).toBe('no-store')
  await expect(page.getByRole('slider', { name: 'Pace' })).toBeVisible()

  const asset = await request.get('manifest.webmanifest')
  expect(asset.status()).toBe(200)
  expect(asset.headers()['cache-control']).not.toBe('no-store')
  expect(await asset.json()).toMatchObject({ short_name: 'PaceLab' })

  const missing = await request.get('missing-pace-lab-asset.js')
  expect(missing.status()).toBe(404)
})
