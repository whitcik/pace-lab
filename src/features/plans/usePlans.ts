import { gpxEnabled } from '../../features'
import { useEffect, useState } from 'react'
import { createStore, del, get, set, values } from 'idb-keyval'
import { defaultSplitPercent, type GpxCourse, type Plan, type SavedPlan } from '../../domain/model'
import { distanceCourse, newDistancePlan } from '../../domain/distance'

interface Workspace {
  plan: Plan
  id?: string
  dirty: boolean
  online: boolean
}
const initial: Workspace = { plan: newDistancePlan(), dirty: false, online: false }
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

export function usePlans() {
  const [draftKey, setDraftKey] = useState('current')
  const [workspace, setWorkspace] = useState(initial)
  const [saved, setSaved] = useState<SavedPlan[]>([])
  const [ready, setReady] = useState(false)
  const [issue, setIssue] = useState('')
  useEffect(() => {
    let active = true
    async function restore() {
      try {
        const [last, list] = await Promise.all([
          get<StoredWorkspace>('current', draft),
          values<StoredSnapshot>(plans),
        ])
        // Keep a paused GPX draft intact while distance planning continues.
        const paused = !gpxEnabled && last?.plan.course.source === 'gpx'
        const current = paused ? await get<StoredWorkspace>('distance', draft) : last
        if (!active) return
        setDraftKey(paused ? 'distance' : 'current')
        setSaved(
          list
            .filter((item) => gpxEnabled || item.course.source !== 'gpx')
            .map((item) => ({ ...item, ...restorePlan(item) }))
            .sort((a, b) => b.savedAt - a.savedAt),
        )
        if (current) setWorkspace(restoreWorkspace(current))
      } catch {
        if (active) setIssue('Local storage is unavailable. You can still plan and export splits.')
      } finally {
        if (active) setReady(true)
      }
    }
    void restore()
    return () => {
      active = false
    }
  }, [])
  useEffect(() => {
    async function storeDraft() {
      try {
        await set(draftKey, workspace, draft)
      } catch {
        setIssue('Could not store the current draft. Check browser storage.')
      }
    }
    if (ready && !issue) void storeDraft()
  }, [draftKey, workspace, ready, issue])
  function update(plan: Plan) {
    setWorkspace((current) => ({ ...current, plan, dirty: true }))
  }
  function open(plan: Plan, id?: string, online = workspace.online) {
    setWorkspace({ plan, id, dirty: !id && plan.course.source === 'gpx', online })
  }
  async function save(name: string, copy: boolean) {
    const id = (!copy && workspace.id) || crypto.randomUUID()
    const plan = { ...workspace.plan, name }
    const item = { ...plan, id, savedAt: Date.now() }
    await set(id, item, plans)
    setSaved((list) => [item, ...list.filter((p) => p.id !== id)])
    setIssue('')
    open(plan, id)
  }
  async function remove(id: string) {
    await del(id, plans)
    setSaved((list) => list.filter((p) => p.id !== id))
    if (workspace.id === id) setWorkspace({ ...workspace, id: undefined, dirty: true })
  }
  return {
    workspace,
    ready,
    saved,
    issue,
    update,
    open,
    save,
    remove,
    setOnline: (online: boolean) => setWorkspace((current) => ({ ...current, online })),
  }
}
