import { expect, it } from 'vitest'
import {
  changeSplitLength,
  distances,
  newDistancePlan,
  parseDistance,
  resizePlan,
} from './distance'
import { availableStrategies } from './model'
import { calculateSplits, targetError } from './pacing'

it('starts with a distance-only plan and offers precise race distances', () => {
  const plan = newDistancePlan()
  expect(plan.course).toEqual({ source: 'distance', distance: 10, hasElevation: false })
  expect(availableStrategies(plan.course)).toEqual(['even', 'negative', 'positive'])
  expect(distances.map((d) => d.km)).toEqual([5, 10, 21.0975, 42.195])
  for (const { km } of distances) {
    const next = resizePlan(plan, km)
    expect(next.target).toBe(Math.round(300 * km))
    const splits = calculateSplits(next)
    expect(splits.at(-1)!.end).toBe(km)
    expect(splits.at(-1)!.elapsed).toBe(next.target)
  }
})

it('parses local decimal separators and converts miles before checking limits', () => {
  expect(parseDistance(' 12,5 ', 'km')).toBe(12.5)
  expect(parseDistance('2.5', 'mi')).toBeCloseTo(4.02336)
  expect(parseDistance('.1', 'km')).toBe(0.1)
  expect(parseDistance('500', 'km')).toBe(500)
  expect(parseDistance('311', 'mi')).toBeUndefined()
  for (const text of ['', '0.09', '500.01', 'NaN', '12km', '1e2', '1,2.3', '-1']) {
    expect(parseDistance(text, 'km')).toBeUndefined()
  }
})

it('adapts splits and targets without carrying over old locks or changing a chosen name', () => {
  const plan = { ...newDistancePlan(), name: 'Time trial', overrides: { 1: 310 }, interval: 5 }
  const short = resizePlan(plan, 0.2)
  expect(short.name).toBe('Time trial')
  expect(short.overrides).toEqual({})
  expect(calculateSplits(short)).toHaveLength(4)
  const long = resizePlan({ ...plan, target: 10000 }, 500)
  expect(long.target).toBe(359999)
  expect(targetError(long)).toBeUndefined()
})

it('changes units without changing the target or reusing incompatible intervals and locks', () => {
  const plan = { ...newDistancePlan(), interval: 2, overrides: { 1: 310 } }
  const miles = changeSplitLength(plan, plan.interval, 'mi')
  expect(miles).toMatchObject({ target: plan.target, interval: 1, unit: 'mi', overrides: {} })
  expect(calculateSplits(miles).at(-1)?.elapsed).toBe(plan.target)
  expect(changeSplitLength(miles, 5, 'km').interval).toBe(5)
  expect(plan.overrides).toEqual({ 1: 310 })
})
