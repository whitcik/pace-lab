import { useEffect, useState } from 'react'
import { Check } from 'lucide-react'
import { Button } from '../components/Button'
import { Dialog } from '../components/Dialog'
import { gpxEnabled } from '../features'
import { SettingsDialog } from '../features/planner/SettingsDialog'
import { ImportDialog } from '../features/plans/ImportDialog'
import { Library } from '../features/plans/Library'
import { NameDialog } from '../features/plans/NameDialog'
import type { Plans } from '../features/plans/usePlans'
import { PaceBand } from '../features/splits/PaceBand'
import type { Planner } from './usePlanner'

interface Props {
  plans: Plans
  planner: Planner
}

export function PlannerDialogs({ plans, planner }: Props) {
  const [notice, setNotice] = useState('')
  useEffect(() => {
    if (!notice) return
    const handle = setTimeout(() => setNotice(''), 3000)
    return () => clearTimeout(handle)
  }, [notice])
  return (
    <>
      {notice && (
        <div className="toast" role="status">
          <Check />
          {notice}
        </div>
      )}
      <ActiveDialog
        plans={plans}
        planner={planner}
        onSaved={() => setNotice('Plan saved to My plans')}
      />
    </>
  )
}

function ActiveDialog({ plans, planner, onSaved }: Props & { onSaved: () => void }) {
  const {
    workspace: { plan, id, online },
    save,
    update,
    remove,
    setOnline,
  } = plans
  const {
    view: { dialog },
    show,
    load,
    newPlan,
    splits,
    changeInterval,
  } = planner
  const close = () => show()
  if (!dialog) return null
  if (typeof dialog !== 'string') {
    const cancel = () => show(dialog.returnTo)
    return (
      <Dialog title={dialog.title} onClose={cancel}>
        <p>{dialog.description}</p>
        <div className="actions">
          <Button onClick={cancel}>Cancel</Button>
          <Button variant="primary" onClick={dialog.action}>
            {dialog.accept}
          </Button>
        </div>
      </Dialog>
    )
  }
  switch (dialog) {
    case 'save':
    case 'rename':
      return (
        <NameDialog
          name={plan.name}
          mode={dialog === 'rename' ? 'rename' : id ? 'update' : 'save'}
          onClose={close}
          onSave={async (name, copy) => {
            if (dialog === 'rename') update({ ...plan, name })
            else {
              await save(name, copy)
              onSaved()
            }
            close()
          }}
        />
      )
    case 'library':
      return (
        <Library
          onOpen={(plan) => load({ plan, id: plan.id })}
          onRecover={(plan) => load({ plan, dirty: true })}
          onNew={newPlan}
          onClose={close}
          onDelete={remove}
        />
      )
    case 'import':
      return (
        gpxEnabled && (
          <ImportDialog
            unit={plan.unit}
            online={online}
            onImport={(plan, online) => load({ plan, online })}
            onClose={close}
          />
        )
      )
    case 'band':
      return <PaceBand plan={plan} splits={splits} onClose={close} />
    case 'settings':
      return (
        <SettingsDialog
          unit={plan.unit}
          online={online}
          onUnit={(unit) => changeInterval(plan.interval, unit)}
          onOnline={setOnline}
          onClose={close}
        />
      )
  }
}
