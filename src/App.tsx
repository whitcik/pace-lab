import { gpxEnabled } from './features'
import { useEffect, useMemo, useState } from 'react'
import { Check } from 'lucide-react'
import { Treadmill } from './features/planner/Treadmill'
import { SiteHeader, PlanTitle } from './features/planner/PlannerHeader'
import { Button } from './components/Button'
import { Dialog } from './components/Dialog'
import { defaultInterval, splitIntervals, type Plan, type Unit } from './domain/model'
import { newDistancePlan, resizePlan } from './domain/distance'
import { calculateSplits, targetError } from './domain/pacing'
import { DistancePicker } from './features/planner/DistancePicker'
import { CoursePanel } from './features/course/CoursePanel'
import { RaceControls } from './features/planner/RaceControls'
import { NameDialog, ImportDialog, Library } from './features/plans/PlanDialogs'
import { usePlans } from './features/plans/usePlans'
import { Splits } from './features/splits/Splits'
import { PaceBand } from './features/splits/PaceBand'

type Modal = 'save' | 'rename' | 'library' | 'import' | 'band' | 'settings'
interface Confirmation {
  title: string
  description: string
  accept: string
  action: () => void
}

export default function App() {
  const [treadmill, setTreadmill] = useState(location.hash === '#treadmill')
  useEffect(() => {
    function navigate() {
      setTreadmill(location.hash === '#treadmill')
    }
    window.addEventListener('hashchange', navigate)
    return () => window.removeEventListener('hashchange', navigate)
  }, [])
  const { workspace, ready, saved, issue, update, open, save, remove, setOnline } = usePlans()
  const { plan, id, dirty, online } = workspace
  const { course, unit } = plan
  const [modal, setModal] = useState<Modal>()
  const [confirmation, setConfirmation] = useState<Confirmation>()
  const [comparing, setComparing] = useState(false)
  const [cursor, setCursor] = useState<number | null>(null)
  const [notice, setNotice] = useState('')
  const [revision, setRevision] = useState(0)
  const splits = useMemo(() => calculateSplits(plan), [plan])
  useEffect(() => {
    if (!notice) return
    const handle = setTimeout(() => setNotice(''), 3000)
    return () => clearTimeout(handle)
  }, [notice])

  function close() {
    setModal(undefined)
    setConfirmation(undefined)
  }
  function show(next: Modal) {
    setModal(next)
    setCursor(null)
  }
  function load(next: Plan, nextId?: string, map = online) {
    function action() {
      if (treadmill) location.hash = 'planner'
      setComparing(false)
      open(next, nextId, map)
      setCursor(null)
      setRevision((n) => n + 1)
      close()
    }
    if (dirty)
      setConfirmation({
        title: 'Replace current draft?',
        description:
          'Your current unsaved changes will be lost. Saved plans will stay in My plans.',
        accept: 'Replace draft',
        action,
      })
    else action()
  }
  function change(patch: Partial<Plan>) {
    const next = { ...plan, ...patch }
    const issue = targetError(next)
    if (issue) return issue
    try {
      calculateSplits(next)
    } catch (e) {
      return e instanceof Error ? e.message : 'Check your split times.'
    }
    update(next)
  }
  function changeSplits(next: Plan, description: string) {
    function action() {
      update(next)
      setCursor(null)
      close()
    }
    if (Object.keys(plan.overrides).length)
      setConfirmation({
        title: 'Reset custom paces?',
        description,
        accept: 'Reset and continue',
        action,
      })
    else action()
  }
  function changeInterval(interval: number, unit: Unit) {
    if (interval === plan.interval && unit === plan.unit) return
    const choices = splitIntervals({ course, unit })
    const nextInterval = choices.includes(interval) ? interval : defaultInterval(course, unit)
    changeSplits(
      { ...plan, interval: nextInterval, unit, overrides: {} },
      'Changing the split length or unit clears manual paces. Your finish time stays the same.',
    )
  }
  function changeDistance(km: number) {
    if (km === course.distance) return
    changeSplits(
      resizePlan(plan, km),
      'Changing distance clears manual paces and adjusts the target time to keep your average pace.',
    )
  }
  function newPlan() {
    load(newDistancePlan(unit))
  }

  if (!ready)
    return (
      <div className="loading" role="status">
        Opening PaceLab…
      </div>
    )
  return (
    <>
      <div className="app-shell">
        <a className="skip" href={treadmill ? '#treadmill' : '#planner'}>
          Skip to {treadmill ? 'treadmill' : 'planner'}
        </a>
        <SiteHeader
          treadmill={treadmill}
          show={show}
          hasRoute={course.source === 'gpx'}
          onNew={newPlan}
        />
        {treadmill ? (
          <Treadmill />
        ) : (
          <main className="wrap" id="planner">
            {issue && (
              <p role="alert" className="error">
                {issue}
              </p>
            )}
            <PlanTitle plan={plan} show={show} changed={Boolean(id && dirty)} />
            <div className="dashboard" key={revision}>
              {course.source === 'distance' && (
                <DistancePicker km={course.distance} unit={unit} onDistance={changeDistance} />
              )}
              <RaceControls
                key={course.distance + unit}
                plan={plan}
                onTarget={(seconds) =>
                  seconds !== plan.target ? change({ target: seconds }) : undefined
                }
                onStrategy={(strategy) => change({ strategy })}
                onPercent={(splitPercent) => change({ splitPercent })}
                comparing={comparing}
                onCompare={() => setComparing(!comparing)}
              />
              <CoursePanel
                comparing={comparing}
                onCloseCompare={() => {
                  setComparing(false)
                  document.getElementById('compare-trigger')?.focus()
                }}
                onApply={change}
                plan={plan}
                splits={splits}
                online={online}
                highlighted={cursor}
              />
            </div>
            <Splits
              plan={plan}
              splits={splits}
              onInterval={(n) => changeInterval(n, unit)}
              onOverrides={(overrides) => change({ overrides })}
              onCursor={setCursor}
            />
            {gpxEnabled && (
              <footer>
                {course.source === 'distance'
                  ? 'Import a GPX with elevation to plan for climbs and descents.'
                  : 'Distances and terrain adjustments are estimates based on your GPX.'}
              </footer>
            )}
          </main>
        )}
      </div>
      {notice && (
        <div className="toast" role="status">
          <Check />
          {notice}
        </div>
      )}
      {confirmation ? (
        <Dialog title={confirmation.title} onClose={() => setConfirmation(undefined)}>
          <p>{confirmation.description}</p>
          <div className="actions">
            <Button onClick={() => setConfirmation(undefined)}>Cancel</Button>
            <Button variant="primary" onClick={confirmation.action}>
              {confirmation.accept}
            </Button>
          </div>
        </Dialog>
      ) : (
        <>
          {(modal === 'save' || modal === 'rename') && (
            <NameDialog
              name={plan.name}
              mode={modal === 'rename' ? 'rename' : id ? 'update' : 'save'}
              onClose={close}
              onSave={async (name, copy) => {
                if (modal === 'rename') update({ ...plan, name })
                else {
                  await save(name, copy)
                  setNotice('Plan saved to My plans')
                }
                close()
              }}
            />
          )}
          {modal === 'library' && (
            <Library
              plans={saved}
              onOpen={load}
              onNew={newPlan}
              onClose={close}
              onDelete={remove}
            />
          )}
          {gpxEnabled && modal === 'import' && (
            <ImportDialog
              unit={unit}
              online={online}
              onImport={(plan, map) => load(plan, undefined, map)}
              onClose={close}
            />
          )}
          {modal === 'band' && <PaceBand plan={plan} splits={splits} onClose={close} />}
          {modal === 'settings' && (
            <Dialog title="Settings" onClose={close}>
              <h3>Distance and pace</h3>
              <div className="view-options unit-settings">
                {(['km', 'mi'] as const).map((u) => (
                  <button
                    key={u}
                    aria-pressed={unit === u}
                    onClick={() => changeInterval(plan.interval, u)}
                  >
                    {u === 'km' ? 'Kilometers' : 'Miles'}
                  </button>
                ))}
              </div>
              <p className="note">
                {gpxEnabled && 'Elevation is shown in meters. '}Changing units resets custom split
                paces.
              </p>
              {gpxEnabled && (
                <>
                  <label className="checkbox">
                    <input
                      type="checkbox"
                      checked={online}
                      onChange={(e) => setOnline(e.target.checked)}
                    />
                    Online street map for imported routes
                  </label>
                  <p className="note">OpenStreetMap receives requests for the visible map area.</p>
                </>
              )}
              <div className="actions">
                <Button variant="primary" onClick={close}>
                  Done
                </Button>
              </div>
            </Dialog>
          )}
        </>
      )}
    </>
  )
}
