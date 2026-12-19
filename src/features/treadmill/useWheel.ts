import { useLayoutEffect, useRef, type UIEvent } from 'react'
import type { wheelRange } from '../../domain/treadmill'

function scrollIndex(list: HTMLDivElement) {
  return Math.round(list.scrollTop / list.firstElementChild!.clientHeight)
}

export function useWheel(range: ReturnType<typeof wheelRange>, setIndex: (index: number) => void) {
  const { first, last } = range
  const wheel = useRef<HTMLDivElement>(null)
  function onScroll(event: UIEvent<HTMLDivElement>) {
    setIndex(Math.max(first, Math.min(last, first + scrollIndex(event.currentTarget))))
  }
  function select(value: number) {
    const list = wheel.current!
    const next = Math.max(first, Math.min(last, value))
    list.scrollTop = (next - first) * list.firstElementChild!.clientHeight
    setIndex(next)
  }

  useLayoutEffect(() => {
    const list = wheel.current!
    const picker = list.parentElement!
    // Fit an odd number of full rows so the selected one stays in the middle.
    function fitRows() {
      const height = picker.clientHeight
      const minRowHeight = 31
      const count = Math.max(3, 2 * Math.floor((height / minRowHeight - 1) / 2) + 1)
      const row = Math.floor(height / count)
      const index = scrollIndex(list)
      picker.style.setProperty('--row', row + 'px')
      picker.style.setProperty('--side', ((count - 1) / 2) * row + 'px')
      list.scrollTop = index * row
    }
    fitRows()
    const observer = new ResizeObserver(fitRows)
    observer.observe(picker)
    return () => observer.disconnect()
  }, [])

  useLayoutEffect(() => {
    const list = wheel.current!
    list.scrollTop = -first * list.firstElementChild!.clientHeight
  }, [range, first])

  return { wheel, select, onScroll }
}
