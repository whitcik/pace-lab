import { describe, expect, it } from 'vitest'
import { calculateSplits, halfTimes } from './pacing'
import { makeCourse } from './course'
import { newDistancePlan } from './distance'
import { strategyKeys } from './model'
import { clock, parseTime } from './format'

const hillyPlan = {
  ...newDistancePlan(),
  target: 12600,
  course: makeCourse(
    [
      { km: 0, lat: 0, lng: 0, elevation: 40 },
      { km: 2, lat: 0, lng: 0.018, elevation: 10 },
      { km: 5, lat: 0, lng: 0.045, elevation: 100 },
      { km: 42.195, lat: 0, lng: 0.38, elevation: 30 },
    ],
    true,
  ),
}

describe('pacing', () => {
  it.each(strategyKeys)(
    'preserves the exact target including the fractional finish with %s',
    (strategy) => {
      const splits = calculateSplits(hillyPlan, strategy)
      expect(splits).toHaveLength(43)
      expect(splits.at(-1)!.end).toBe(42.195)
      expect(splits.reduce((sum, s) => sum + s.seconds, 0)).toBe(hillyPlan.target)
      expect(splits.at(-1)!.elapsed).toBe(hillyPlan.target)
    },
  )
  it('distinguishes steady, terrain and progressive pacing', () => {
    const [terrain, even, negative, positive] = strategyKeys.map((s) =>
      calculateSplits(hillyPlan, s),
    )
    expect(terrain[0].pace).toBeLessThan(terrain[4].pace)
    expect(even[0].pace).toBeCloseTo(even.at(-1)!.pace)
    expect(negative[0].pace).toBeGreaterThan(negative.at(-1)!.pace)
    expect(positive[0].pace).toBeLessThan(positive.at(-1)!.pace)
  })
  it('balances manual splits, including miles', () => {
    const splits = calculateSplits({
      ...hillyPlan,
      unit: 'mi',
      interval: 5,
      overrides: { 1: 480 },
    })
    expect(splits[0].elapsed).toBe(2400)
    expect(splits).toHaveLength(6)
    expect(splits.at(-1)!.elapsed).toBe(hillyPlan.target)
  })
  it('rejects infeasible overrides', () => {
    expect(() => calculateSplits({ ...hillyPlan, overrides: { 1: 13000 } })).toThrow('little time')
  })
  it('round-trips durations and rejects invalid times', () => {
    expect(parseTime(clock(100800))).toBe(100800)
    expect(parseTime('4:30', false)).toBe(270)
    expect(parseTime('3:64:30')).toBeUndefined()
    expect(parseTime('00:00:00')).toBeUndefined()
  })
})
it('accepts a compact target on numeric keyboards', () => {
  expect(parseTime('032400')).toBe(12240)
  expect(parseTime('33000')).toBe(12600)
})
it('keeps elapsed time monotonic with custom paces on a range of split lengths', () => {
  for (const strategy of strategyKeys) {
    for (const interval of [1, 5, 10]) {
      const plan = { ...hillyPlan, interval, strategy, overrides: { 1: 330, 2: 290 } }
      const splits = calculateSplits(plan)
      let total = 0
      for (const split of splits) {
        expect(split.seconds).toBeGreaterThan(0)
        total += split.seconds
        expect(split.elapsed).toBe(total)
      }
      expect(total).toBe(plan.target)
    }
  }
})

it('varies split paces linearly around the average in either direction', () => {
  const plan = { ...newDistancePlan(), splitPercent: 10 }
  const negative = calculateSplits(plan, 'negative')
  const positive = calculateSplits(plan, 'positive')
  // Each kilometre gets the average of its endpoints on a ±10% ramp.
  expect(negative[0].pace).toBeCloseTo(327)
  expect(negative.at(-1)!.pace).toBeCloseTo(273)
  expect(positive[0].pace).toBeCloseTo(273)
  expect(positive.at(-1)!.pace).toBeCloseTo(327)
  expect(halfTimes(negative)).toEqual({ first: 1575, second: 1425 })
  expect(halfTimes(positive)).toEqual({ first: 1425, second: 1575 })
  expect(calculateSplits({ ...plan, splitPercent: 0 }, 'negative')).toEqual(calculateSplits(plan))
})

it('preserves locked times and fractional finishes at different percentages on a GPX', () => {
  const plan = { ...hillyPlan, overrides: { 1: 305 } }
  for (const strategy of ['negative', 'positive'] as const) {
    for (const splitPercent of [0, 0.5, 4, 20]) {
      const splits = calculateSplits({ ...plan, strategy, splitPercent })
      expect(splits[0].pace).toBe(305)
      expect(splits.at(-1)!.end).toBe(42.195)
      expect(splits.reduce((sum, s) => sum + s.seconds, 0)).toBe(plan.target)
      const { first, second } = halfTimes(splits)
      expect(first + second).toBe(plan.target)
    }
  }
})
