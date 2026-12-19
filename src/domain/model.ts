export type Unit = 'km' | 'mi'
export type Strategy = 'terrain' | 'even' | 'negative' | 'positive'

/** Geometry and profile use cumulative kilometres and metres throughout. */
export interface Point {
  lat: number
  lng: number
  km: number
  elevation: number
  breakBefore?: boolean
}

export interface GpxCourse {
  source: 'gpx'
  points: Point[]
  distance: number
  hasElevation: boolean
  gain: number
  loss: number
}

export interface DistanceCourse {
  source: 'distance'
  distance: number
  hasElevation: false
}

export type Course = GpxCourse | DistanceCourse

export interface Plan {
  name: string
  course: Course
  target: number
  strategy: Strategy
  /** Maximum deviation from average time per unit at the start and finish. */
  splitPercent: number
  unit: Unit
  interval: number
  /** One-based split number → seconds per display unit. */
  overrides: Record<number, number>
}

export interface SavedPlan extends Plan {
  id: string
  savedAt: number
}

export type PacingEdit = Partial<Pick<Plan, 'target' | 'strategy' | 'splitPercent' | 'overrides'>>
export type EditPacing = (patch: PacingEdit) => string | undefined

export function hasOverrides(plan: Plan) {
  return Object.keys(plan.overrides).length > 0
}

export function displayDistance({ course, unit }: Pick<Plan, 'course' | 'unit'>) {
  return course.distance / unitLength(unit)
}

export const unitLength = (unit: Unit) => (unit === 'mi' ? 1.609344 : 1)
export const defaultSplitPercent = 4
export const maxSplitPercent = 20

export function splitIntervals(plan: Pick<Plan, 'unit' | 'course'>) {
  const length = displayDistance(plan)
  if (length <= 1) return [0.05, 0.1, 1]
  if (length <= 5) return [0.25, 0.5, 1]
  if (plan.unit === 'km') {
    if (length === 10) return [1, 2, 5]
    if (length === 21.0975 || length === 42.195) return [1, 2, 5, 10]
  }
  return [1, 5, 10]
}

export function defaultInterval(course: Course, unit: Unit) {
  return course.distance <= unitLength(unit) ? splitIntervals({ course, unit })[0] : 1
}

export const strategies: Record<Strategy, { name: string; description: string }> = {
  terrain: { name: 'Even effort', description: 'Adjust pace to the terrain' },
  even: { name: 'Even pace', description: 'Hold a steady pace throughout' },
  negative: { name: 'Negative split', description: 'Start slower, finish faster' },
  positive: { name: 'Positive split', description: 'Start faster, ease off later' },
}

export const strategyKeys = Object.keys(strategies) as Strategy[]

export function availableStrategies(course: Course) {
  return strategyKeys.filter((s) => s !== 'terrain' || course.hasElevation)
}

export function isProgressive(strategy: Strategy) {
  return strategy === 'negative' || strategy === 'positive'
}
