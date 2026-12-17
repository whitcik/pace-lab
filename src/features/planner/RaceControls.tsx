import { useState } from 'react'
import { ArrowLeftRight, Gauge, Timer } from 'lucide-react'
import { Button } from '../../components/Button'
import { clock, paceText, parseTime } from '../../domain/format'
import {
  availableStrategies,
  isProgressive,
  maxSplitPercent,
  strategies,
  strategyKeys,
  unitLength,
  type Plan,
  type Strategy,
} from '../../domain/model'
import { StrategyPlot } from './StrategyPlot'

interface Props {
  plan: Plan
  onTarget: (seconds: number) => string | undefined
  onStrategy: (key: Strategy) => void
  onPercent: (value: number) => void
  onCompare: () => void
}

export function RaceControls({ plan, onTarget, onStrategy, onPercent, onCompare }: Props) {
  const [value, setValue] = useState(clock(plan.target))
  const [error, setError] = useState('')
  const options =
    plan.course.source === 'distance' ? availableStrategies(plan.course) : strategyKeys
  const negative = plan.strategy === 'negative'
  function commit() {
    const seconds = parseTime(value)
    const issue = seconds ? onTarget(seconds) : 'Use hh:mm:ss or six digits, e.g. 033000.'
    setError(issue ?? '')
    if (!issue && seconds) setValue(clock(seconds))
  }
  return (
    <section className="panel race-controls" aria-label="Race settings">
      <div className="goal">
        <div>
          <label htmlFor="goal-time">
            <Timer />
            Target time
          </label>
          <input
            id="goal-time"
            aria-describedby={error ? 'goal-error' : undefined}
            aria-invalid={!!error}
            inputMode="numeric"
            maxLength={8}
            spellCheck={false}
            value={value}
            onFocus={(e) => e.target.select()}
            onBlur={commit}
            onKeyDown={(e) => {
              if (e.key === 'Enter') e.currentTarget.blur()
              if (e.key === 'Escape') {
                setValue(clock(plan.target))
                setError('')
              }
            }}
            onChange={(e) => {
              const next = e.target.value
              setValue(next)
              setError('')
              const seconds = parseTime(next)
              if (seconds && next.includes(':')) setError(onTarget(seconds) ?? '')
            }}
          />
        </div>
        <div>
          <span className="metric-label">
            <Gauge />
            Avg. pace
          </span>
          <div className="average">
            {paceText((plan.target * unitLength(plan.unit)) / plan.course.distance)}{' '}
            <span>/{plan.unit}</span>
          </div>
        </div>
      </div>
      {error && (
        <p role="alert" id="goal-error" className="error">
          {error} Using {clock(plan.target)}.
        </p>
      )}
      <div className="strategy-heading">
        <h2 id="strategy-heading">Pacing strategy</h2>
        <Button variant="link" onClick={onCompare}>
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
                onChange={() => onStrategy(key)}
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
            onChange={(e) => onPercent(e.target.valueAsNumber)}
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
                {Object.keys(plan.overrides).length > 0 && 'Locked paces stay fixed.'}
              </>
            )}
          </p>
        </div>
      )}
    </section>
  )
}
