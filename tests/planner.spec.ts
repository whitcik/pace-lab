import { gpxEnabled } from '../src/features'
import { test, expect, type Page } from '@playwright/test'
import AxeBuilder from '@axe-core/playwright'
import { readFile } from 'node:fs/promises'

const button = (page: Page, name: string) => page.getByRole('button', { name, exact: true })
const preset = (page: Page, name: string) =>
  page.getByRole('group', { name: 'Race distance' }).getByRole('button', { name, exact: true })
const hills =
  '<gpx><trk><name>Hills</name><trkseg><trkpt lat="0" lon="0"><ele>10</ele></trkpt><trkpt lat="0" lon=".01"><ele>50</ele></trkpt><trkpt lat=".01" lon=".01"><ele>30</ele></trkpt></trkseg></trk></gpx>'
const route = (contents: string) => ({
  name: 'training.gpx',
  mimeType: 'application/gpx+xml',
  buffer: Buffer.from(contents),
})

// Rendering the split table can finish before the browser commits the draft.
async function storedDraft(page: Page) {
  return page.evaluate(
    () =>
      new Promise((resolve, reject) => {
        const open = indexedDB.open('pacelab-workspace-v1')
        open.onsuccess = () => {
          const db = open.result
          const request = db.transaction('workspace').objectStore('workspace').get('current')
          request.onsuccess = () => resolve(request.result?.plan)
          request.onerror = () => reject(request.error)
          db.close()
        }
        open.onerror = () => reject(open.error)
      }),
  )
}

test.beforeEach(async ({ page }) => {
  await page.goto('./')
  await expect(page.getByRole('heading', { name: '10K plan' })).toBeVisible()
})

