import { ArrowLeftRight } from 'lucide-react'
import { Button } from '../../components/Button'
import {
  availableStrategies,
  hasOverrides,
  isProgressive,
  maxSplitPercent,
  strategies,
  strategyKeys,
  unitLength,
  type EditPacing,
  type Plan,
} from '../../domain/model'
import { GoalFields } from './GoalFields'
import { StrategyPlot } from './StrategyPlot'

interface Props {
  plan: Plan
  onEdit: EditPacing
  comparing: boolean
  onCompare: () => void
}

export function RaceControls({ plan, onEdit, comparing, onCompare }: Props) {
  const options =
    plan.course.source === 'distance' ? availableStrategies(plan.course) : strategyKeys
  const negative = plan.strategy === 'negative'
  return (
    <section className="panel race-controls" aria-label="Race settings">
      <GoalFields plan={plan} onEdit={onEdit} />
      <div className="strategy-heading">
        <h2 id="strategy-heading">Pacing strategy</h2>
        <Button id="compare-trigger" aria-expanded={comparing} variant="link" onClick={onCompare}>
          <ArrowLeftRight /> Compare
        </Button>
      </div>
      <div className="strategy-options" role="radiogroup" aria-labelledby="strategy-heading">
        {options.map((key) => {
          const disabled = key === 'terrain' && !plan.course.hasElevation
          return (
            <label className="strategy-option" key={key}>
              <StrategyPlot strategy={key} />
              <span>
                <strong>{strategies[key].name}</strong>
                <small>{disabled ? 'No elevation data in GPX' : strategies[key].description}</small>
              </span>
              <input
                type="radio"
                name="strategy"
                checked={key === plan.strategy}
                disabled={disabled}
                onChange={() => onEdit({ strategy: key })}
              />
            </label>
          )
        })}
      </div>
      {isProgressive(plan.strategy) && (
        <div className="progression">
          <label htmlFor="split-percent">
            Pace variation <strong>±{plan.splitPercent}%</strong>
          </label>
          <input
            type="range"
            id="split-percent"
            aria-label="Pace variation"
            aria-valuetext={plan.splitPercent + '%'}
            aria-describedby="variation-help"
            min={0}
            max={maxSplitPercent}
            step={0.5}
            value={plan.splitPercent}
            onChange={(e) => onEdit({ splitPercent: e.target.valueAsNumber })}
          />
          <p id="variation-help">
            {plan.interval * unitLength(plan.unit) >= plan.course.distance ? (
              'Choose shorter splits to see the pace change.'
            ) : plan.splitPercent === 0 ? (
              'Automatic splits use an even pace.'
            ) : (
              <>
                Start up to {plan.splitPercent}% {negative ? 'slower' : 'faster'} than average and
                finish up to {plan.splitPercent}% {negative ? 'faster' : 'slower'}.{' '}
                {hasOverrides(plan) && 'Locked paces stay fixed.'}
              </>
            )}
          </p>
        </div>
      )}
    </section>
  )
}
