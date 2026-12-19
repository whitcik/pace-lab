import { distanceText, durationText, paceText } from '../../domain/format'
import { strategies, unitLength } from '../../domain/model'
import { splitAt } from '../../domain/pacing'
import type { ComparisonModel, Checkpoint } from './comparisonModel'
import { CourseChart } from './CourseChart'

interface Props {
  model: ComparisonModel
  checkpoint: Checkpoint
  onCursor: (km: number) => void
}

export function ComparisonChart({ model, checkpoint, onCursor }: Props) {
  const { course, unit, even, paths, ticks, y, distance, stops, series } = model
  const { km, locked, readings, gap } = checkpoint
  const position = distanceText(km / unitLength(unit)) + ' ' + unit
  const lead =
    gap === 0 ? 'Level' : (gap > 0 ? 'A' : 'B') + ' ahead by ' + durationText(Math.abs(gap))

  function selectSplit(distance: number) {
    if (distance === 0) return onCursor(0)
    onCursor(splitAt(series[0].splits, distance).end)
  }
  return (
    <>
      <div className="compare-heading metric">
        <strong>
          Pace by distance <small>min/{unit}</small>
        </strong>
        <span className="even-reference">
          Even pace {paceText(even)}/{unit}
        </span>
      </div>
      <CourseChart unit={unit} ticks={ticks} y={y} distance={distance} formatTick={paceText}>
        <svg viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">
          {paths.map(({ letter, path }) => (
            <path
              key={letter}
              className={'option-' + letter}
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
        <div className="graph-cursor" style={{ left: (100 * km) / course.distance + '%' }}>
          {readings.map((r) => (
            <i key={r.letter} className={'option-' + r.letter} style={{ top: y(r.pace) + '%' }} />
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
            position,
            locked ? 'Pace locked. ' + lead : lead,
            'Even pace ' + paceText(even) + ' per ' + unit,
            ...readings.map(
              (r) =>
                `${r.letter} ${strategies[r.strategy].name} ${durationText(r.elapsed)}, ${paceText(r.pace)} per ${unit}`,
            ),
          ].join('. ')}
          onChange={(e) => selectSplit(e.target.valueAsNumber)}
          onPointerMove={(e) => {
            if (e.pointerType !== 'mouse' || e.buttons) return
            const rect = e.currentTarget.getBoundingClientRect()
            selectSplit(((e.clientX - rect.left) / rect.width) * course.distance)
          }}
        />
      </CourseChart>
      <div className="compare-heading checkpoint">
        <strong>At {position}</strong>
        <button onClick={() => onCursor(course.distance / 2)}>Halfway</button>
        <strong>{lead}</strong>
      </div>
    </>
  )
}
