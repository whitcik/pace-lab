import { useLayoutEffect, useMemo, useRef, useState } from 'react'
import { ArrowDown, ArrowLeftRight, ArrowUp, ChevronsDown, ChevronsUp, Star, X } from 'lucide-react'
import { Button } from '../../components/Button'
import { paceText, treadmillSpeed } from '../../domain/format'
import { paceScale, speedScale } from '../../domain/treadmill'
import '../../styles/treadmill.css'

const { min, max } = paceScale
const favoritesKey = 'pacelab-treadmill-favorites-v1'

function readFavorites(): number[] {
  try {
    const saved = JSON.parse(localStorage.getItem(favoritesKey) ?? '[]')
    if (Array.isArray(saved)) return saved.filter((n) => Number.isFinite(n) && n >= min && n <= max)
  } catch {
    // The converter also works without browser storage.
  }
  return []
}

export function Treadmill() {
  const [favorites, setFavorites] = useState(readFavorites)
  const [storageError, setStorageError] = useState(false)
  const [scale, setScale] = useState({ mode: paceScale, anchor: 300, step: 1 })
  const [index, setIndex] = useState(0)
  const wheel = useRef<HTMLDivElement>(null)
  const { mode, anchor, step } = scale
  const bySpeed = mode === speedScale
  const other = bySpeed ? paceScale : speedScale
  const origin = mode.fromPace(anchor)
  const delta = step * mode.direction
  const first = -Math.floor(Math.abs(origin - (bySpeed ? mode.max : mode.min)) / step)
  const last = Math.floor(Math.abs(origin - (bySpeed ? mode.min : mode.max)) / step)
  const current = origin + index * delta
  // Only pace mode retains the fractional seconds of a selected speed.
  const pace = !bySpeed && index === 0 ? anchor : mode.toPace(current)
  const jump = mode.jump * mode.direction
  const jumpText = mode.interval(mode.jump)
  const jumpLabel = jumpText + (bySpeed ? ' km/h' : '')
  const paceLabel = paceText(pace) + ' min/km'
  const speedLabel = (bySpeed ? mode.interval(current) : treadmillSpeed(pace)) + ' km/h'
  const starred = favorites.includes(pace)

  function toggleFavorite(value: number) {
    const next = favorites.includes(value)
      ? favorites.filter((n) => n !== value)
      : [value, ...favorites]
    setFavorites(next)
    try {
      localStorage.setItem(favoritesKey, JSON.stringify(next))
      setStorageError(false)
    } catch {
      setStorageError(true)
    }
  }

  function center(value: number, interval = step, unit = mode) {
    setScale({ mode: unit, anchor: value, step: interval })
    setIndex(0)
  }

  function select(value: number) {
    const list = wheel.current!
    const next = Math.max(first, Math.min(last, value))
    list.scrollTop = (next - first) * list.firstElementChild!.clientHeight
    setIndex(next)
  }

  useLayoutEffect(() => {
    const list = wheel.current!
    const picker = list.parentElement!
    // Fit an odd number of full rows so the selected one stays in the middle.
    function fitRows() {
      const height = picker.clientHeight
      const minRowHeight = 31
      const count = Math.max(3, 2 * Math.floor((height / minRowHeight - 1) / 2) + 1)
      const row = Math.floor(height / count)
      const index = Math.round(list.scrollTop / list.firstElementChild!.clientHeight)
      picker.style.setProperty('--row', row + 'px')
      picker.style.setProperty('--side', ((count - 1) / 2) * row + 'px')
      list.scrollTop = index * row
    }
    fitRows()
    const observer = new ResizeObserver(fitRows)
    observer.observe(picker)
    return () => observer.disconnect()
  }, [])

  useLayoutEffect(() => {
    const list = wheel.current!
    list.scrollTop = -first * list.firstElementChild!.clientHeight
  }, [scale, first])

  // Keep the full set of snap points stable during touch scrolling.
  const rows = useMemo(
    () =>
      Array.from({ length: last - first + 1 }, (_, offset) => {
        const row = first + offset
        const tick = origin + row * delta
        const value = !bySpeed && row === 0 ? anchor : mode.toPace(tick)
        return (
          <div key={row} className="speed-row" data-index={row}>
            <span>{bySpeed ? mode.interval(tick) : paceText(value)}</span>
            <span>{bySpeed ? paceText(value) : treadmillSpeed(value)}</span>
          </div>
        )
      }),
    [first, last, anchor, mode, origin, delta, bySpeed],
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
          <Button
            iconOnly
            aria-label="Swap pace and speed"
            title="Swap pace and speed"
            onClick={() => center(pace, other.steps[0], other)}
          >
            <ArrowLeftRight />
          </Button>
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
            aria-valuemin={mode.display(origin + (bySpeed ? last : first) * delta)}
            aria-valuemax={mode.display(origin + (bySpeed ? first : last) * delta)}
            aria-valuenow={mode.display(current)}
            aria-valuetext={bySpeed ? speedLabel + ', ' + paceLabel : paceLabel + ', ' + speedLabel}
            onScroll={(event) => {
              const list = event.currentTarget
              const index = Math.round(list.scrollTop / list.firstElementChild!.clientHeight)
              setIndex(Math.max(first, Math.min(last, first + index)))
            }}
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
            <span>{bySpeed ? mode.interval(current) : paceText(pace)}</span>
            <span>{bySpeed ? paceText(pace) : treadmillSpeed(pace)}</span>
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
