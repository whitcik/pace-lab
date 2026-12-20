import { test, expect } from '@playwright/test'
import { gpxEnabled } from '../src/features'
import { button, openPlanner, preset, storedDraft } from './helpers'

test.beforeEach(openPlanner)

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

test('protects an unread draft even if saving a named plan later succeeds', async ({ page }) => {
  await preset(page, '5 km').click()
  await expect.poll(() => storedDraft(page)).toMatchObject({ name: '5K plan' })

  await page.addInitScript(() => {
    const get = IDBObjectStore.prototype.get
    IDBObjectStore.prototype.get = function (key) {
      if (this.name === 'workspace' && key === 'current') {
        IDBObjectStore.prototype.get = get
        throw new Error('Temporary read failure')
      }
      return get.call(this, key)
    }
  })
  await page.reload()
  await expect(page.getByRole('alert')).toContainText('Local storage is unavailable')
  await button(page, 'Save plan').click()
  await page.getByLabel('Plan name').fill('Recovery')
  await page.getByRole('dialog').getByRole('button', { name: 'Save plan' }).click()
  await expect(page.getByRole('status')).toContainText('saved')
  await expect(page.getByRole('alert')).toBeVisible()
  expect(await storedDraft(page)).toMatchObject({ name: '5K plan' })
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

test('opens a saved plan after returning to Planner and resets the comparison on confirmation', async ({
  page,
}) => {
  await button(page, 'Save plan').click()
  const dialog = page.getByRole('dialog')
  await page.getByLabel('Plan name').fill('Race day')
  await dialog.getByRole('button', { name: 'Save plan' }).click()
  await expect(page.getByRole('heading', { name: 'Race day' })).toBeVisible()
  await preset(page, 'Marathon').click()
  await button(page, 'Compare').click()
  await button(page, 'Treadmill').click()
  await expect(button(page, 'My plans')).toHaveCount(0)
  await button(page, 'Planner').click()
  await button(page, 'My plans').click()
  await dialog.getByText('Race day', { exact: true }).click()
  await button(page, 'Cancel').click()
  await expect(dialog).toHaveAccessibleName('My plans')
  await expect(page).toHaveURL(/#planner$/)
  await dialog.getByText('Race day', { exact: true }).click()
  await button(page, 'Replace draft').click()
  await expect(page).toHaveURL(/#planner$/)
  await expect(button(page, 'Compare')).toHaveAttribute('aria-expanded', 'false')
  await expect(preset(page, '10 km')).toHaveAttribute('aria-pressed', 'true')
  await expect(page.getByRole('row').last()).toContainText('00:50:00')
})
