import { type Ref, useEffect, useMemo, useRef, useState } from 'react'
import { ArrowLeft } from 'lucide-react'
import { Button } from '../../components/Button'
import { durationText, segmentText, paceText } from '../../domain/format'
import {
  availableStrategies,
  hasOverrides,
  isProgressive,
  maxSplitPercent,
  strategies,
  type Plan,
  type Strategy,
} from '../../domain/model'
import { ComparisonChart } from './ComparisonChart'
import { initialA, alternative, compare, checkpointAt, type Variant } from './comparisonModel'

const percentages = Array.from({ length: maxSplitPercent * 2 + 1 }, (_, i) => i / 2)

interface Props extends ComparisonActions {
  plan: Plan
  cursor: number
  onCursor: (km: number | null) => void
}

export interface ComparisonActions {
  onClose: () => void
  onApply: (variant: Variant & Pick<Plan, 'overrides'>) => void
}

export function Comparison({ plan, cursor, onCursor, onClose, onApply }: Props) {
  const { course, unit } = plan
  // A new lock invalidates the preview that ignored the previous set of overrides.
  const [ignored, setIgnored] = useState<Plan['overrides']>()
  const unlocked = ignored === plan.overrides
  const [customA, setA] = useState<Variant>()
  const [b, setB] = useState(() => alternative(plan))
  const a = useMemo(() => customA ?? initialA(plan), [customA, plan])
  const firstSelect = useRef<HTMLSelectElement>(null)
  useEffect(() => {
    firstSelect.current?.focus({ preventScroll: true })
    firstSelect.current?.closest('section')?.scrollIntoView({ block: 'nearest' })
    return () => onCursor(null)
  }, [onCursor])
  const model = useMemo(() => compare(plan, a, b, unlocked), [plan, a, b, unlocked])
  const checkpoint = checkpointAt(model, cursor)
  const { readings, current, locked, delta } = checkpoint

  return (
    <section
      className="comparison"
      aria-label="Compare strategies"
      onKeyDown={(e) => {
        if (e.key === 'Escape') onClose()
      }}
    >
      <div className="compare-heading">
        <h2>Compare strategies</h2>
        <Button variant="link" onClick={onClose}>
          <ArrowLeft /> Back to chart
        </Button>
      </div>
      <div className="variants">
        <VariantPicker letter="A" ref={firstSelect} course={course} variant={a} onChange={setA} />
        <VariantPicker letter="B" course={course} variant={b} onChange={setB} />
      </div>
      {hasOverrides(plan) && (
        <>
          <label className="checkbox">
            <input
              type="checkbox"
              checked={unlocked}
              onChange={(e) => setIgnored(e.target.checked ? plan.overrides : undefined)}
            />
            Compare without locked paces
          </label>
          {unlocked && <p className="note">Using A or B will reset all custom paces.</p>}
        </>
      )}
      <ComparisonChart model={model} checkpoint={checkpoint} onCursor={onCursor} />
      <div className="compare-row">
        <span />
        <span>Pace /{unit}</span>
        <span>Elapsed</span>
        <span>Time left</span>
        <span />
      </div>
      {readings.map(({ letter, strategy, splitPercent, elapsed, pace, active }) => (
        <div key={letter} className={'compare-row option-' + letter}>
          <strong>{letter}</strong>
          <span>{paceText(pace)}</span>
          <span>{durationText(elapsed)}</span>
          <span>{durationText(plan.target - elapsed)}</span>
          {active ? (
            <span className="current-plan">Current</span>
          ) : (
            <Button
              variant="outline"
              onClick={() => {
                onApply({
                  overrides: model.overrides,
                  strategy,
                  splitPercent: isProgressive(strategy) ? splitPercent : plan.splitPercent,
                })
                onClose()
              }}
            >
              Use {letter}
            </Button>
          )}
        </div>
      ))}
      <div className="compare-heading split-delta">
        <span>{segmentText(current, unit)}</span>
        <span>
          {locked
            ? 'Pace locked'
            : delta === 0
              ? 'Same pace'
              : (delta > 0 ? 'A' : 'B') + ' faster by ' + paceText(Math.abs(delta)) + '/' + unit}
        </span>
      </div>
      {model.same && (
        <p className="compare-note">
          Same split paces. Change a strategy, its variation or the split length.
        </p>
      )}
    </section>
  )
}

interface VariantPickerProps {
  ref?: Ref<HTMLSelectElement>
  letter: 'A' | 'B'
  course: Plan['course']
  variant: Variant
  onChange: (variant: Variant) => void
}

function VariantPicker({ ref, letter, course, variant, onChange }: VariantPickerProps) {
  const { strategy, splitPercent } = variant
  return (
    <div className={'variant option-' + letter}>
      <strong>{letter}</strong>
      <select
        ref={ref}
        aria-label={'Strategy ' + letter}
        value={strategy}
        onChange={(e) => onChange({ strategy: e.target.value as Strategy, splitPercent })}
      >
        {availableStrategies(course)
          .filter((key) => key !== 'even')
          .map((key) => (
            <option key={key} value={key}>
              {strategies[key].name}
            </option>
          ))}
      </select>
      {isProgressive(strategy) && (
        <select
          aria-label={'Pace variation ' + letter}
          value={splitPercent}
          onChange={(e) => onChange({ strategy, splitPercent: Number(e.target.value) })}
        >
          {percentages.map((value) => (
            <option key={value} value={value}>
              ±{value}%
            </option>
          ))}
        </select>
      )}
    </div>
  )
}
