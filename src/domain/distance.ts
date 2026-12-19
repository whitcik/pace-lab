import { distanceText } from './format'
import {
  defaultInterval,
  defaultSplitPercent,
  splitIntervals,
  unitLength,
  type DistanceCourse,
  type Plan,
  type Unit,
} from './model'

export const distances = [
  { km: 5, label: '5 km', name: '5K' },
  { km: 10, label: '10 km', name: '10K' },
  { km: 21.0975, label: 'Half marathon', name: 'Half marathon' },
  { km: 42.195, label: 'Marathon', name: 'Marathon' },
]

export function distanceCourse(distance: number): DistanceCourse {
  return { source: 'distance', distance, hasElevation: false }
}

export function parseDistance(input: string, unit: Unit) {
  const value = input.trim().replace(',', '.')
  if (!/^(?:\d+\.?\d*|\.\d+)$/.test(value)) return
  const km = Number(value) * unitLength(unit)
  if (km >= 0.1 && km <= 500) return km
}

function planName(km: number, unit: Unit) {
  const race = distances.find((d) => d.km === km)
  return (race?.name ?? distanceText(km / unitLength(unit)) + ' ' + unit) + ' plan'
}

export function newDistancePlan(unit: Unit = 'km'): Plan {
  return {
    name: planName(10, unit),
    course: distanceCourse(10),
    target: 3000,
    unit,
    interval: 1,
    strategy: 'even',
    splitPercent: defaultSplitPercent,
    overrides: {},
  }
}

export function resizePlan(plan: Plan, km: number): Plan {
  const { unit, interval } = plan
  const course = distanceCourse(km)
  const keepInterval =
    splitIntervals({ course, unit }).includes(interval) && interval * unitLength(unit) < km
  // Keep the average pace to the nearest second, within the planner's time limits.
  const goal = Math.round((plan.target / plan.course.distance) * km)
  const autoName =
    plan.name === planName(plan.course.distance, 'km') ||
    plan.name === planName(plan.course.distance, 'mi')
  return {
    ...plan,
    name: autoName ? planName(km, unit) : plan.name,
    course,
    target: Math.max(Math.ceil(km * 60), Math.min(goal, Math.floor(km * 7200), 359999)),
    interval: keepInterval ? interval : defaultInterval(course, unit),
    strategy: plan.strategy === 'terrain' ? 'even' : plan.strategy,
    overrides: {},
  }
}

export function changeSplitLength(plan: Plan, interval: number, unit: Unit): Plan {
  const { course } = plan
  const allowed = splitIntervals({ course, unit })
  return {
    ...plan,
    unit,
    interval: allowed.includes(interval) ? interval : defaultInterval(course, unit),
    overrides: {},
  }
}
