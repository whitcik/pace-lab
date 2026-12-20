import { useState } from 'react'
import type { Plan } from '../../domain/model'
import { deleteSnapshot, initial, writeSnapshot, type Workspace } from './storage'

export interface OpenPlan {
  plan: Plan
  id?: string
  online?: boolean
  dirty?: boolean
}

export function usePlans() {
  const [workspace, setWorkspace] = useState(initial)
  const { plan, id, online } = workspace

  function editWorkspace(patch: Partial<Workspace>) {
    setWorkspace((current) => ({ ...current, ...patch }))
  }

  function open({
    plan,
    id,
    online: map = online,
    dirty = !id && plan.course.source === 'gpx',
  }: OpenPlan) {
    setWorkspace({ plan, id, dirty, online: map })
  }

  async function save(name: string, copy: boolean) {
    const key = (!copy && id) || crypto.randomUUID()
    const next = { ...plan, name }
    await writeSnapshot({ ...next, id: key, savedAt: Date.now() })
    editWorkspace({ plan: next, id: key, dirty: false })
  }

  async function remove(key: string) {
    await deleteSnapshot(key)
    if (id === key) editWorkspace({ id: undefined, dirty: true })
  }

  return {
    workspace,
    open,
    save,
    remove,
    update: (plan: Plan) => editWorkspace({ plan, dirty: true }),
    setOnline: (online: boolean) => editWorkspace({ online }),
  }
}

export type Plans = ReturnType<typeof usePlans>
