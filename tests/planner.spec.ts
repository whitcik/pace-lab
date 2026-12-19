import { test, expect, type Page } from '@playwright/test'
import AxeBuilder from '@axe-core/playwright'
import { readFile } from 'node:fs/promises'
import { gpxEnabled } from '../src/features'
import { button, openPlanner, preset, storedDraft } from './helpers'

test.beforeEach(openPlanner)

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

test('returns to settings after cancelling a reset and preserves the locked pace', async ({
  page,
}) => {
  await button(page, 'Add one second to split 1 pace').click()
  await button(page, 'Settings').click()
  await button(page, 'Miles').click()
  await expect(page.getByRole('dialog', { name: 'Reset custom paces?' })).toBeVisible()
  await page.keyboard.press('Escape')
  await expect(page.getByRole('dialog', { name: 'Settings' })).toBeVisible()
  await expect(button(page, 'Kilometers')).toHaveAttribute('aria-pressed', 'true')
  await button(page, 'Done').click()
  await expect(page.getByRole('button', { name: /^Edit split 1,/ })).toHaveText('5:01')
  await button(page, 'Settings').click()
  await button(page, 'Miles').click()
  await button(page, 'Reset and continue').click()
  await expect(button(page, 'Reset all paces')).toHaveCount(0)
  await expect(page.getByRole('row').last()).toContainText('00:50:00')
  await expect.poll(() => storedDraft(page)).toMatchObject({ unit: 'mi', overrides: {} })
})

test('allows sub-kilometer splits on short courses', async ({ page }) => {
  await preset(page, 'Custom').click()
  const distance = page.getByLabel('Distance (km)', { exact: true })
  await distance.fill('0.45')
  await distance.press('Enter')
  await expect(button(page, '0.05 km')).toHaveAttribute('aria-pressed', 'true')
  await expect(page.getByRole('button', { name: /^Edit split 1,/ })).toBeVisible()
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
