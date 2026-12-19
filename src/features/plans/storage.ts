import { createStore, del, get, set, values } from 'idb-keyval'
import { defaultSplitPercent, type GpxCourse, type Plan, type SavedPlan } from '../../domain/model'
import { distanceCourse, newDistancePlan } from '../../domain/distance'
import { gpxEnabled } from '../../features'

export interface Workspace {
  plan: Plan
  id?: string
  dirty: boolean
  online: boolean
}

export const initial: Workspace = { plan: newDistancePlan(), dirty: false, online: false }
const plans = createStore('pacelab-plans-v1', 'plans')
const draft = createStore('pacelab-workspace-v1', 'workspace')

// Earlier plans used a fixed progression and could contain a bundled course.
// Keep imported tracks intact and recover other courses by their distance.
type StoredPlan = Omit<Plan, 'course' | 'splitPercent'> & {
  course: GpxCourse | { source: string; distance: number }
  splitPercent?: number
}
type StoredWorkspace = Omit<Workspace, 'plan'> & { plan: StoredPlan }
type StoredSnapshot = StoredPlan & Pick<SavedPlan, 'id' | 'savedAt'>

function restorePlan(plan: StoredPlan): Plan {
  const course =
    plan.course.source === 'gpx' && 'points' in plan.course
      ? plan.course
      : distanceCourse(plan.course.distance)
  return {
    ...plan,
    course,
    strategy: !course.hasElevation && plan.strategy === 'terrain' ? 'even' : plan.strategy,
    splitPercent: plan.splitPercent ?? defaultSplitPercent,
  }
}

function restoreWorkspace(last: StoredWorkspace): Workspace {
  const { source } = last.plan.course
  if (!last.dirty && !last.id && source !== 'gpx' && source !== 'distance') {
    return { ...initial, plan: newDistancePlan(last.plan.unit), online: last.online }
  }
  return { ...last, plan: restorePlan(last.plan) }
}

export type DraftKey = 'current' | 'distance'

export async function readPlans() {
  const [last, snapshots] = await Promise.all([
    get<StoredWorkspace>('current', draft),
    values<StoredSnapshot>(plans),
  ])
  // Never overwrite a paused GPX draft with the distance-only session.
  const paused = !gpxEnabled && last?.plan.course.source === 'gpx'
  const draftKey: DraftKey = paused ? 'distance' : 'current'
  const current = paused ? await get<StoredWorkspace>(draftKey, draft) : last
  const saved = snapshots
    .filter((item) => gpxEnabled || item.course.source !== 'gpx')
    .map(({ id, savedAt, ...plan }) => ({ ...restorePlan(plan), id, savedAt }))
    .sort((a, b) => b.savedAt - a.savedAt)

  return { draftKey, workspace: current ? restoreWorkspace(current) : initial, saved }
}

export function writeDraft(key: DraftKey, workspace: Workspace) {
  return set(key, workspace, draft)
}

export function writeSnapshot(item: SavedPlan) {
  return set(item.id, item, plans)
}

export function deleteSnapshot(id: string) {
  return del(id, plans)
}
