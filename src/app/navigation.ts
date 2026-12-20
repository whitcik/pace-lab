import { useSyncExternalStore } from 'react'

export type Page = 'planner' | 'treadmill'

function currentPage(): Page {
  return location.hash === '#planner' || location.hash === '#split-heading'
    ? 'planner'
    : 'treadmill'
}

function subscribe(notify: () => void) {
  window.addEventListener('hashchange', notify)
  return () => window.removeEventListener('hashchange', notify)
}

export function usePage() {
  return useSyncExternalStore(subscribe, currentPage)
}

export function navigate(page: Page) {
  location.hash = page
  window.scrollTo({ top: 0 })
}