test('serves bundled dependency licenses under the deployment subdirectory', async ({
  request,
}) => {
  const [notices, apache] = await Promise.all([
    request.get('./THIRD_PARTY_NOTICES.txt'),
    request.get('./APACHE-2.0.txt'),
  ])

  await expect(notices).toBeOK()
  const noticesText = await notices.text()
  expect(noticesText).toMatch(/^## @fontsource-variable\/inter - .+ \(OFL-1\.1\)$/m)
  expect(noticesText).toMatch(/^## idb-keyval - .+ \(Apache-2\.0\)$/m)
  expect(noticesText).toMatch(/^## leaflet - .+ \(BSD-2-Clause\)$/m)
  expect(noticesText).toContain('Jake Archibald')
  expect(noticesText).toContain('SIL OPEN FONT LICENSE')

  await expect(apache).toBeOK()
  const apacheText = await apache.text()
  expect(apacheText).toContain('4. Redistribution.')
  expect(apacheText).toContain('END OF TERMS AND CONDITIONS')
})

test('supports 2 km splits across the 10K, half marathon and marathon', async ({ page }) => {
  const options = page.getByRole('group', { name: 'Split length' }).getByRole('button')
  await expect(options).toHaveText(['1 km', '2 km', '5 km'])
  await options.first().focus()
  await page.keyboard.press('Tab')
  await expect(button(page, '2 km')).toBeFocused()
  await page.keyboard.press('Space')
  await expect(page.getByRole('row')).toHaveCount(6)
  await expect(page.getByRole('row').last()).toContainText('00:50:00')

  for (const [race, finish] of [
    ['Half marathon', '20–21.0975 km'],
    ['Marathon', '42–42.195 km'],
  ]) {
    await preset(page, race).click()
    await expect(options).toHaveText(['1 km', '2 km', '5 km', '10 km'])
    await expect(button(page, '2 km')).toHaveAttribute('aria-pressed', 'true')
    await expect(page.getByRole('row').last()).toContainText(finish)
  }
})

test('starts offline by distance, with keyboard chart and distance controls', async ({ page }) => {
  const assets = await page.evaluate(() =>
    performance.getEntriesByType('resource').map((e) => e.name),
  )
  const origin = new URL(page.url()).origin
  expect(assets.every((url) => url.startsWith(origin) || url.startsWith('data:'))).toBe(true)
  if (gpxEnabled) await expect(button(page, 'No GPX')).toHaveAttribute('aria-pressed', 'true')
  else {
    await expect(page.getByText(/GPX/i)).toHaveCount(0)
    await button(page, 'My plans').focus()
    await page.keyboard.press('Tab')
    await expect(button(page, 'Settings')).toBeFocused()
    await page.keyboard.press('Enter')
    await expect(page.getByRole('dialog')).toBeVisible()
    await expect(page.getByText(/street map|elevation/i)).toHaveCount(0)
    await page.keyboard.press('Escape')
  }
  await expect(button(page, 'Expand map')).toHaveCount(0)
  await expect(page.getByText('Even effort')).toHaveCount(0)
  await expect(page.getByRole('columnheader', { name: 'Elevation' })).toHaveCount(0)
  await expect(preset(page, '10 km')).toHaveAttribute('aria-pressed', 'true')
  await preset(page, '5 km').press('Enter')
  await expect(page.getByRole('row')).toHaveCount(6)
  await expect(page.getByLabel('Target time')).toHaveValue('00:25:00')
  await preset(page, 'Half marathon').press('Space')
  await expect(page.getByRole('row').last()).toContainText('21.0975 km')
  const marathon = preset(page, 'Marathon')
  await marathon.click()
  await marathon.hover()
  await expect(marathon).toHaveCSS('color', 'rgb(255, 255, 255)')
  await expect(page.getByRole('row').last()).toContainText('42.195 km')
  await preset(page, 'Custom').focus()
  await page.keyboard.press('Tab')
  await expect(page.getByLabel('Target time')).toBeFocused()
  await page.keyboard.press('Tab')
  await expect(page.getByLabel('Avg. pace')).toBeFocused()
  await page.keyboard.press('Tab')
  await expect(button(page, 'Compare')).toBeFocused()
  await page.keyboard.press('Tab')
  await expect(page.getByRole('radio', { checked: true })).toBeFocused()
  await page.keyboard.press('Tab')
  const chart = page.getByRole('slider')
  await expect(chart).toBeFocused()
  await chart.press('ArrowRight')
  await expect(chart).toHaveValue('1')
  await button(page, 'Compare').click()
  await expect(page.getByRole('dialog')).toHaveCount(0)
  await expect(page.getByRole('region', { name: 'Compare strategies' })).not.toContainText(
    'Even effort',
  )
  await expect(page.getByRole('combobox', { name: 'Strategy A' })).toBeFocused()
  await page.keyboard.press('Escape')
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true)
})

test('keeps even pace as a fixed reference outside both strategy selectors', async ({ page }) => {
  await button(page, 'Compare').press('Enter')
  const panel = page.getByRole('region', { name: 'Compare strategies' })
  await expect(panel.locator('option[value="even"]')).toHaveCount(0)
  await expect(panel.getByText('Even pace 5:00/km')).toBeVisible()
  await expect(panel.locator('.graph svg path')).toHaveCount(2)
  const baseline = panel.locator('.graph svg line')
  // A horizontal SVG line has a zero-height bounding box even with a visible stroke.
  await expect(panel.locator('.graph svg')).toBeVisible()
  await expect(baseline).toHaveAttribute('stroke-dasharray', '6 4')
  await expect(baseline).toHaveAttribute('y1', '50')
  await expect(baseline).toHaveAttribute('y2', '50')
  expect(await baseline.evaluate((line) => line.getBoundingClientRect().width)).toBeGreaterThan(0)
  const slider = panel.getByRole('slider')
  await expect(slider).toHaveAttribute(
    'aria-valuetext',
    /^5 km.*B ahead by 01:00.*Even pace 5:00 per km.*Negative split 25:30.*Positive split 24:30/,
  )
  await slider.press('Home')
  await slider.press('ArrowRight')
  await expect(slider).toHaveAttribute(
    'aria-valuetext',
    /^1 km.*B ahead by 00:22.*Negative split 05:11/,
  )
  await slider.press('End')
  await expect(panel.getByText('Level')).toBeVisible()
  await panel.getByLabel('Strategy B').selectOption('negative')
  await expect(panel).toContainText('Same split paces')
  await page.keyboard.press('Escape')
  await expect(button(page, 'Compare')).toBeFocused()
  await expect(page.getByRole('radio', { name: /Even pace/ })).toBeChecked()
})

test('compares the opening marathon kilometer with and without a locked pace', async ({ page }) => {
  await preset(page, 'Marathon').click()
  const target = page.getByLabel('Target time')
  await target.fill('02:48:46')
  await target.press('Enter')
  await page.getByRole('button', { name: /^Edit split 1,/ }).click()
  await button(page, 'Apply pace').click()
  await button(page, 'Compare').click()
  const panel = page.getByRole('region', { name: 'Compare strategies' })
  for (const letter of ['A', 'B'])
    await panel.getByLabel('Pace variation ' + letter).selectOption('1')
  const slider = panel.getByRole('slider')
  await slider.press('Home')
  await slider.press('ArrowRight')
  await expect(slider).toHaveAttribute('aria-valuetext', /^1 km.*Pace locked.*Level.*04:00.*04:00/)
  const unlock = panel.getByLabel('Compare without locked paces')
  await slider.press('Shift+Tab')
  await expect(unlock).toBeFocused()
  await unlock.press('Space')
  await expect(slider).toHaveAttribute(
    'aria-valuetext',
    /^1 km.*B ahead by 00:04.*04:02, 4:02.*03:58, 3:58/,
  )
  await expect(panel.locator('.compare-row.option-A')).toContainText('02:44:44')
  await expect(panel.locator('.compare-row.option-B')).toContainText('02:44:48')
  await unlock.press('Escape')
  await expect(button(page, 'Reset pace for split 1')).toBeVisible()
  await button(page, 'Compare').click()
  await expect(unlock).not.toBeChecked()
  await unlock.check()
  await button(page, 'Use A').click()
  await expect(button(page, 'Reset pace for split 1')).toHaveCount(0)
  await expect(page.getByRole('row').last()).toContainText('02:48:46')
})

test('compares two independent negative splits and applies only the chosen variation', async ({
  page,
}) => {
  await button(page, 'Compare').click()
  const panel = page.getByRole('region', { name: 'Compare strategies' })
  await panel.getByLabel('Strategy B').selectOption('negative')
  await panel.getByLabel('Pace variation B').selectOption('8')
  await expect(panel.getByLabel('Pace variation A')).toHaveValue('4')
  await expect(panel.getByRole('slider')).toHaveAttribute(
    'aria-valuetext',
    /^5 km.*A ahead by 00:30.*A Negative split 25:30.*B Negative split 26:00/,
  )
  await expect(page.getByRole('radio', { name: /Even pace/ })).toBeChecked()
  await panel.getByRole('slider').press('Home')
  await panel.getByRole('slider').press('ArrowRight')
  await expect(panel).toContainText('A faster by 0:11/km')
  await button(page, 'Halfway').click()
  await expect(panel).toContainText('At 5 km')
  await button(page, 'Use B').click()
  await expect(page.getByRole('slider', { name: 'Pace variation' })).toHaveValue('8')
  await expect(page.getByRole('row').nth(1)).toContainText('5:22')
  await button(page, 'Compare').click()
  await panel.getByLabel('Pace variation A').selectOption('3.5')
  await button(page, 'Use A').click()
  await expect(page.getByRole('slider', { name: 'Pace variation' })).toHaveValue('3.5')
})

test('links the GPX profile and map offline and can return to distance planning', async ({
  page,
}) => {
  test.skip(!gpxEnabled, 'GPX is temporarily disabled')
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

test('adjusts and resets individual paces inline without moving the controls', async ({
  page,
  isMobile,
}) => {
  const edit = page.getByRole('button', { name: /^Edit split 1,/ })
  const add = button(page, 'Add one second to split 1 pace')
  const subtract = button(page, 'Subtract one second from split 1 pace')
  const reset = button(page, 'Reset pace for split 1')
  await add.scrollIntoViewIfNeeded()
  const position = await add.boundingBox()
  if (isMobile) await add.tap()
  else await add.click()
  await expect(edit).toHaveText('5:01')
  expect(await add.boundingBox()).toEqual(position)
  await add.press('Enter')
  await expect(edit).toHaveText('5:02')
  await subtract.click()
  await expect(edit).toHaveText('5:01')
  await subtract.press('Tab')
  await expect(edit).toBeFocused()
  await edit.press('Enter')
  await expect(page.getByRole('dialog')).toHaveCount(0)
  const input = page.getByLabel('Pace (min/km)')
  await expect(input).toBeFocused()
  await input.fill('420')
  await input.press('Escape')
  await expect(edit).toBeFocused()
  await expect(edit).toHaveText('5:01')
  await button(page, 'Subtract one second from split 2 pace').click()
  await reset.click()
  await expect(edit).toBeFocused()
  await expect(edit).toHaveText('5:00')
  await expect(reset).toHaveCount(0)
  await expect(page.getByRole('button', { name: /^Edit split 2,/ })).toHaveText('4:59')
  await expect(page.getByRole('row').last()).toContainText('00:50:00')
  await button(page, 'Reset all paces').click()
  await expect(page.getByRole('button', { name: /^Edit split 2,/ })).toHaveText('5:00')
  expect(await page.locator('.table-scroll').evaluate((e) => e.scrollWidth - e.clientWidth)).toBe(0)
})

test('changes target, compares strategies, and balances edited splits', async ({ page }) => {
  await preset(page, 'Marathon').click()
  await page.getByLabel('Target time').fill('03:45:00')
  await button(page, 'Compare').click()
  await button(page, 'Use A').click()
  await expect(page.getByRole('radio', { name: /Negative split/ })).toBeChecked()
  await page.getByRole('button', { name: /^Edit split 1,/ }).click()
  const pace = page.getByLabel('Pace (min/km)')
  await pace.fill('240:00')
  await button(page, 'Apply pace').click()
  await expect(page.getByRole('alert')).toContainText('too little time')
  await pace.fill('5:15')
  await button(page, 'Apply pace').click()
  await expect(page.getByRole('row').nth(1)).toContainText('5:15')
  await expect(page.getByRole('row').last()).toContainText('03:45:00')
  await button(page, 'Compare').click()
  const checkpoint = page.getByRole('slider', { name: 'Comparison checkpoint' })
  await checkpoint.press('Home')
  await checkpoint.press('ArrowRight')
  await expect(checkpoint).toHaveAttribute(
    'aria-valuetext',
    /Level.*Even pace 5:20 per km.*A Negative split 05:15.*B Negative split 05:15/,
  )
  await button(page, 'Back to chart').click()
  await preset(page, '5 km').click()
  await button(page, 'Cancel').click()
  await expect(page.getByRole('row').nth(1)).toContainText('5:15')
  await page.getByRole('group', { name: 'Split length' }).getByText('5 km').click()
  await button(page, 'Reset and continue').click()
  await expect(page.getByRole('row')).toHaveCount(10)
  const download = page.waitForEvent('download')
  await button(page, 'Export CSV').click()
  const csv = await download
  expect(csv.suggestedFilename()).toBe('pacelab-splits.csv')
  const rows = (await readFile(await csv.path(), 'utf8')).split('\r\n')
  expect(rows).toHaveLength(10)
  expect(rows[0]).not.toContain('elevation')
  expect(rows.at(-1)).toMatch(/^9,42\.195,.*,03:45:00$/)
})

test('rejects invalid files, imports tracks, restores drafts and manages saved copies', async ({
  page,
}) => {
  test.skip(!gpxEnabled, 'GPX is temporarily disabled')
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
  test.skip(!gpxEnabled, 'GPX is temporarily disabled')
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

test('prints just the band with the final target', async ({ page }, testInfo) => {
  await preset(page, 'Marathon').click()
  await page.getByLabel('Target time').fill('03:30:00')
  await page.getByRole('radio', { name: /Negative split/ }).check()
  await button(page, 'Pace band').click()
  await page.emulateMedia({ media: 'print' })
  await expect(page.locator('.app-shell')).toBeHidden()
  await expect(page.getByRole('row').last()).toContainText('03:30:00')
  if (testInfo.project.name === 'desktop') {
    const pdf = await page.pdf({ format: 'A4', path: testInfo.outputPath('band.pdf') })
    expect(pdf.length).toBeGreaterThan(5000)
  }
})

test('has no automated WCAG A/AA violations on the planner', async ({ page }) => {
  await checkAccessibility(page)
  await button(page, 'Compare').click()
  await checkAccessibility(page)
})

async function checkAccessibility(page: Page) {
  const report = await new AxeBuilder({ page })
    .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa'])
    .analyze()
  expect(
    report.violations.map((v) => [
      v.id,
      v.nodes.slice(0, 3).map((n) => [n.target, n.failureSummary]),
    ]),
  ).toEqual([])
}
test('keeps planning usable when the browser blocks storage', async ({ page }) => {
  await page.addInitScript(() =>
    Object.defineProperty(window, 'indexedDB', {
      get() {
        throw new Error('blocked')
      },
    }),
  )
  await page.reload()
  await expect(page.getByRole('alert')).toContainText('Local storage is unavailable')
  await page.getByLabel('Target time').fill('040000')
  await page.getByLabel('Target time').blur()
  await expect(page.getByRole('row').last()).toContainText('04:00:00')
})
test('allows sub-kilometer splits on short courses', async ({ page }) => {
  await preset(page, 'Custom').click()
  const distance = page.getByLabel('Distance (km)', { exact: true })
  await distance.fill('0.45')
  await distance.press('Enter')
  await expect(button(page, '0.05 km')).toHaveAttribute('aria-pressed', 'true')
  await expect(page.getByRole('button', { name: /^Edit split 1,/ })).toBeVisible()
})

test('tunes both directions and keeps saved percentages separate from the draft', async ({
  page,
}) => {
  await page.getByRole('radio', { name: /Negative split/ }).check()
  const slider = page.getByRole('slider', { name: 'Pace variation' })
  await expect(slider).toHaveValue('4')
  const rows = page.getByRole('row')
  await expect(rows.nth(1)).toContainText('5:11')
  await slider.press('ArrowRight')
  await expect(slider).toHaveValue('4.5')
  await slider.press('End')
  await expect(rows.nth(1)).toContainText('5:54')
  await expect(rows.last()).toContainText('4:06')
  await expect(rows.last()).toContainText('00:50:00')
  await expect(page.getByText('00:27:30', { exact: true }).first()).toBeVisible()
  await button(page, 'Compare').click()
  const dialog = page.getByRole('dialog')
  const comparison = page.getByRole('region', { name: 'Compare strategies' })
  await expect(comparison.getByLabel('Pace variation A')).toHaveValue('20')
  await expect(comparison.locator('.compare-row.option-A')).toContainText('27:3022:30')
  await comparison.getByLabel('Strategy B').selectOption('positive')
  await comparison.getByLabel('Pace variation B').selectOption('20')
  await button(page, 'Use B').click()
  await expect(slider).toHaveValue('20')
  await expect(rows.nth(1)).toContainText('4:06')
  await button(page, 'Save plan').click()
  await dialog.getByRole('button', { name: 'Save plan' }).click()
  await expect(page.getByRole('status')).toContainText('saved')
  await slider.press('Home')
  await expect(rows.nth(1)).toContainText('5:00')
  await expect.poll(() => storedDraft(page)).toMatchObject({ splitPercent: 0 })
  await page.reload()
  await expect(slider).toHaveValue('0')
  await button(page, 'My plans').click()
  await dialog.getByText('10K plan', { exact: true }).click()
  await button(page, 'Replace draft').click()
  await expect(slider).toHaveValue('20')
  await expect(rows.nth(1)).toContainText('4:06')
})

test('validates custom distances, persists partial splits and converts miles', async ({ page }) => {
  await preset(page, 'Custom').click()
  const distance = page.getByLabel('Distance (km)', { exact: true })
  for (const invalid of ['0', 'wrong', '500.1']) {
    await distance.fill(invalid)
    await distance.press('Enter')
    await expect(page.getByRole('alert')).toContainText('500 km')
  }
  await distance.fill('12,5')
  await distance.press('Enter')
  await expect(preset(page, 'Custom')).toHaveAttribute('aria-pressed', 'true')
  await expect(page.getByRole('row').last()).toContainText('12–12.5 km')
  await expect(page.getByRole('row').last()).toContainText('01:02:30')
  await expect.poll(() => storedDraft(page)).toMatchObject({ course: { distance: 12.5 } })
  await page.reload()
  await expect(page.getByRole('row').last()).toContainText('12–12.5 km')
  await button(page, 'Settings').click()
  await button(page, 'Miles').click()
  await preset(page, 'Custom').click()
  await page.getByLabel('Distance (mi)', { exact: true }).fill('3.25')
  await button(page, 'Apply distance').click()
  await expect(page.getByRole('row').last()).toContainText('3–3.25 mi')
  await button(page, 'Settings').click()
  await button(page, 'Kilometers').click()
  await expect(page.getByRole('row').last()).toContainText('5–5.2304 km')
})

test('reads older saved plans and drafts that predate adjustable progression', async ({ page }) => {
  await page.evaluate(async () => {
    const plan = {
      name: 'Old race',
      target: 12600,
      unit: 'km',
      interval: 1,
      overrides: { 1: 305 },
      strategy: 'terrain',
      course: { source: 'legacy', distance: 42.195, hasElevation: true, points: [] },
    }
    function write(dbName: string, storeName: string, key: string, data: unknown) {
      return new Promise<void>((resolve, reject) => {
        const open = indexedDB.open(dbName)
        open.onsuccess = () => {
          const db = open.result
          const tx = db.transaction(storeName, 'readwrite')
          tx.objectStore(storeName).put(data, key)
          tx.oncomplete = () => {
            db.close()
            resolve()
          }
          tx.onerror = () => reject(tx.error)
        }
        open.onerror = () => reject(open.error)
      })
    }
    await write('pacelab-plans-v1', 'plans', 'older', { ...plan, id: 'older', savedAt: 1 })
    await write('pacelab-workspace-v1', 'workspace', 'current', {
      plan: {
        ...plan,
        name: 'Previous GPX',
        strategy: 'negative',
        course: {
          source: 'gpx',
          distance: 10,
          hasElevation: false,
          gain: 0,
          loss: 0,
          points: [
            { km: 0, lat: 0, lng: 0, elevation: 0 },
            { km: 10, lat: 0, lng: 0.09, elevation: 0 },
          ],
        },
      },
      dirty: true,
      online: false,
    })
  })
  await page.reload()
  if (gpxEnabled) {
    await expect(page.getByRole('heading', { name: 'Previous GPX' })).toBeVisible()
    await expect(button(page, 'Expand map')).toBeVisible()
    await expect(page.getByRole('slider', { name: 'Pace variation' })).toHaveValue('4')
  } else {
    await expect(preset(page, '10 km')).toBeVisible()
    await expect(button(page, 'Expand map')).toHaveCount(0)
    await preset(page, '5 km').click()
    await expect.poll(() => storedDraft(page)).toMatchObject({ name: 'Previous GPX' })
  }
  await button(page, 'My plans').click()
  await page.getByText('Old race', { exact: true }).click()
  await button(page, 'Replace draft').click()
  await expect(preset(page, 'Marathon')).toHaveAttribute('aria-pressed', 'true')
  await expect(page.getByRole('radio', { name: /Even pace/ })).toBeChecked()
  await expect(page.getByRole('row').nth(1)).toContainText('5:05')
  await expect(page.getByRole('row').last()).toContainText('03:30:00')
})

test('sets a finish from pace in either unit and edits a split with digits', async ({ page }) => {
  await preset(page, 'Half marathon').click()
  const pace = page.getByLabel('Avg. pace')
  await pace.fill('430')
  await pace.press('Enter')
  await expect(pace).toHaveValue('4:30')
  await expect(page.getByLabel('Target time')).toHaveValue('01:34:56')
  await expect(page.getByRole('row').last()).toContainText('01:34:56')
  await button(page, 'Settings').click()
  await button(page, 'Miles').click()
  await pace.fill('8:00')
  await pace.blur()
  await expect(page.getByLabel('Target time')).toHaveValue('01:44:53')
  await page.getByRole('button', { name: /^Edit split 1,/ }).click()
  const split = page.getByLabel('Pace (min/mi)')
  await split.fill('765')
  await split.press('Enter')
  await expect(page.getByRole('alert')).toBeVisible()
  await split.fill('755')
  await split.press('Enter')
  await expect(page.getByRole('row').nth(1)).toContainText('7:55')
  await expect(page.getByRole('row').last()).toContainText('01:44:53')
})

test('keeps phone navigation in reach across a long plan', async ({ page, isMobile }) => {
  test.skip(!isMobile)
  await expect(page.getByRole('radio', { name: /Positive split/ })).toBeInViewport()
  await preset(page, 'Marathon').tap()
  await page.getByRole('link', { name: 'Splits', exact: true }).tap()
  await expect(page.getByRole('heading', { name: 'Race splits' })).toBeInViewport()
  await page.getByRole('row').last().scrollIntoViewIfNeeded()
  await expect(button(page, 'Save plan')).toBeInViewport()
  await page.getByRole('link', { name: 'Plan', exact: true }).tap()
  await expect(page.getByLabel('Target time')).toBeInViewport()
})

test('picks treadmill speeds and recalls favorite paces independently of a plan', async ({
  page,
  isMobile,
}) => {
  await preset(page, 'Marathon').click()
  await button(page, 'Treadmill').click()
  const wheel = page.getByRole('slider', { name: 'Pace' })
  await expect(wheel).toHaveAttribute('aria-valuetext', '5:00 min/km, 12.00 km/h')
  const faster = button(page, 'Faster')
  await wheel.press('Tab')
  await expect(faster).toBeFocused()
  await faster.click()
  await expect(wheel).toHaveAttribute('aria-valuetext', '4:59 min/km, 12.04 km/h')
  await button(page, '0:15').click()
  await wheel.press('ArrowDown')
  await expect(wheel).toHaveAttribute('aria-valuetext', '5:14 min/km, 11.46 km/h')
  await expect(page.getByText(/Nearest/)).toHaveCount(0)
  const star = button(page, 'Favorite pace')
  await star.click()
  const neighbor = wheel.getByText('4:44', { exact: true })
  if (isMobile) await neighbor.tap()
  else await neighbor.click()
  await expect(wheel).toHaveAttribute('aria-valuenow', '284')
  await button(page, 'Planner').click()
  await expect(page.getByRole('heading', { name: 'Marathon plan' })).toBeVisible()
  await button(page, 'Treadmill').click()
  await expect(wheel).toBeVisible()
  await page.reload()
  const favorite = button(page, '5:14 /km 11.46 km/h')
  await expect(favorite).toHaveText('5:14 11.46')
  const removeFavorite = button(page, 'Remove 5:14 from favorites')
  await removeFavorite.focus()
  await page.keyboard.press('Tab')
  await expect(favorite).toBeFocused()
  await favorite.click()
  await expect(wheel).toHaveAttribute('aria-valuenow', '314')
  await expect(star).toHaveAttribute('aria-pressed', 'true')
  await button(page, '1:00').click()
  const jump = button(page, 'Faster by 0:30')
  await jump.click()
  await expect(wheel).toHaveAttribute('aria-valuenow', '284')
  const slowerJump = button(page, 'Slower by 0:30')
  await slowerJump.click()
  await expect(wheel).toHaveAttribute('aria-valuenow', '314')
  await jump.click()
  await removeFavorite.click()
  await expect(favorite).toHaveCount(0)
  await expect(wheel).toHaveAttribute('aria-valuenow', '284')
  await button(page, '0:01').click()
  await wheel.evaluate((el) => el.scrollBy(0, el.firstElementChild!.clientHeight))
  await expect(wheel).toHaveAttribute('aria-valuenow', '285')
  await wheel.press('Home')
  await expect(faster).toBeDisabled()
  await expect(jump).toBeDisabled()
  await wheel.press('End')
  await expect(button(page, 'Slower')).toBeDisabled()
  await expect(slowerJump).toBeDisabled()
  expect((await new AxeBuilder({ page }).analyze()).violations).toEqual([])
})

test('swaps treadmill columns and adjusts speed in km/h', async ({ page }) => {
  await button(page, 'Treadmill').click()
  const swap = button(page, 'Swap pace and speed')
  await swap.press('Enter')
  await page.keyboard.press('Tab')
  const speed = page.getByRole('slider', { name: 'Speed' })
  await expect(speed).toBeFocused()
  const visibleRows = await speed.evaluate(
    (list) => list.clientHeight / list.firstElementChild!.clientHeight,
  )
  expect(visibleRows).toBeGreaterThanOrEqual(17)
  expect(visibleRows % 2).toBe(1)
  await expect(page.locator('.speed-labels span')).toHaveText(['Speed (km/h)', 'Pace (min/km)'])
  await button(page, 'Faster').click()
  await expect(speed).toHaveAttribute('aria-valuetext', '12.1 km/h, 4:58 min/km')
  await button(page, '0.5').click()
  await button(page, 'Slower').click()
  await expect(speed).toHaveAttribute('aria-valuenow', '11.6')
  await speed.press('ArrowUp')
  await button(page, 'Faster by 1.0 km/h').click()
  await expect(page.locator('.pace-selection span')).toHaveText(['13.1', '4:35'])
  await button(page, 'Favorite pace').click()
  await button(page, 'Slower by 1.0 km/h').click()
  await expect(speed).toHaveAttribute('aria-valuenow', '12.1')
  await swap.click()
  await expect(page.locator('.pace-selection span')).toHaveText(['4:58', '12.10'])
  await page.reload()
  await button(page, '4:35 /km 13.10 km/h').click()
  await swap.click()
  await expect(speed).toHaveAttribute('aria-valuenow', '13.1')
  await speed.press('Home')
  await expect(button(page, 'Faster')).toBeDisabled()
  await speed.press('End')
  await expect(button(page, 'Slower')).toBeDisabled()
})

test('rounds speed to the nearest tenth before stepping', async ({ page }) => {
  await button(page, 'Treadmill').click()
  await button(page, '1:00').click()
  await button(page, 'Faster').click()
  await button(page, '0:05').click()
  await button(page, 'Faster').click()
  const selection = page.locator('.pace-selection span')
  await expect(selection).toHaveText(['3:55', '15.32'])
  await button(page, 'Swap pace and speed').click()
  await expect(selection).toHaveText(['15.3', '3:55'])
  await button(page, 'Faster').click()
  await expect(selection).toHaveText(['15.4', '3:54'])
  await button(page, 'Slower').click()
  await expect(selection).toHaveText(['15.3', '3:55'])
})
