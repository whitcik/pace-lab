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
  comparing: boolean
  onCompare: () => void
}

export function RaceControls({
  plan,
  onTarget,
  onStrategy,
  onPercent,
  comparing,
  onCompare,
}: Props) {
  const [draft, setDraft] = useState<{ field: 'time' | 'pace'; value: string }>()
  const distance = plan.course.distance / unitLength(plan.unit)
  const average = paceText(plan.target / distance)
  const [error, setError] = useState('')
  const options =
    plan.course.source === 'distance' ? availableStrategies(plan.course) : strategyKeys
  const negative = plan.strategy === 'negative'
  function goalInput(field: 'time' | 'pace', formatted: string) {
    const active = draft?.field === field
    const time = field === 'time'
    return (
      <input
        id={'goal-' + field}
        aria-describedby={active && error ? 'goal-error' : 'goal-hint'}
        aria-invalid={active && !!error}
        inputMode="numeric"
        enterKeyHint="done"
        maxLength={time ? 8 : 6}
        spellCheck={false}
        value={active ? draft.value : formatted}
        onFocus={(e) => e.currentTarget.select()}
        onBlur={() => {
          if (!active) return
          const seconds = parseTime(draft.value, time)
          const issue = seconds
            ? onTarget(time ? seconds : Math.round(seconds * distance))
            : time
              ? 'Enter a time like 00:45:00 or 004500.'
              : 'Enter a pace like 4:30 or 430.'
          setError(issue ?? '')
          if (!issue) setDraft(undefined)
        }}
        onKeyDown={(e) => {
          if (e.key === 'Enter') e.currentTarget.blur()
          if (e.key === 'Escape') {
            setDraft(undefined)
            setError('')
          }
        }}
        onChange={(e) => {
          const value = e.currentTarget.value
          setDraft({ field, value })
          setError('')
          const seconds = parseTime(value, time)
          if (seconds && (value.includes(':') || (time && value.length === 6)))
            setError(onTarget(time ? seconds : Math.round(seconds * distance)) ?? '')
        }}
      />
    )
  }
  return (
    <section className="panel race-controls" aria-label="Race settings">
      <div className="goal">
        <div>
          <label htmlFor="goal-time">
            <Timer />
            Target time
          </label>
          {goalInput('time', clock(plan.target))}
        </div>
        <div>
          <label htmlFor="goal-pace">
            <Gauge />
            Avg. pace /{plan.unit}
          </label>
          {goalInput('pace', average)}
        </div>
      </div>
      <p className="goal-hint" id="goal-hint">
        Enter 004500 for 45 min or 430 for 4:30/{plan.unit}.
      </p>
      {error && (
        <p role="alert" id="goal-error" className="error">
          {error} Using {clock(plan.target)}.
        </p>
      )}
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
