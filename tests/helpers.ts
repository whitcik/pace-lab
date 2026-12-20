import { expect, type Page } from '@playwright/test'

export async function openPlanner({ page }: { page: Page }) {
  await page.goto('./#planner')
  await expect(page.getByRole('heading', { name: '10K plan' })).toBeVisible()
}

export const button = (page: Page, name: string) => page.getByRole('button', { name, exact: true })
export const preset = (page: Page, name: string) =>
  page.getByRole('group', { name: 'Race distance' }).getByRole('button', { name, exact: true })

// Rendering the split table can finish before the browser commits the draft.
export async function storedDraft(page: Page) {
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
