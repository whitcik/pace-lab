import { useId, useMemo, useState } from 'react'
import { Activity, Mountain, TrendingUp } from 'lucide-react'
import { gradeAt, pointAt } from '../../domain/course'
import { paceText, signed } from '../../domain/format'
import { unitLength, type Course, type Unit } from '../../domain/model'
import { paceAt, type Split } from '../../domain/pacing'

const views = { Elevation: Mountain, Grade: TrendingUp, Pace: Activity }
type View = keyof typeof views
interface Props {
  course: Course
  unit: Unit
  splits: Split[]
  cursor: number | null
  onCursor: (km: number | null) => void
}

function tickInterval(range: number, count: number) {
  const scale = 10 ** Math.floor(Math.log10(range / count))
  return [1, 2, 2.5, 5, 10].find((n) => n * scale >= range / count)! * scale
}
function series(view: View, course: Course, splits: Split[]) {
  const pace = view === 'Pace' || course.source === 'distance'
  const values = pace
    ? splits.map((s) => s.pace)
    : Array.from({ length: 601 }, (_, i) => {
        const km = (course.distance * i) / 600
        return view === 'Grade' ? gradeAt(course, km) : pointAt(course.points, km).elevation
      })
  const min = Math.min(...values),
    max = Math.max(...values)
  const padding = pace ? Math.max(10, Math.round((max - min) * 0.1)) : 0
  const tick = tickInterval(max - min + 2 * padding || 3, 4)
  const step = view === 'Grade' ? Math.max(0.1, tick) : Math.ceil(tick)
  const low = pace
    ? Math.max(0, Math.floor((min - padding) / step) * step)
    : Math.floor(min / step) * step - (max === min ? step : 0)
  const high = Math.ceil((max + padding) / step) * step + (!pace && max === min ? step : 0)
  const y = (value: number) => 100 - (100 * (value - low)) / (high - low)
  const ticks = Array.from(
    { length: Math.round((high - low) / step) + 1 },
    (_, i) => low + i * step,
  )
  // Draw each pace over its actual distance, including short final splits.
  let path = '',
    fill = ''
  if (pace) {
    const gap = Math.min(3, 60 / splits.length)
    for (const s of splits) {
      const start = (s.start / course.distance) * 600
      const end = (s.end / course.distance) * 600
      const left = start + Math.min(gap, (end - start) / 5)
      const bar = 'M' + left + ' ' + y(s.pace) + 'H' + end
      path += bar
      fill += bar + 'V100H' + left + 'Z'
    }
  } else {
    path = values.map((v, i) => (i ? 'L' : 'M') + i + ' ' + y(v).toFixed(2)).join('')
    fill = path + 'L600 100H0Z'
  }
  return { values, min, max, low, high, ticks, path, fill, y }
}

export function Profile({ course, unit, splits, cursor, onCursor }: Props) {
  const [view, setView] = useState<View>(course.hasElevation ? 'Elevation' : 'Pace')
  const id = useId()
  const { min, max, ticks, path, fill, y, values, low, high } = useMemo(
    () => series(view, course, splits),
    [view, course, splits],
  )
  const distance = course.distance / unitLength(unit)
  const interval = tickInterval(distance, 9)
  const labels = Array.from({ length: Math.floor(distance / interval) + 1 }, (_, i) => i * interval)
  function format(v: number, axis = false) {
    if (view === 'Pace') return paceText(v) + (axis ? '' : ' /' + unit)
    if (view === 'Grade') return signed(v, 1) + '%'
    return Math.round(v) + ' m'
  }
  const position = Math.min(1, (cursor ?? 0) / course.distance)
  const current = view === 'Pace' ? paceAt(splits, cursor ?? 0) : values[Math.round(position * 600)]
  return (
    <section className="profile" aria-label="Course profile">
      <div className="profile-heading">
        {course.source === 'distance' ? (
          <h2>
            Pace by distance <small>min/{unit}</small>
          </h2>
        ) : (
          <div className="view-options" role="group" aria-label="Chart metric">
            {(Object.keys(views) as View[]).map((key) => {
              const Icon = views[key]
              return (
                <button
                  key={key}
                  aria-pressed={view === key}
                  disabled={!course.hasElevation && key !== 'Pace'}
                  onClick={() => setView(key)}
                >
                  <Icon />
                  {key}
                </button>
              )
            })}
          </div>
        )}
        {course.source === 'gpx' && (
          <div className="range">
            <span>
              Min <strong>{format(min)}</strong>
            </span>
            <span>
              Max <strong>{format(max)}</strong>
            </span>
          </div>
        )}
      </div>
      <div className="graph">
        {ticks.map((v) => (
          <div key={v} className="y-tick" style={{ top: y(v) + '%' }}>
            <span>{format(v, true)}</span>
          </div>
        ))}
        {labels.map((v) => (
          <div key={v} className="x-tick" style={{ left: (v / distance) * 100 + '%' }}>
            <span>
              {+v.toFixed(3)}
              {v === 0 ? ' ' + unit : ''}
            </span>
          </div>
        ))}
        <svg viewBox="0 0 600 100" preserveAspectRatio="none" aria-hidden="true">
          <defs>
            <linearGradient id={id} x2="0" y2="1">
              <stop stopColor="currentColor" stopOpacity=".4" />
              <stop offset="1" stopColor="currentColor" stopOpacity=".065" />
            </linearGradient>
          </defs>
          <path d={fill} fill={`url(#${id})`} />
          {low < 0 && high > 0 && (
            <path d={'M0 ' + y(0) + 'H600'} stroke="currentColor" opacity=".3" />
          )}
          <path
            d={path}
            fill="none"
            stroke="currentColor"
            strokeLinejoin="round"
            strokeWidth="2.1"
            vectorEffect="non-scaling-stroke"
          />
        </svg>
        <input
          type="range"
          min={0}
          max={600}
          step={1}
          value={Math.round(position * 600)}
          aria-label={view + ' by distance'}
          aria-valuetext={`${(position * distance).toFixed(2)} ${unit}, ${format(current)}`}
          onChange={(e) => onCursor((+e.target.value / 600) * course.distance)}
          onFocus={() => onCursor(cursor ?? 0)}
          onBlur={() => onCursor(null)}
          onPointerMove={(e) => {
            const rect = e.currentTarget.getBoundingClientRect()
            onCursor(
              Math.min(1, Math.max(0, (e.clientX - rect.left) / rect.width)) * course.distance,
            )
          }}
          onPointerLeave={() => onCursor(null)}
        />
        {cursor !== null && (
          <div className="graph-cursor" style={{ left: position * 100 + '%' }}>
            <i style={{ top: y(current) + '%' }} />
            <span style={{ transform: `translateX(-${position * 100}%)` }}>
              {(position * distance).toFixed(2)} {unit} · {format(current)}
            </span>
          </div>
        )}
      </div>
    </section>
  )
}
