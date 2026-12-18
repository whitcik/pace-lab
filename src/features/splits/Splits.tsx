import { useState } from 'react'
import {
  ArrowDownRight,
  ArrowUpRight,
  Download,
  Check,
  Minus,
  Plus,
  X,
  Pencil,
  RotateCcw,
} from 'lucide-react'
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
  const [error, setError] = useState<{ split: Split; message: string }>()
  const updated = Object.keys(plan.overrides).length > 0
  const paces = splits.map((s) => s.pace)
  const min = Math.min(...paces),
    spread = Math.max(...paces) - min
  function finish(split: Split) {
    setEditing(undefined)
    setError(undefined)
    requestAnimationFrame(() => document.getElementById('edit-split-' + split.number)?.focus())
  }

  function apply(split: Split, seconds: number | undefined) {
    const message =
      !seconds || seconds < 30 || seconds > 14400
        ? 'Enter a pace between 0:30 and 240:00.'
        : onOverrides({ ...plan.overrides, [split.number]: seconds })
    if (message) setError({ split, message })
    else if (editing === split) finish(split)
  }

  function reset(split: Split) {
    const overrides = { ...plan.overrides }
    delete overrides[split.number]
    onOverrides(overrides)
    finish(split)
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
            <Button
              variant="link"
              aria-label="Reset all paces"
              title="Reset all paces"
              onClick={() => onOverrides({})}
            >
              <RotateCcw />
              <span className="desktop-only">Reset all paces</span>
              <span className="mobile-only">Reset all</span>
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
              <th>Pace /{plan.unit}</th>
              <th className="split-duration">Split time</th>
              <th>
                Cumulative<small className="mobile-only">Split time</small>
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
                    {splits.length === 1 ? (
                      paceText(s.pace)
                    ) : editing === s ? (
                      <form
                        className="pace-editor"
                        onSubmit={(event) => {
                          event.preventDefault()
                          apply(s, parseTime(pace, false))
                        }}
                        onKeyDown={(event) => {
                          if (event.key === 'Escape') finish(s)
                        }}
                      >
                        <input
                          autoFocus
                          aria-label={'Pace (min/' + plan.unit + ')'}
                          inputMode="numeric"
                          enterKeyHint="done"
                          value={pace}
                          aria-invalid={error?.split === s}
                          onFocus={(event) => event.target.select()}
                          onChange={(event) => {
                            setPace(event.target.value)
                            setError(undefined)
                          }}
                        />
                        <Button type="submit" iconOnly variant="primary" aria-label="Apply pace">
                          <Check />
                        </Button>
                        <Button
                          iconOnly
                          variant="quiet"
                          aria-label="Cancel"
                          onClick={() => finish(s)}
                        >
                          <X />
                        </Button>
                      </form>
                    ) : (
                      <div className="pace-cell">
                        <div className="pace-stepper">
                          <Button
                            variant="quiet"
                            iconOnly
                            aria-label={'Subtract one second from split ' + s.number + ' pace'}
                            onClick={() => apply(s, Math.round(s.pace) - 1)}
                          >
                            <Minus />
                          </Button>
                          <button
                            id={'edit-split-' + s.number}
                            aria-label={`Edit split ${s.number}, ${paceText(s.pace)} per ${plan.unit}`}
                            onClick={() => {
                              setPace(paceText(s.pace))
                              setError(undefined)
                              setEditing(s)
                            }}
                          >
                            <span aria-live={locked ? 'polite' : 'off'}>{paceText(s.pace)}</span>
                            <Pencil />
                          </button>
                          <Button
                            variant="quiet"
                            iconOnly
                            aria-label={'Add one second to split ' + s.number + ' pace'}
                            onClick={() => apply(s, Math.round(s.pace) + 1)}
                          >
                            <Plus />
                          </Button>
                        </div>
                        {locked ? (
                          <Button
                            variant="quiet"
                            iconOnly
                            title="Reset pace"
                            aria-label={'Reset pace for split ' + s.number}
                            onClick={() => reset(s)}
                          >
                            <RotateCcw />
                          </Button>
                        ) : (
                          <i style={{ width: width + '%' }} />
                        )}
                      </div>
                    )}
                    {error?.split === s && (
                      <p className="error" role="alert">
                        {error.message}
                      </p>
                    )}
                  </td>
                  <td className="split-duration">{clock(s.seconds, s.seconds >= 3600)}</td>
                  <td>
                    {clock(s.elapsed)}
                    <small className="mobile-only">{clock(s.seconds, s.seconds >= 3600)}</small>
                  </td>
                </tr>
              )
            })}
          </tbody>
        </table>
      </div>
    </section>
  )
}
