import { useMemo, useState } from 'react'
import { changeSplitLength, newDistancePlan, resizePlan } from '../domain/distance'
import { hasOverrides, type PacingEdit, type Plan, type Unit } from '../domain/model'
import { calculateSplits, pacingError } from '../domain/pacing'
import type { OpenPlan, Plans } from '../features/plans/usePlans'
import type { Page } from './navigation'

export type DialogName = 'save' | 'rename' | 'library' | 'import' | 'band' | 'settings'
interface Confirmation {
  title: string
  description: string
  accept: string
  action: () => void
  returnTo?: DialogName
}

interface View {
  revision: number
  comparing: boolean
  highlighted: number | null
  dialog?: DialogName | Confirmation
}

const initialView: View = { revision: 0, comparing: false, highlighted: null }

export function usePlanner({ workspace, open, update }: Plans, page: Page) {
  const { plan, dirty } = workspace
  const [view, setView] = useState(initialView)
  const splits = useMemo(() => calculateSplits(plan), [plan])

  function show(dialog?: DialogName) {
    setView((current) => ({ ...current, dialog, highlighted: null }))
  }

  function confirm(request: Omit<Confirmation, 'returnTo'>) {
    const returnTo = typeof view.dialog === 'string' ? view.dialog : undefined
    setView({ ...view, dialog: { ...request, returnTo } })
  }

  function load(next: OpenPlan) {
    function action() {
      if (page === 'treadmill') location.hash = 'planner'
      open(next)
      // A new draft also resets transient inputs, profile and comparison state.
      setView({ ...initialView, revision: view.revision + 1 })
    }
    if (!dirty) return action()
    confirm({
      title: 'Replace current draft?',
      description: 'Your current unsaved changes will be lost. Saved plans will stay in My plans.',
      accept: 'Replace draft',
      action,
    })
  }

  function edit(patch: PacingEdit) {
    const next = { ...plan, ...patch }
    const error = pacingError(next)
    if (error) return error
    update(next)
  }

  function replaceSplits(next: Plan, description: string) {
    function action() {
      update(next)
      show()
    }
    if (!hasOverrides(plan)) return action()
    confirm({ title: 'Reset custom paces?', description, accept: 'Reset and continue', action })
  }

  function changeInterval(interval: number, unit: Unit) {
    if (interval === plan.interval && unit === plan.unit) return
    replaceSplits(
      changeSplitLength(plan, interval, unit),
      'Changing the split length or unit clears manual paces. Your finish time stays the same.',
    )
  }

  function changeDistance(km: number) {
    if (km === plan.course.distance) return
    replaceSplits(
      resizePlan(plan, km),
      'Changing distance clears manual paces and adjusts the target time to keep your average pace.',
    )
  }

  return {
    view,
    splits,
    show,
    load,
    edit,
    changeInterval,
    changeDistance,
    newPlan: () => load({ plan: newDistancePlan(plan.unit) }),
    setComparing: (comparing: boolean) => setView((current) => ({ ...current, comparing })),
    highlight: (highlighted: number | null) => setView((current) => ({ ...current, highlighted })),
  }
}

export type Planner = ReturnType<typeof usePlanner>
