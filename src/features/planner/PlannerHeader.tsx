import { gpxEnabled } from '../../features'
import {
  Bookmark,
  Gauge,
  FolderOpen,
  Map,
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
import { Button } from '../../components/Button'
import { unitLength, type Plan } from '../../domain/model'

interface Props {
  plan: Plan
  changed: boolean
  show: (dialog: 'library' | 'import' | 'settings' | 'rename' | 'band' | 'save') => void
}

export function SiteHeader({
  show,
  hasRoute,
  treadmill,
  onNew,
}: Pick<Props, 'show'> & { treadmill: boolean; hasRoute: boolean; onNew: () => void }) {
  return (
    <header className="site-header">
      <div className="wrap header-inner">
        <a href="./" className="brand" aria-label="PaceLab home">
          <img src={import.meta.env.BASE_URL + 'mark.svg'} alt="" />
          <span>PaceLab</span>
        </a>
        <nav aria-label="Main navigation">
          <button
            aria-current={!treadmill ? 'page' : undefined}
            onClick={() => {
              location.hash = 'planner'
              window.scrollTo({ top: 0 })
            }}
          >
            <Map /> Planner
          </button>
          <button
            aria-current={treadmill ? 'page' : undefined}
            onClick={() => {
              location.hash = 'treadmill'
              window.scrollTo({ top: 0 })
            }}
          >
            <Gauge /> Treadmill
          </button>
          <button onClick={() => show('library')}>
            <FolderOpen /> <span>My plans</span>
          </button>
        </nav>
        {!treadmill && (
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
            <Button
              variant="quiet"
              iconOnly
              aria-label="Settings"
              title="Settings"
              onClick={() => show('settings')}
            >
              <Settings2 />
            </Button>
          </div>
        )}
      </div>
    </header>
  )
}

export function PlanTitle({ plan, changed, show }: Props) {
  const { course, unit } = plan
  const distance = course.distance / unitLength(unit)
  return (
    <div className="plan-title">
      <div className="plan-name">
        <div className="title-line">
          <h1>{plan.name}</h1>
          <Button iconOnly variant="quiet" aria-label="Rename plan" onClick={() => show('rename')}>
            <Pencil />
          </Button>
        </div>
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
