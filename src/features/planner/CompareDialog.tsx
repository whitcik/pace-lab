import { useState } from 'react'
import { Button } from '../../components/Button'
import { Dialog } from '../../components/Dialog'
import { clock, paceText } from '../../domain/format'
import { availableStrategies, strategies, type Plan } from '../../domain/model'
import { calculateSplits, halfTimes } from '../../domain/pacing'
import { StrategyPlot } from './StrategyPlot'

export function CompareDialog({
  plan,
  onClose,
  onApply,
}: {
  plan: Plan
  onClose: () => void
  onApply: (strategy: Plan['strategy']) => void
}) {
  const [selection, setSelection] = useState(plan.strategy)
  const rows = availableStrategies(plan.course).map((key) => {
    const splits = calculateSplits(plan, key)
    const paces = splits.map((s) => s.pace)
    return {
      key,
      ...halfTimes(splits),
      range: [Math.min(...paces), Math.max(...paces)].map(paceText).join(' – '),
    }
  })
  return (
    <Dialog size="wide" title="Compare strategies" onClose={onClose}>
      <p>
        Each strategy targets {clock(plan.target)}. Compare times for the two halves and the range
        of split paces.{Object.keys(plan.overrides).length > 0 ? ' Manual splits stay fixed.' : ''}
      </p>
      <div className="comparison">
        <div className="compare-row">
          <span>Strategy</span>
          <span>First half</span>
          <span>Second half</span>
          <span>Pace /{plan.unit}</span>
        </div>
        {rows.map(({ key, first, second, range }) => (
          <label key={key} className="compare-row">
            <span>
              <input
                type="radio"
                checked={key === selection}
                name="comparison"
                onChange={() => setSelection(key)}
              />
              <StrategyPlot strategy={key} />
              {strategies[key].name}
            </span>
            <span>{clock(first)}</span>
            <span>{clock(second)}</span>
            <span>
              {range} <small className="range-unit">/{plan.unit}</small>
            </span>
          </label>
        ))}
      </div>
      <p className="note">
        {plan.course.hasElevation && 'Even effort allows more time on climbs. '}
        Negative and positive splits use a gradual change of up to {plan.splitPercent}% on either
        side of average pace before manual edits.
      </p>
      <div className="actions">
        <Button onClick={onClose}>Cancel</Button>
        <Button variant="primary" onClick={() => onApply(selection)}>
          Apply strategy
        </Button>
      </div>
    </Dialog>
  )
}
