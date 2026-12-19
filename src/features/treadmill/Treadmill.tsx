import { useMemo, useState } from 'react'
import { ArrowDown, ArrowLeftRight, ArrowUp, ChevronsDown, ChevronsUp, Star, X } from 'lucide-react'
import { Button, IconButton } from '../../components/Button'
import { paceText } from '../../domain/format'
import {
  paceScale,
  speedScale,
  treadmillSpeed,
  wheelRange,
  type Scale,
} from '../../domain/treadmill'
import { useFavorites } from './useFavorites'
import { useWheel } from './useWheel'
import '../../styles/treadmill.css'

interface Selection {
  scale: Scale
  index: number
}

export function Treadmill() {
  const { favorites, storageError, toggleFavorite } = useFavorites()
  const [{ scale, index }, setSelection] = useState<Selection>({
    scale: { mode: paceScale, anchor: 300, step: 1 },
    index: 0,
  })
  const { mode, step } = scale
  const bySpeed = mode === speedScale
  const other = bySpeed ? paceScale : speedScale
  const range = useMemo(() => wheelRange(scale), [scale])
  const { first, last, rowAt } = range
  const { tick: current, pace, primary, secondary } = rowAt(index)
  const jump = mode.jump * mode.direction
  const jumpText = mode.interval(mode.jump)
  const jumpLabel = jumpText + (bySpeed ? ' km/h' : '')
  const starred = favorites.includes(pace)
  const { wheel, select, onScroll } = useWheel(range, (next) =>
    setSelection((prev) => (prev.index === next ? prev : { ...prev, index: next })),
  )

  function center(anchor: number, interval = step, unit = mode) {
    setSelection({ scale: { mode: unit, anchor, step: interval }, index: 0 })
  }
  // Keep the full set of snap points stable during touch scrolling.
  const rows = useMemo(
    () =>
      Array.from({ length: last - first + 1 }, (_, offset) => {
        const row = first + offset
        const { primary, secondary } = rowAt(row)
        return (
          <div key={row} className="speed-row" data-index={row}>
            <span>{primary}</span>
            <span>{secondary}</span>
          </div>
        )
      }),
    [first, last, rowAt],
  )

  return (
    <main className="wrap treadmill" id="treadmill">
      <h1 className="sr-only">Treadmill</h1>
      <div className="pace-favorites" role="group" aria-label="Favorite paces">
        {!favorites.length && (
          <>
            <Star aria-hidden="true" />
            <span>Tap the star to pin a pace here.</span>
          </>
        )}
        {favorites.map((value) => (
          <div className="pace-favorite" key={value}>
            <button
              aria-label={'Remove ' + paceText(value) + ' from favorites'}
              onClick={() => toggleFavorite(value)}
            >
              <X />
            </button>
            <button
              aria-label={paceText(value) + ' /km ' + treadmillSpeed(value) + ' km/h'}
              onClick={() => center(value)}
            >
              {paceText(value)} <strong>{treadmillSpeed(value)}</strong>
            </button>
          </div>
        ))}
      </div>
      {storageError && <p role="alert">Favorites are only available until you leave this tab.</p>}
      <section className="panel converter" aria-label="Pace converter">
        <div className="speed-row speed-labels">
          <span>{mode.label}</span>
          <IconButton
            aria-label="Swap pace and speed"
            title="Swap pace and speed"
            onClick={() => center(pace, other.steps[0], other)}
          >
            <ArrowLeftRight />
          </IconButton>
          <span>{other.label}</span>
        </div>
        <div className="pace-picker">
          <div
            className="pace-wheel"
            ref={wheel}
            role="slider"
            aria-label={mode.name}
            tabIndex={0}
            aria-orientation="vertical"
            aria-valuemin={range.min}
            aria-valuemax={range.max}
            aria-valuenow={mode.display(current)}
            aria-valuetext={
              bySpeed
                ? primary + ' km/h, ' + secondary + ' min/km'
                : primary + ' min/km, ' + secondary + ' km/h'
            }
            onScroll={onScroll}
            onClick={(event) => {
              const row = (event.target as HTMLElement).closest<HTMLElement>('[data-index]')
              if (row) select(Number(row.dataset.index))
            }}
            onKeyDown={(event) => {
              const values: Record<string, number> = {
                ArrowUp: index - 1,
                ArrowDown: index + 1,
                ArrowLeft: index - 1,
                ArrowRight: index + 1,
                PageUp: index - 10,
                PageDown: index + 10,
                Home: first,
                End: last,
              }
              if (Object.hasOwn(values, event.key)) {
                event.preventDefault()
                select(values[event.key])
              }
            }}
          >
            {rows}
          </div>
          <div className="speed-row pace-selection" aria-hidden="true">
            <span>{primary}</span>
            <span>{secondary}</span>
          </div>
        </div>
        <div className="pace-actions">
          <Button disabled={index === first} onClick={() => select(index - 1)}>
            <ArrowUp /> Faster
          </Button>
          <Button
            aria-label={'Faster by ' + jumpLabel}
            disabled={current - jump < mode.min || current - jump > mode.max}
            onClick={() => center(mode.toPace(current - jump))}
          >
            <ChevronsUp /> {jumpText}
          </Button>
          <Button
            aria-label="Favorite pace"
            aria-pressed={starred}
            variant={starred ? 'primary' : 'outline'}
            onClick={() => toggleFavorite(pace)}
          >
            <Star fill={starred ? 'currentColor' : 'none'} />
          </Button>
          <Button
            aria-label={'Slower by ' + jumpLabel}
            disabled={current + jump < mode.min || current + jump > mode.max}
            onClick={() => center(mode.toPace(current + jump))}
          >
            {jumpText} <ChevronsDown />
          </Button>
          <Button disabled={index === last} onClick={() => select(index + 1)}>
            Slower <ArrowDown />
          </Button>
        </div>
        <div className="pace-step">
          <strong>Step</strong>
          <div className="view-options" role="group" aria-label={mode.name + ' step'}>
            {mode.steps.map((value) => (
              <button key={value} aria-pressed={step === value} onClick={() => center(pace, value)}>
                {mode.interval(value)}
              </button>
            ))}
          </div>
        </div>
      </section>
    </main>
  )
}
