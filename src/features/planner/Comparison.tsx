import { useEffect, useMemo, useRef, useState } from 'react'
import { ArrowLeft } from 'lucide-react'
import { Button } from '../../components/Button'
import { clock, distanceText, paceText } from '../../domain/format'
import {
  availableStrategies,
  defaultSplitPercent,
  isProgressive,
  maxSplitPercent,
  strategies,
  unitLength,
  type Plan,
  type Strategy,
} from '../../domain/model'
import { calculateSplits, elapsedAt, paceAt } from '../../domain/pacing'
import { chartScale, distanceLabels } from '../course/chartScale'

type Variant = Pick<Plan, 'strategy' | 'splitPercent'>
const letters = ['A', 'B'] as const
const percentages = Array.from({ length: maxSplitPercent * 2 + 1 }, (_, i) => i / 2)
const time = (seconds: number) => clock(seconds, seconds >= 3600)

function initialA({ strategy, splitPercent }: Variant): Variant {
  return strategy === 'even'
    ? { strategy: 'negative', splitPercent: splitPercent || defaultSplitPercent }
    : { strategy, splitPercent }
}

function alternative({ strategy, splitPercent }: Variant): Variant {
  if (strategy === 'even')
    return { strategy: 'positive', splitPercent: splitPercent || defaultSplitPercent }
  if (!isProgressive(strategy))
    return { strategy: 'negative', splitPercent: splitPercent || defaultSplitPercent }
  return { strategy, splitPercent: splitPercent + (splitPercent + 4 > maxSplitPercent ? -4 : 4) }
}

function compare(plan: Plan, a: Variant, b: Variant) {
  const series = [a, b].map((variant) => calculateSplits({ ...plan, ...variant }))
  const [first, second] = series
  const distance = plan.course.distance / unitLength(plan.unit)
  const even = plan.target / distance
  const { ticks, y } = chartScale(
    [even, ...series.flatMap((splits) => splits.map((s) => s.pace))],
    'Pace',
    3,
  )
  // Keep the pace constant over each split, including a partial final split.
  const paths = series.map((splits) =>
    splits
      .map(
        (s, i) => (i === 0 ? 'M0 ' : 'V') + y(s.pace) + 'H' + (100 * s.end) / plan.course.distance,
      )
      .join(''),
  )
  const same = first.every((s, i) => Math.round(s.pace) === Math.round(second[i].pace))
  const half = plan.course.distance / 2
  const stops = [0, ...first.map((s) => s.end)]
  if (!stops.some((d) => Math.abs(d - half) < 1e-8))
    stops.splice(
      stops.findIndex((d) => d > half),
      0,
      half,
    )
  return { series, paths, even, ticks, y, same, stops, distance }
}

interface Props {
  plan: Plan
  cursor: number
  onCursor: (km: number | null) => void
  onClose: () => void
  onApply: (variant: Variant & Pick<Plan, 'overrides'>) => void
}

