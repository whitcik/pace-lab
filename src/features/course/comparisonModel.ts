import {
  defaultSplitPercent,
  displayDistance,
  isProgressive,
  maxSplitPercent,
  type Plan,
} from '../../domain/model'
import { calculateSplits, elapsedAt, splitAt } from '../../domain/pacing'
import { chartScale } from './chartScale'

export type Variant = Pick<Plan, 'strategy' | 'splitPercent'>

export function initialA({ strategy, splitPercent }: Variant): Variant {
  return strategy === 'even'
    ? { strategy: 'negative', splitPercent: splitPercent || defaultSplitPercent }
    : { strategy, splitPercent }
}

export function alternative({ strategy, splitPercent }: Variant): Variant {
  if (strategy === 'even')
    return { strategy: 'positive', splitPercent: splitPercent || defaultSplitPercent }
  if (!isProgressive(strategy))
    return { strategy: 'negative', splitPercent: splitPercent || defaultSplitPercent }
  return { strategy, splitPercent: splitPercent + (splitPercent + 4 > maxSplitPercent ? -4 : 4) }
}

export function compare(plan: Plan, a: Variant, b: Variant, unlocked: boolean) {
  const { course, unit } = plan
  const overrides = unlocked ? {} : plan.overrides
  const series = [a, b].map(({ strategy, splitPercent }, index) => ({
    letter: index === 0 ? 'A' : 'B',
    strategy,
    splitPercent,
    active:
      !unlocked &&
      strategy === plan.strategy &&
      (!isProgressive(strategy) || splitPercent === plan.splitPercent),
    splits: calculateSplits({ ...plan, strategy, splitPercent, overrides }),
  }))
  const [first, second] = series.map((item) => item.splits)
  const distance = displayDistance(plan)
  const even = plan.target / distance
  const { ticks, y } = chartScale(
    [even, ...series.flatMap(({ splits }) => splits.map((s) => s.pace))],
    'Pace',
    3,
  )
  // Keep the pace constant over each split, including a partial final split.
  const paths = series.map(({ letter, splits }) => ({
    letter,
    path: splits
      .map(
        (s, i) => (i === 0 ? 'M0 ' : 'V') + y(s.pace) + 'H' + (100 * s.end) / plan.course.distance,
      )
      .join(''),
  }))
  const same = first.every((s, i) => Math.round(s.pace) === Math.round(second[i].pace))
  const half = plan.course.distance / 2
  const stops = [0, ...first.map((s) => s.end)]
  if (!stops.some((d) => Math.abs(d - half) < 1e-8))
    stops.splice(
      stops.findIndex((d) => d > half),
      0,
      half,
    )
  return { course, unit, overrides, series, paths, even, ticks, y, same, stops, distance }
}

export type ComparisonModel = ReturnType<typeof compare>

export function checkpointAt({ course, series, overrides }: ComparisonModel, cursor: number) {
  const km = Math.min(cursor, course.distance)
  const current = splitAt(series[0].splits, km)
  const locked = current.number in overrides
  const readings = series.map(({ splits, ...variant }) => ({
    ...variant,
    elapsed: elapsedAt(splits, km),
    pace: splitAt(splits, km).pace,
  }))
  const delta = Math.round(readings[1].pace) - Math.round(readings[0].pace)
  const gap = readings[1].elapsed - readings[0].elapsed
  return { km, current, locked, readings, delta, gap }
}

export type Checkpoint = ReturnType<typeof checkpointAt>
