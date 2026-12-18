import { useState } from 'react'
import { Pencil, Route } from 'lucide-react'
import { Button } from '../../components/Button'
import { Dialog } from '../../components/Dialog'
import { distances, parseDistance } from '../../domain/distance'
import { distanceText } from '../../domain/format'
import { unitLength, type Unit } from '../../domain/model'

interface Props {
  km: number
  unit: Unit
  onDistance: (km: number) => void
}

export function DistancePicker({ km, unit, onDistance }: Props) {
  const [value, setValue] = useState<string>()
  const [error, setError] = useState(false)
  const current = distanceText(km / unitLength(unit))
  const custom = !distances.some((d) => d.km === km)
  return (
    <section className="panel distance-picker" aria-labelledby="distance-heading">
      <div className="distance-heading">
        <h2 id="distance-heading">Race distance</h2>
        <span>
          <Route /> {current} {unit}
        </span>
      </div>
      <div className="view-options distances" role="group" aria-label="Race distance">
        {distances.map((d) => (
          <button key={d.km} aria-pressed={km === d.km} onClick={() => onDistance(d.km)}>
            {d.label}
          </button>
        ))}
        <button
          aria-pressed={custom}
          aria-haspopup="dialog"
          onClick={() => {
            setValue(current)
            setError(false)
          }}
        >
          Custom {custom && <Pencil />}
        </button>
      </div>
      {value !== undefined && (
        <Dialog title="Custom distance" onClose={() => setValue(undefined)}>
          <form
            onSubmit={(e) => {
              e.preventDefault()
              const distance = value === current ? km : parseDistance(value, unit)
              if (distance === undefined) {
                setError(true)
                return
              }
              setValue(undefined)
              onDistance(distance)
            }}
          >
            <label className="field">
              Distance ({unit})
              <input
                autoFocus
                inputMode="decimal"
                value={value}
                onFocus={(e) => e.target.select()}
                onChange={(e) => {
                  setValue(e.target.value)
                  setError(false)
                }}
                aria-invalid={error}
                aria-describedby="distance-help"
              />
            </label>
            <p
              id="distance-help"
              role={error ? 'alert' : undefined}
              className={error ? 'error' : 'note'}
            >
              Enter a distance between {unit === 'km' ? '0.1 and 500 km' : '0.0622 and 310.6855 mi'}
              .
            </p>
            <div className="actions">
              <Button onClick={() => setValue(undefined)}>Cancel</Button>
              <Button variant="primary" type="submit">
                Apply distance
              </Button>
            </div>
          </form>
        </Dialog>
      )}
    </section>
  )
}
