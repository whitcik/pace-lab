import { pointAt } from './course'
import { unitLength, type Plan, type Strategy } from './model'

export interface Split {
  number: number
  start: number
  end: number
  elevation: number
  grade: number
  pace: number
  seconds: number
  elapsed: number
}

export function targetError(plan: Plan) {
  const perKm = plan.target / plan.course.distance
  if (perKm < 60 || perKm > 7200 || plan.target > 359999)
    return 'Use a target under 100 hours with an average pace between 1 and 120 min/km.'
}

// A simple planning heuristic. Cap the benefit of descents and cost of steep climbs.
function effort(distance: number, rise: number) {
  const grade = rise / (distance * 1000)
  return distance * (1 + Math.max(-0.2, Math.min(0.65, grade * (grade > 0 ? 4.5 : 3))))
}

export function calculateSplits(
  plan: Plan,
  strategy: Strategy = plan.strategy,
  overrides = plan.overrides,
): Split[] {
  const { course, unit, interval, target, splitPercent } = plan
  const step = interval * unitLength(unit)
  const slope =
    strategy === 'negative' ? -splitPercent / 100 : strategy === 'positive' ? splitPercent / 100 : 0
  const segments = []
  let next = 1,
    lockedSeconds = 0,
    freeWeight = 0,
    freeDistance = 0
  for (let i = 0; i * step < course.distance; i++) {
    const start = i * step
    // Merge sub-metre GPS remainders into the preceding split.
    const end = course.distance - (start + step) < 0.001 ? course.distance : start + step
    const length = end - start
    const units = length / unitLength(unit)
    let weight = length,
      elevation = 0
    if (course.hasElevation) {
      const to = pointAt(course.points, end)
      let prev = pointAt(course.points, start),
        cost = 0
      while (next < course.points.length && course.points[next].km < end) {
        const p = course.points[next++]
        if (!p.breakBefore && p.km > prev.km) {
          elevation += p.elevation - prev.elevation
          cost += effort(p.km - prev.km, p.elevation - prev.elevation)
        }
        prev = p
      }
      if (to.km > prev.km) {
        elevation += to.elevation - prev.elevation
        cost += effort(to.km - prev.km, to.elevation - prev.elevation)
      }
      if (strategy === 'terrain') weight = cost
    }
    // The midpoint gives the exact average of a linear pace ramp over this split.
    const progress = (start + end) / course.distance - 1
    weight *= 1 + slope * progress
    const override = overrides[i + 1]
    if (override === undefined) {
      freeWeight += weight
      freeDistance += length
    } else lockedSeconds += override * units
    segments.push({
      number: i + 1,
      start,
      end,
      elevation,
      grade: elevation / (length * 10),
      weight,
      units,
      override,
    })
    if (end === course.distance) break
  }

  if (!freeWeight) throw new Error('Leave at least one split automatic to balance the finish time.')
  // Use a strategy-independent check so every comparison remains feasible.
  if ((target - lockedSeconds) / freeDistance < 59.999) {
    throw new Error(
      'This leaves too little time for the other splits. Adjust the target or reset a pace.',
    )
  }
  const rate = (target - lockedSeconds) / freeWeight
  let elapsed = 0
  return segments.map(({ weight, units, override, ...segment }, i) => {
    const duration = override === undefined ? rate * weight : override * units
    const previous = Math.round(elapsed)
    elapsed += duration
    // Round at cumulative boundaries to prevent drift on long courses.
    const cumulative = i === segments.length - 1 ? target : Math.round(elapsed)
    return {
      ...segment,
      pace: duration / units,
      seconds: cumulative - previous,
      elapsed: cumulative,
    }
  })
}

/** Interpolate between the same rounded boundaries used by the split table. */
export function elapsedAt(splits: Split[], km: number) {
  const cross = splits.find((s) => s.end >= km)
  if (!cross) return splits.at(-1)!.elapsed
  return Math.round(cross.elapsed - (cross.seconds * (cross.end - km)) / (cross.end - cross.start))
}

export function halfTimes(splits: Split[]) {
  const finish = splits.at(-1)!
  const first = elapsedAt(splits, finish.end / 2)
  return { first, second: finish.elapsed - first }
}

export function splitAt(splits: Split[], km: number) {
  return splits.find((s) => s.end >= km) ?? splits.at(-1)!
}

export function pacingError(plan: Plan) {
  const issue = targetError(plan)
  if (issue) return issue
  try {
    calculateSplits(plan)
  } catch (error) {
    return error instanceof Error ? error.message : 'Check your split times.'
  }
}
