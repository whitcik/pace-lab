import { useState } from 'react'
import { ArrowDownRight, ArrowUpRight, Download, RotateCcw } from 'lucide-react'
import { Button } from '../../components/Button'
import { durationText, clock, segmentText, paceText, signed } from '../../domain/format'
import { hasOverrides, splitIntervals, type Plan } from '../../domain/model'
import type { Split } from '../../domain/pacing'
import { exportCsv } from './exportCsv'
import { PaceCell, type PaceDraft } from './PaceCell'

interface Props {
  plan: Plan
  splits: Split[]
  onInterval: (step: number) => void
  onOverrides: (overrides: Plan['overrides']) => string | undefined
  onCursor: (km: number | null) => void
}

export function Splits({ plan, splits, onInterval, onOverrides, onCursor }: Props) {
  // The split reference identifies the current calculation. A new plan invalidates the edit.
  const [draft, setDraft] = useState<PaceDraft>()
  const paces = splits.map((s) => s.pace)
  const min = Math.min(...paces)
  const spread = Math.max(...paces) - min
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
          {hasOverrides(plan) && (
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
              const change = Math.round(s.elevation)
              const width = spread < 1 ? 70 : 35 + 65 * (1 - (s.pace - min) / spread)
              return (
                <tr
                  key={s.number}
                  onMouseEnter={() => onCursor((s.end + s.start) / 2)}
                  onMouseLeave={() => onCursor(null)}
                >
                  <th scope="row">{segmentText(s, plan.unit)}</th>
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
                  {splits.length === 1 ? (
                    <td>{paceText(s.pace)}</td>
                  ) : (
                    <PaceCell
                      split={s}
                      plan={plan}
                      width={width}
                      draft={draft?.split === s ? draft : undefined}
                      onDraft={setDraft}
                      onOverrides={onOverrides}
                    />
                  )}
                  <td className="split-duration">{durationText(s.seconds)}</td>
                  <td>
                    {clock(s.elapsed)}
                    <small className="mobile-only">{durationText(s.seconds)}</small>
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
