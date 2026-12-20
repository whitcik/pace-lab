import { useEffect, useState } from 'react'
import { FolderOpen, Trash2 } from 'lucide-react'
import { Button, IconButton } from '../../components/Button'
import { Dialog } from '../../components/Dialog'
import { clock } from '../../domain/format'
import {
  displayDistance,
  isProgressive,
  strategies,
  type Plan,
  type SavedPlan,
} from '../../domain/model'
import { gpxEnabled } from '../../features'
import { readLegacyDrafts, readPlans } from './storage'

interface LibraryProps {
  onClose: () => void
  onRecover: (plan: Plan) => void
  onNew: () => void
  onOpen: (plan: SavedPlan) => void
  onDelete: (id: string) => Promise<void>
}

export function Library({ onRecover, onClose, onOpen, onNew, onDelete }: LibraryProps) {
  const [plans, setPlans] = useState<SavedPlan[]>([])
  const [drafts, setDrafts] = useState<Plan[]>([])
  const [loading, setLoading] = useState(true)
  const [issue, setIssue] = useState(false)
  useEffect(() => {
    readPlans()
      .then(setPlans, () => setIssue(true))
      .finally(() => setLoading(false))
    readLegacyDrafts().then(setDrafts, () => setIssue(true))
  }, [])

  const [deletion, setDeletion] = useState<{ id: string; error?: string }>()
  const toDelete = plans.find((plan) => plan.id === deletion?.id)
  const error = deletion?.error
  if (toDelete)
    return (
      <Dialog title="Delete plan?" onClose={() => setDeletion(undefined)}>
        <p>Remove “{toDelete.name}” from this browser? This cannot be undone.</p>
        {error && (
          <p className="error" role="alert">
            {error}
          </p>
        )}
        <div className="actions">
          <Button onClick={() => setDeletion(undefined)}>Cancel</Button>
          <Button
            variant="danger"
            onClick={() =>
              onDelete(toDelete.id)
                .then(() => {
                  setPlans((items) => items.filter((item) => item.id !== toDelete.id))
                  setDeletion(undefined)
                })
                .catch(() =>
                  setDeletion({ id: toDelete.id, error: 'Could not delete the plan. Try again.' }),
                )
            }
          >
            Delete plan
          </Button>
        </div>
      </Dialog>
    )
  return (
    <Dialog title="My plans" onClose={onClose}>
      {issue && <p role="alert">Could not read all plans from this browser.</p>}
      {drafts.map((plan, index) => (
        <Button key={index} onClick={() => onRecover(plan)}>
          Recover old draft: {plan.name}
        </Button>
      ))}
      {loading ? (
        <p>Loading plans…</p>
      ) : plans.length > 0 ? (
        <p>Saved in this browser. Open a plan to edit it or save a copy.</p>
      ) : (
        !issue && (
          <div className="empty">
            <FolderOpen />
            <h3>No saved plans yet</h3>
            <p>Use Save plan in the planner to keep a race here.</p>
          </div>
        )
      )}
      <ul className="plan-list">
        {plans.map((plan) => (
          <li key={plan.id}>
            <button onClick={() => onOpen(plan)}>
              <strong>{plan.name}</strong>
              <span>
                {displayDistance(plan).toFixed(2)} {plan.unit} · {clock(plan.target)} ·{' '}
                {strategies[plan.strategy].name}
                {isProgressive(plan.strategy) && ' ±' + plan.splitPercent + '%'}
              </span>
            </button>
            <IconButton
              variant="quiet"
              aria-label={'Delete ' + plan.name}
              onClick={() => setDeletion({ id: plan.id })}
            >
              <Trash2 />
            </IconButton>
          </li>
        ))}
      </ul>
      <div className="actions">
        <Button variant="link" className="push-left" onClick={onNew}>
          {gpxEnabled ? 'New plan without GPX' : 'New plan'}
        </Button>
        <Button onClick={onClose}>Close</Button>
      </div>
    </Dialog>
  )
}