export function Comparison({ plan, cursor, onCursor, onClose, onApply }: Props) {
  const { course, unit } = plan
  const [ignored, setIgnored] = useState<Plan['overrides']>()
  const unlocked = ignored === plan.overrides
  const preview = useMemo(() => (unlocked ? { ...plan, overrides: {} } : plan), [plan, unlocked])
  const [customA, setA] = useState<Variant>()
  const [b, setB] = useState(() => alternative(plan))
  const a = useMemo(() => customA ?? initialA(plan), [customA, plan])
  const variants = [a, b]
  const firstSelect = useRef<HTMLSelectElement>(null)
  useEffect(() => {
    firstSelect.current?.focus({ preventScroll: true })
    firstSelect.current?.closest('section')?.scrollIntoView({ block: 'nearest' })
    return () => onCursor(null)
  }, [onCursor])
  const { series, paths, even, ticks, y, same, stops, distance } = useMemo(
    () => compare(preview, a, b),
    [preview, a, b],
  )
  const km = Math.min(cursor, course.distance)
  const label = (d: number) => distanceText(d / unitLength(unit)) + ' ' + unit
  const x = (d: number) => (100 * d) / course.distance
  const current = series[0].find((s) => s.end >= km) ?? series[0].at(-1)!
  const locked = current.number in preview.overrides
  const readings = series.map((splits, i) => {
    const { strategy, splitPercent } = variants[i]
    const elapsed = elapsedAt(splits, km)
    const pace = paceAt(splits, km)
    const active =
      !unlocked &&
      strategy === plan.strategy &&
      (!isProgressive(strategy) || splitPercent === plan.splitPercent)
    return { strategy, splitPercent, elapsed, pace, active }
  })
  const delta = Math.round(readings[1].pace) - Math.round(readings[0].pace)
  const gap = readings[1].elapsed - readings[0].elapsed
  const lead = gap === 0 ? 'Level' : (gap > 0 ? 'A' : 'B') + ' ahead by ' + time(Math.abs(gap))
  function selectSplit(distance: number) {
    if (distance === 0) return onCursor(0)
    onCursor((series[0].find((s) => s.end >= distance) ?? series[0].at(-1)!).end)
  }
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
        {letters.map((letter, i) => {
          const { strategy, splitPercent } = variants[i]
          const update = i === 0 ? setA : setB
          return (
            <div key={letter} className={'variant option-' + letter}>
              <strong>{letter}</strong>
              <select
                ref={i === 0 ? firstSelect : undefined}
                aria-label={'Strategy ' + letter}
                value={strategy}
                onChange={(e) => update({ strategy: e.target.value as Strategy, splitPercent })}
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
                  onChange={(e) => update({ strategy, splitPercent: Number(e.target.value) })}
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
        })}
      </div>
      {Object.keys(plan.overrides).length > 0 && (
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
      <div className="compare-heading metric">
        <strong>
          Pace by distance <small>min/{unit}</small>
        </strong>
        <span className="even-reference">
          Even pace {paceText(even)}/{unit}
        </span>
      </div>
      <div className="graph">
        {ticks.map((v) => (
          <div key={v} className="y-tick" style={{ top: y(v) + '%' }}>
            <span>{paceText(v)}</span>
          </div>
        ))}
        {distanceLabels(distance).map((v) => (
          <div key={v} className="x-tick" style={{ left: (100 * v) / distance + '%' }}>
            <span>
              {+v.toFixed(3)}
              {v === 0 ? ' ' + unit : ''}
            </span>
          </div>
        ))}
        <svg viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">
          {paths.map((path, i) => (
            <path
              key={letters[i]}
              className={'option-' + letters[i]}
              d={path}
              fill="none"
              stroke="var(--option)"
              strokeWidth="2.4"
              strokeLinejoin="round"
              vectorEffect="non-scaling-stroke"
            />
          ))}
          <line
            x1="0"
            x2="100"
            y1={y(even)}
            y2={y(even)}
            stroke="var(--ink)"
            strokeWidth="1.7"
            strokeDasharray="6 4"
            vectorEffect="non-scaling-stroke"
          />
        </svg>
        <div className="graph-cursor" style={{ left: x(km) + '%' }}>
          {readings.map((r, i) => (
            <i
              key={letters[i]}
              className={'option-' + letters[i]}
              style={{ top: y(r.pace) + '%' }}
            />
          ))}
        </div>
        <input
          type="range"
          min={0}
          max={course.distance}
          step="any"
          value={km}
          onKeyDown={(e) => {
            if (['ArrowRight', 'ArrowUp', 'ArrowLeft', 'ArrowDown'].includes(e.key)) {
              e.preventDefault()
              const next = ['ArrowRight', 'ArrowUp'].includes(e.key)
                ? stops.find((d) => d > km + 1e-8)
                : stops.findLast((d) => d < km - 1e-8)
              onCursor(next ?? km)
            }
          }}
          aria-label="Comparison checkpoint"
          aria-valuetext={[
            label(km),
            locked ? 'Pace locked. ' + lead : lead,
            'Even pace ' + paceText(even) + ' per ' + unit,
            ...readings.map(
              (r, i) =>
                letters[i] +
                ' ' +
                strategies[r.strategy].name +
                ' ' +
                time(r.elapsed) +
                ', ' +
                paceText(r.pace) +
                ' per ' +
                unit,
            ),
          ].join('. ')}
          onChange={(e) => selectSplit(e.target.valueAsNumber)}
          onPointerMove={(e) => {
            if (e.pointerType !== 'mouse' || e.buttons) return
            const rect = e.currentTarget.getBoundingClientRect()
            selectSplit(((e.clientX - rect.left) / rect.width) * course.distance)
          }}
        />
      </div>
      <div className="compare-heading checkpoint">
        <strong>At {label(km)}</strong>
        <button onClick={() => onCursor(course.distance / 2)}>Halfway</button>
        <strong>{lead}</strong>
      </div>
      <div className="compare-row">
        <span />
        <span>Pace /{unit}</span>
        <span>Elapsed</span>
        <span>Time left</span>
        <span />
      </div>
      {readings.map(({ strategy, splitPercent, elapsed, pace, active }, i) => (
        <div key={letters[i]} className={'compare-row option-' + letters[i]}>
          <strong>{letters[i]}</strong>
          <span>{paceText(pace)}</span>
          <span>{time(elapsed)}</span>
          <span>{time(plan.target - elapsed)}</span>
          {active ? (
            <span className="current-plan">Current</span>
          ) : (
            <Button
              variant="outline"
              onClick={() => {
                onApply({
                  overrides: preview.overrides,
                  strategy,
                  splitPercent: isProgressive(strategy) ? splitPercent : plan.splitPercent,
                })
                onClose()
              }}
            >
              Use {letters[i]}
            </Button>
          )}
        </div>
      ))}
      <div className="compare-heading split-delta">
        <span>
          {distanceText(current.start / unitLength(unit))}–{label(current.end)}
        </span>
        <span>
          {locked
            ? 'Pace locked'
            : delta === 0
              ? 'Same pace'
              : (delta > 0 ? 'A' : 'B') + ' faster by ' + paceText(Math.abs(delta)) + '/' + unit}
        </span>
      </div>
      {same && (
        <p className="compare-note">
          Same split paces. Change a strategy, its variation or the split length.
        </p>
      )}
    </section>
  )
}
