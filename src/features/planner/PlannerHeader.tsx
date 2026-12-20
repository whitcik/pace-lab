import { gpxEnabled } from '../../features'
import {
  Bookmark,
  FolderOpen,
  ListOrdered,
  Timer,
  Mountain,
  Pencil,
  Printer,
  Route,
  Ruler,
  Settings2,
  TrendingDown,
  TrendingUp,
  Upload,
} from 'lucide-react'
import { Button, IconButton } from '../../components/Button'
import { displayDistance, type Plan } from '../../domain/model'

interface ToolbarProps {
  hasRoute: boolean
  onNew: () => void
  show: (dialog: 'import' | 'settings') => void
}

export function PlannerToolbar({ hasRoute, onNew, show }: ToolbarProps) {
  return (
    <div className="toolbar">
      {gpxEnabled && (
        <>
          <div className="view-options plan-mode" role="group" aria-label="Course source">
            <button aria-pressed={!hasRoute} onClick={() => hasRoute && onNew()}>
              <Ruler /> No GPX
            </button>
            <button aria-pressed={hasRoute} onClick={() => show('import')}>
              <Upload /> Import GPX
            </button>
          </div>
          <span className="divider" />
        </>
      )}
      <IconButton
        variant="quiet"
        aria-label="Settings"
        title="Settings"
        onClick={() => show('settings')}
      >
        <Settings2 />
      </IconButton>
    </div>
  )
}

interface TitleProps {
  plan: Plan
  changed: boolean
  show: (dialog: 'rename' | 'band' | 'save' | 'library') => void
}

export function PlanTitle({ plan, changed, show }: TitleProps) {
  const { course, unit } = plan
  const distance = displayDistance(plan)
  return (
    <div className="plan-title">
      <div className="plan-name">
        <div className="title-line">
          <h1>{plan.name}</h1>
          <IconButton variant="quiet" aria-label="Rename plan" onClick={() => show('rename')}>
            <Pencil />
          </IconButton>
        </div>
        <Button
          className="my-plans"
          variant="quiet"
          aria-haspopup="dialog"
          onClick={() => show('library')}
        >
          <FolderOpen /> My plans
        </Button>
        <p className="planner-beta">
          <strong>Beta</strong> Planner features may change.
        </p>
        {course.source === 'gpx' && (
          <div className="stats">
            <span>
              <Route />
              {distance.toFixed(2)} {unit}
            </span>
            {course.hasElevation ? (
              <>
                <span>
                  <TrendingUp />
                  {Math.round(course.gain)} m gain
                </span>
                <span>
                  <TrendingDown />
                  {Math.round(course.loss)} m loss
                </span>
              </>
            ) : (
              <span>
                <Mountain />
                No elevation data
              </span>
            )}
          </div>
        )}
      </div>
      <div className="title-actions">
        <a className="button quiet jump" href="#planner">
          <Timer />
          Plan
        </a>
        <a className="button quiet jump" href="#split-heading">
          <ListOrdered />
          Splits
        </a>
        <Button onClick={() => show('band')}>
          <Printer />
          Pace band
        </Button>
        <Button variant="primary" onClick={() => show('save')}>
          <Bookmark />
          {changed ? 'Save changes' : 'Save plan'}
        </Button>
      </div>
    </div>
  )
}
