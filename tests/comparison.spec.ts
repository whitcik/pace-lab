import { test, expect } from '@playwright/test'
import { button, openPlanner, preset } from './helpers'

test.beforeEach(openPlanner)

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
