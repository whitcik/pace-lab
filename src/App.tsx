import { InstallApp } from './app/InstallApp'
import { usePage, type Page } from './app/navigation'
import { PlannerDialogs } from './app/PlannerDialogs'
import { SiteHeader } from './app/SiteHeader'
import { usePlanner } from './app/usePlanner'
import { gpxEnabled } from './features'
import { CoursePanel } from './features/course/CoursePanel'
import { DistancePicker } from './features/planner/DistancePicker'
import { PlannerToolbar, PlanTitle } from './features/planner/PlannerHeader'
import { RaceControls } from './features/planner/RaceControls'
import { usePlans, type Plans } from './features/plans/usePlans'
import { Splits } from './features/splits/Splits'
import { Treadmill } from './features/treadmill/Treadmill'

export default function App() {
  const page = usePage()
  const plans = usePlans()

  if (!plans)
    return (
      <div className="loading" role="status">
        Opening PaceLab…
      </div>
    )
  return <Workspace page={page} plans={plans} />
}

function Workspace({ page, plans }: { page: Page; plans: Plans }) {
  const planner = usePlanner(plans, page)
  const { show, view, splits, edit, setComparing } = planner
  const { plan, id, dirty, online } = plans.workspace
  const { course, unit } = plan

  function closeComparison() {
    setComparing(false)
    document.getElementById('compare-trigger')?.focus()
  }

  return (
    <>
      <div className="app-shell">
        <a className="skip" href={'#' + page}>
          Skip to {page}
        </a>
        <SiteHeader page={page}>
          {page === 'treadmill' ? (
            <InstallApp />
          ) : (
            <PlannerToolbar
              show={show}
              hasRoute={course.source === 'gpx'}
              onNew={planner.newPlan}
            />
          )}
        </SiteHeader>
        {page === 'treadmill' ? (
          <Treadmill />
        ) : (
          <main className="wrap" id="planner">
            {plans.issue && (
              <p role="alert" className="error">
                {plans.issue}
              </p>
            )}
            <PlanTitle plan={plan} show={show} changed={Boolean(id && dirty)} />
            <div className="dashboard" key={view.revision}>
              {course.source === 'distance' && (
                <DistancePicker
                  km={course.distance}
                  unit={unit}
                  onDistance={planner.changeDistance}
                />
              )}
              <RaceControls
                key={course.distance + unit}
                plan={plan}
                onEdit={edit}
                comparing={view.comparing}
                onCompare={() => setComparing(!view.comparing)}
              />
              <CoursePanel
                plan={plan}
                splits={splits}
                online={online}
                highlighted={view.highlighted}
                comparison={
                  view.comparing ? { onClose: closeComparison, onApply: edit } : undefined
                }
              />
            </div>
            <Splits
              plan={plan}
              splits={splits}
              onInterval={(n) => planner.changeInterval(n, unit)}
              onOverrides={(overrides) => edit({ overrides })}
              onCursor={planner.highlight}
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
      <PlannerDialogs plans={plans} planner={planner} />
    </>
  )
}
