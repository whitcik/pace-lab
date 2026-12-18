import { useState } from 'react'
import {
  ArrowDownRight,
  ArrowUpRight,
  Download,
  LockKeyhole,
  Pencil,
  RotateCcw,
} from 'lucide-react'
import { Dialog } from '../../components/Dialog'
import { Button } from '../../components/Button'
import { clock, distanceText, paceText, parseTime, signed } from '../../domain/format'
import { splitIntervals, unitLength, type Plan } from '../../domain/model'
import type { Split } from '../../domain/pacing'

interface Props {
  plan: Plan
  splits: Split[]
  onInterval: (step: number) => void
  onOverrides: (overrides: Plan['overrides']) => string | undefined
  onCursor: (km: number | null) => void
}

function exportCsv({ unit, course }: Plan, splits: Split[]) {
  const rows = splits.map((s) => [
    s.number,
    distanceText(s.end / unitLength(unit)),
    ...(course.hasElevation ? [Math.round(s.elevation), s.grade.toFixed(2)] : []),
    paceText(s.pace),
    clock(s.seconds),
    clock(s.elapsed),
  ])
  const header = [
    'Split',
    'Distance (' + unit + ')',
    ...(course.hasElevation ? ['Net elevation (m)', 'Grade (%)'] : []),
    'Pace (min/' + unit + ')',
    'Split time',
    'Cumulative time',
  ]
  const content = [header, ...rows].map((row) => row.join(',')).join('\r\n')
  const link = document.createElement('a')
  link.download = 'pacelab-splits.csv'
  link.href = URL.createObjectURL(new Blob([content], { type: 'text/csv;charset=utf-8' }))
  link.click()
  setTimeout(() => URL.revokeObjectURL(link.href), 1000)
}

function segment(s: Split, plan: Plan) {
  const unit = unitLength(plan.unit)
  return distanceText(s.start / unit) + '–' + distanceText(s.end / unit) + ' ' + plan.unit
}

export function Splits({ plan, splits, onInterval, onOverrides, onCursor }: Props) {
  const [editing, setEditing] = useState<Split>()
  const [pace, setPace] = useState('')
  const [error, setError] = useState('')
  const updated = Object.keys(plan.overrides).length > 0
  const paces = splits.map((s) => s.pace)
  const min = Math.min(...paces),
    spread = Math.max(...paces) - min
  function apply(overrides: Plan['overrides']) {
    const issue = onOverrides(overrides)
    if (issue) setError(issue)
    else setEditing(undefined)
  }
  return (
    <section className="panel splits" aria-labelledby="split-heading">
      <div className="split-heading">
        <h2 id="split-heading" tabIndex={-1}>
          Race splits
        </h2>
        <div className="view-options" role="group" aria-label="Split length">
          {splitIntervals(plan).map((n) => (
            <button key={n} aria-pressed={plan.interval === n} onClick={() => onInterval(n)}>
              {n} {plan.unit}
            </button>
          ))}
        </div>
        <div className="split-actions">
          {updated && (
            <Button variant="link" onClick={() => apply({})}>
              <RotateCcw />
              Reset paces
            </Button>
          )}
          <Button
            aria-label="Export CSV"
            title="Export CSV"
            variant="quiet"
            onClick={() => exportCsv(plan, splits)}
          >
            <Download />
            <span>Export CSV</span>
          </Button>
        </div>
      </div>
      <div className="table-scroll">
        <table>
          <thead>
            <tr>
              <th>Segment</th>
              {plan.course.hasElevation && (
                <>
                  <th className="elevation">Elevation</th>
                  <th className="grade">Avg. grade</th>
                </>
              )}
              <th>
                <span className="desktop-only">Target pace</span>
                <span className="mobile-only">Pace /{plan.unit}</span>
              </th>
              <th className="split-duration">Split time</th>
              <th>
                Cumulative<small className="mobile-only">Split time</small>
              </th>
              <th>
                <span className="sr-only">Edit</span>
              </th>
            </tr>
          </thead>
          <tbody>
            {splits.map((s) => {
              const locked = s.number in plan.overrides
              const change = Math.round(s.elevation)
              const width = spread < 1 ? 70 : 35 + 65 * (1 - (s.pace - min) / spread)
              return (
                <tr
                  key={s.number}
                  onMouseEnter={() => onCursor((s.end + s.start) / 2)}
                  onMouseLeave={() => onCursor(null)}
                >
                  <th scope="row">{segment(s, plan)}</th>
                  {plan.course.hasElevation && (
                    <>
                      <td className="elevation">
                        <span>
                          {change > 0 ? <ArrowUpRight /> : change < 0 ? <ArrowDownRight /> : null}
                          {signed(change)} m
                        </span>
                      </td>
                      <td className="grade">{signed(s.grade, 1)}%</td>
                    </>
                  )}
                  <td className={locked ? 'locked' : ''}>
                    <div className="pace-cell">
                      <span>
                        {paceText(s.pace)}
                        <small> /{plan.unit}</small>
                      </span>
                      {locked ? (
                        <LockKeyhole aria-label="Custom pace" />
                      ) : (
                        <i style={{ width: width + '%' }} />
                      )}
                    </div>
                  </td>
                  <td className="split-duration">{clock(s.seconds, s.seconds >= 3600)}</td>
                  <td>
                    {clock(s.elapsed)}
                    <small className="mobile-only">{clock(s.seconds, s.seconds >= 3600)}</small>
                  </td>
                  <td>
                    {splits.length > 1 && (
                      <Button
                        variant="quiet"
                        iconOnly
                        aria-label={'Edit split ' + s.number}
                        onClick={() => {
                          setPace(paceText(s.pace))
                          setError('')
                          setEditing(s)
                        }}
                      >
                        <Pencil />
                      </Button>
                    )}
                  </td>
                </tr>
              )
            })}
          </tbody>
        </table>
      </div>
      {editing && (
        <Dialog title={'Edit split ' + editing.number} onClose={() => setEditing(undefined)}>
          <p>
            {segment(editing, plan)}. Other automatic splits will rebalance to finish in{' '}
            {clock(plan.target)}.
          </p>
          <form
            onSubmit={(e) => {
              e.preventDefault()
              const seconds = parseTime(pace, false)
              if (!seconds || seconds < 30 || seconds > 14400) {
                setError('Enter minutes and seconds between 0:30 and 240:00.')
                return
              }
              apply({ ...plan.overrides, [editing.number]: seconds })
            }}
          >
            <label className="field">
              Pace (min/{plan.unit})
              <input
                autoFocus
                inputMode="numeric"
                enterKeyHint="done"
                aria-describedby="pace-hint"
                value={pace}
                onChange={(e) => setPace(e.target.value)}
                onFocus={(e) => e.target.select()}
              />
            </label>
            <p className="note" id="pace-hint">
              Enter 515 for 5:15.
            </p>
            {error && (
              <p className="error" role="alert">
                {error}
              </p>
            )}
            <div className="actions">
              {editing.number in plan.overrides && (
                <Button
                  className="push-left"
                  variant="link"
                  onClick={() => {
                    const overrides = { ...plan.overrides }
                    delete overrides[editing.number]
                    apply(overrides)
                  }}
                >
                  Reset pace
                </Button>
              )}
              <Button onClick={() => setEditing(undefined)}>Cancel</Button>
              <Button variant="primary" type="submit">
                Apply pace
              </Button>
            </div>
          </form>
        </Dialog>
      )}
    </section>
  )
}
