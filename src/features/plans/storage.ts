import { createStore, del, getMany, set, values } from 'idb-keyval'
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

// Earlier releases autosaved under two keys when a GPX draft was paused.
// Offer those drafts for manual recovery without modifying either record.
export async function readLegacyDrafts() {
  if (indexedDB.databases) {
    const databases = await indexedDB.databases()
    if (!databases.some((db) => db.name === 'pacelab-workspace-v1')) return []
  }
  const drafts = await getMany<StoredWorkspace>(['current', 'distance'], draft)
  return drafts.flatMap((item) =>
    item?.dirty && (gpxEnabled || item.plan.course.source !== 'gpx')
      ? [restorePlan(item.plan)]
      : [],
  )
}

export async function readPlans() {
  const snapshots = await values<StoredSnapshot>(plans)
  return snapshots
    .filter((item) => gpxEnabled || item.course.source !== 'gpx')
    .map(({ id, savedAt, ...plan }) => ({ ...restorePlan(plan), id, savedAt }))
    .sort((a, b) => b.savedAt - a.savedAt)
}

export function writeSnapshot(item: SavedPlan) {
  return set(item.id, item, plans)
}

export function deleteSnapshot(id: string) {
  return del(id, plans)
}
