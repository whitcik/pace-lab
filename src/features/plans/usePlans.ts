import { useEffect, useState } from 'react'
import type { Plan, SavedPlan } from '../../domain/model'
import {
  deleteSnapshot,
  initial,
  readPlans,
  writeDraft,
  writeSnapshot,
  type DraftKey,
  type Workspace,
} from './storage'

export interface OpenPlan {
  plan: Plan
  id?: string
  online?: boolean
}

interface Session {
  workspace: Workspace
  saved: SavedPlan[]
  draftKey?: DraftKey
  issue?: string
}

export function usePlans() {
  const [session, setSession] = useState<Session>()

  useEffect(() => {
    let active = true
    readPlans().then(
      (data) => {
        if (active) setSession(data)
      },
      () => {
        // Without a successful read there is no safe draft key to write to.
        if (active)
          setSession({
            workspace: initial,
            saved: [],
            issue: 'Local storage is unavailable. You can still plan and export splits.',
          })
      },
    )
    return () => {
      active = false
    }
  }, [])

  const { workspace, draftKey, issue } = session ?? {}
  useEffect(() => {
    if (!workspace || !draftKey || issue) return
    writeDraft(draftKey, workspace).catch(() => {
      setSession(
        (current) =>
          current && {
            ...current,
            issue: 'Could not store the current draft. Check browser storage.',
          },
      )
    })
  }, [draftKey, workspace, issue])

  if (!session) return null
  const { plan, id, online } = session.workspace

  function updateSession(change: (current: Session) => Session) {
    setSession((current) => current && change(current))
  }

  function editWorkspace(patch: Partial<Workspace>) {
    updateSession((current) => ({ ...current, workspace: { ...current.workspace, ...patch } }))
  }

  function open({ plan, id, online: map = online }: OpenPlan) {
    editWorkspace({ plan, id, dirty: !id && plan.course.source === 'gpx', online: map })
  }

  async function save(name: string, copy: boolean) {
    const key = (!copy && id) || crypto.randomUUID()
    const next = { ...plan, name }
    const item = { ...next, id: key, savedAt: Date.now() }
    await writeSnapshot(item)
    updateSession((current) => ({
      ...current,
      saved: [item, ...current.saved.filter((p) => p.id !== key)],
      workspace: { ...current.workspace, plan: next, id: key, dirty: false },
      issue: current.draftKey ? undefined : current.issue,
    }))
  }

  async function remove(id: string) {
    await deleteSnapshot(id)
    updateSession((current) => ({
      ...current,
      saved: current.saved.filter((p) => p.id !== id),
      workspace:
        current.workspace.id === id
          ? { ...current.workspace, id: undefined, dirty: true }
          : current.workspace,
    }))
  }

  return {
    workspace: session.workspace,
    saved: session.saved,
    issue,
    open,
    save,
    remove,
    update: (plan: Plan) => editWorkspace({ plan, dirty: true }),
    setOnline: (online: boolean) => editWorkspace({ online }),
  }
}

export type Plans = NonNullable<ReturnType<typeof usePlans>>
