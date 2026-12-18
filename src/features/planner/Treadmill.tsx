import { useLayoutEffect, useMemo, useRef, useState } from 'react'
import { ArrowDown, ArrowUp, ChevronsDown, ChevronsUp, Star, X } from 'lucide-react'
import { Button } from '../../components/Button'
import { paceText, treadmillSpeed } from '../../domain/format'
import '../../styles/treadmill.css'

const min = 120
const max = 1200
const favoritesKey = 'pacelab-treadmill-favorites-v1'

function readFavorites(): number[] {
  try {
    const saved = JSON.parse(localStorage.getItem(favoritesKey) ?? '[]')
    if (Array.isArray(saved))
      return saved.filter((n) => Number.isInteger(n) && n >= min && n <= max)
  } catch {
    // The converter also works without browser storage.
  }
  return []
}

export function Treadmill() {
  const [favorites, setFavorites] = useState(readFavorites)
  const [storageError, setStorageError] = useState(false)
  const [pace, setPace] = useState(300)
  const [scale, setScale] = useState({ origin: 300, step: 1 })
  const wheel = useRef<HTMLDivElement>(null)
  const { origin, step } = scale
  // Anchor the new intervals at the selected pace, even for an odd second.
  const first = min + ((origin - min) % step)
  const last = max - ((max - first) % step)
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

  function center(value: number) {
    setScale({ origin: value, step })
    setPace(value)
  }

  function select(value: number) {
    const list = wheel.current!
    const next = Math.max(first, Math.min(last, value))
    list.scrollTop = ((next - first) / step) * list.firstElementChild!.clientHeight
    setPace(next)
  }

  useLayoutEffect(() => {
    const list = wheel.current!
    const picker = list.parentElement!
    // Fit an odd number of full rows so the selected one stays in the middle.
    function fitRows() {
      const height = picker.clientHeight
      const count = Math.max(3, 2 * Math.floor((height - 36) / 72) + 1)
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
    list.scrollTop = ((scale.origin - first) / scale.step) * list.firstElementChild!.clientHeight
  }, [scale, first])

  // Keep the full set of snap points stable during touch scrolling.
  const rows = useMemo(
    () =>
      Array.from({ length: (last - first) / step + 1 }, (_, index) => {
        const value = first + index * step
        return (
          <div key={value} className="speed-row" data-pace={value}>
            <span>{paceText(value)}</span>
            <span>{treadmillSpeed(value)}</span>
          </div>
        )
      }),
    [first, last, step],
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
          <span>Pace (min/km)</span>
          <span>Speed (km/h)</span>
        </div>
        <div className="pace-picker">
          <div
            className="pace-wheel"
            ref={wheel}
            role="slider"
            aria-label="Pace"
            tabIndex={0}
            aria-orientation="vertical"
            aria-valuemin={first}
            aria-valuemax={last}
            aria-valuenow={pace}
            aria-valuetext={paceText(pace) + ' min/km, ' + treadmillSpeed(pace) + ' km/h'}
            onScroll={(event) => {
              const list = event.currentTarget
              const index = Math.round(list.scrollTop / list.firstElementChild!.clientHeight)
              setPace(Math.max(first, Math.min(last, first + index * step)))
            }}
            onClick={(event) => {
              const row = (event.target as HTMLElement).closest<HTMLElement>('[data-pace]')
              if (row) select(Number(row.dataset.pace))
            }}
            onKeyDown={(event) => {
              const values: Record<string, number> = {
                ArrowUp: pace - step,
                ArrowDown: pace + step,
                ArrowLeft: pace - step,
                ArrowRight: pace + step,
                PageUp: pace - 10 * step,
                PageDown: pace + 10 * step,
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
            <span>{paceText(pace)}</span>
            <span>{treadmillSpeed(pace)}</span>
          </div>
        </div>
        <div className="pace-actions">
          <Button disabled={pace === first} onClick={() => select(pace - step)}>
            <ArrowUp /> Faster
          </Button>
          <Button
            aria-label="Faster by 0:30"
            disabled={pace - 30 < min}
            onClick={() => center(pace - 30)}
          >
            <ChevronsUp /> 0:30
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
            aria-label="Slower by 0:30"
            disabled={pace + 30 > max}
            onClick={() => center(pace + 30)}
          >
            0:30 <ChevronsDown />
          </Button>
          <Button disabled={pace === last} onClick={() => select(pace + step)}>
            Slower <ArrowDown />
          </Button>
        </div>
        <div className="pace-step">
          <strong>Step</strong>
          <div className="view-options" role="group" aria-label="Pace step">
            {[1, 5, 10, 15, 30, 60].map((value) => (
              <button
                key={value}
                aria-pressed={step === value}
                onClick={() => setScale({ origin: pace, step: value })}
              >
                {paceText(value)}
              </button>
            ))}
          </div>
        </div>
      </section>
    </main>
  )
}
