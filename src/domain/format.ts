import { unitLength, type Unit } from './model'
import type { Split } from './pacing'

const pad = (value: number) => String(value).padStart(2, '0')

export function clock(seconds: number, hours = true): string {
  const total = Math.round(seconds)
  const minutes = Math.floor(total / 60)
  return (
    (hours ? pad(Math.floor(minutes / 60)) + ':' + pad(minutes % 60) : pad(minutes)) +
    ':' +
    pad(total % 60)
  )
}

export const paceText = (seconds: number) => clock(seconds, false).replace(/^0(?=\d)/, '')

export function parseTime(value: string, hours = true): number | undefined {
  let input = value.trim()
  if (hours && /^\d{5,6}$/.test(input))
    input = input.slice(0, -4) + ':' + input.slice(-4, -2) + ':' + input.slice(-2)
  if (!hours && /^\d{3,5}$/.test(input)) input = input.slice(0, -2) + ':' + input.slice(-2)
  const pattern = hours ? /^\d{1,2}:[0-5]\d:[0-5]\d$/ : /^\d{1,3}:[0-5]\d$/
  if (!pattern.test(input)) return
  const seconds = input.split(':').reduce((total, part) => total * 60 + Number(part), 0)
  return seconds || undefined
}

export function distanceText(value: number): string {
  return String(Number(value.toFixed(4)))
}

export function signed(value: number, precision = 0): string {
  const fixed = value.toFixed(precision)
  if (Number(fixed) === 0) return (0).toFixed(precision)
  return value > 0 ? '+' + fixed : fixed
}

export function durationText(seconds: number) {
  return clock(seconds, seconds >= 3600)
}

export function segmentText({ start, end }: Split, unit: Unit) {
  const length = unitLength(unit)
  return distanceText(start / length) + '–' + distanceText(end / length) + ' ' + unit
}
