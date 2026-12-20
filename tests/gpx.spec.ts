import { test, expect } from '@playwright/test'
import { gpxEnabled } from '../src/features'
import { button, openPlanner, preset } from './helpers'

const hills =
  '<gpx><trk><name>Hills</name><trkseg><trkpt lat="0" lon="0"><ele>10</ele></trkpt><trkpt lat="0" lon=".01"><ele>50</ele></trkpt><trkpt lat=".01" lon=".01"><ele>30</ele></trkpt></trkseg></trk></gpx>'
const route = (contents: string) => ({
  name: 'training.gpx',
  mimeType: 'application/gpx+xml',
  buffer: Buffer.from(contents),
})

test.skip(!gpxEnabled, 'GPX is temporarily disabled')
test.beforeEach(openPlanner)

test('links the GPX profile and map offline and can return to distance planning', async ({
  page,
}) => {
  const external: string[] = []
  const origin = new URL(page.url()).origin
  await page.route('**/*', (req) => {
    if (new URL(req.request().url()).origin === origin) return req.continue()
    external.push(req.request().url())
    return req.abort()
  })
  await button(page, 'Import GPX').click()
  await page.getByLabel('GPX file', { exact: true }).setInputFiles(route(hills))
  await button(page, 'Import route').click()
  await expect(page.getByRole('radio', { name: /Even effort/ })).toBeChecked()
  await button(page, 'Grade').click()
  const chart = page.getByRole('slider', { name: 'Grade by distance' })
  await chart.press('ArrowRight')
  await expect(chart).toHaveValue('1')
  await button(page, 'Compare').click()
  await expect(page.getByRole('region', { name: 'Compare strategies' })).toContainText(
    'Even effort',
  )
  await button(page, 'Back to chart').click()
  await expect(chart).toBeVisible()
  await button(page, 'Expand map').click()
  const dialog = page.getByRole('dialog')
  await expect(dialog).toBeVisible()
  await dialog.getByLabel('Zoom in').click()
  await dialog.getByLabel('Fit course').click()
  await page.keyboard.press('Escape')
  await expect(dialog).toHaveCount(0)
  await page.getByRole('radio', { name: /Positive split/ }).check()
  const variation = page.getByRole('slider', { name: 'Pace variation' })
  await variation.press('End')
  await expect(variation).toHaveValue('20')
  await button(page, 'No GPX').click()
  await button(page, 'Cancel').click()
  await expect(button(page, 'Expand map')).toBeVisible()
  await button(page, 'No GPX').click()
  await button(page, 'Replace draft').click()
  await expect(button(page, 'Expand map')).toHaveCount(0)
  await expect(preset(page, '10 km')).toBeVisible()
  expect(external).toEqual([])
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true)
})

test('rejects invalid files, imports tracks, reopens saved tracks and manages saved copies', async ({
  page,
}) => {
  await button(page, 'Import GPX').click()
  const file = page.getByLabel('GPX file', { exact: true })
  await file.setInputFiles(route('<gpx/>'))
  await button(page, 'Import route').click()
  await expect(page.getByRole('alert')).toContainText('No usable track')
  await file.setInputFiles(route(hills))
  await button(page, 'Import route').click()
  await expect(page.getByText('40 m gain')).toBeVisible()
  await button(page, 'Save plan').click()
  const dialog = page.getByRole('dialog')
  await dialog.getByRole('button', { name: 'Save plan' }).click()
  await expect(page.getByRole('status')).toContainText('saved')
  await page.reload()
  await button(page, 'My plans').click()
  await dialog.getByText('Hills', { exact: true }).click()
  await expect(page.getByRole('heading', { name: 'Hills' })).toBeVisible()
  await button(page, 'Save plan').click()
  await page.getByLabel('Plan name').fill('Second run')
  await button(page, 'Save as new').click()
  await button(page, 'My plans').click()
  await button(page, 'Delete Hills').click()
  await button(page, 'Delete plan').click()
  await expect(page.getByText('Hills')).toHaveCount(0)
  await expect(dialog.getByText('Second run', { exact: true })).toBeVisible()
  await button(page, 'New plan without GPX').click()
  await button(page, 'My plans').click()
  await dialog.getByText('Second run', { exact: true }).click()
  await expect(page.getByRole('heading', { name: 'Second run' })).toBeVisible()
})

test('imports a flat route and switches distance units', async ({ page }) => {
  await button(page, 'Import GPX').click()
  await page
    .getByLabel('GPX file', { exact: true })
    .setInputFiles(
      route('<gpx><rte><rtept lat="0" lon="0"/><rtept lat="0" lon="0.05"/></rte></gpx>'),
    )
  await button(page, 'Import route').click()
  await expect(page.getByRole('radio', { name: /Even effort/ })).toBeDisabled()
  await expect(button(page, 'Pace')).toHaveAttribute('aria-pressed', 'true')
  await button(page, 'Settings').click()
  await button(page, 'Miles').click()
  await expect(button(page, '1 mi')).toHaveAttribute('aria-pressed', 'true')
})
