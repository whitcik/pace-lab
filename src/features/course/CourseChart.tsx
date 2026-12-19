import type { ReactNode } from 'react'
import type { Unit } from '../../domain/model'
import { distanceLabels } from './chartScale'

interface Props {
  unit: Unit
  distance: number
  ticks: number[]
  y: (value: number) => number
  formatTick: (value: number) => string
  children: ReactNode
}

export function CourseChart({ unit, distance, ticks, y, formatTick, children }: Props) {
  return (
    <div className="graph">
      {ticks.map((v) => (
        <div key={v} className="y-tick" style={{ top: y(v) + '%' }}>
          <span>{formatTick(v)}</span>
        </div>
      ))}
      {distanceLabels(distance).map((v) => (
        <div key={v} className="x-tick" style={{ left: (v / distance) * 100 + '%' }}>
          <span>
            {+v.toFixed(3)}
            {v === 0 ? ' ' + unit : ''}
          </span>
        </div>
      ))}
      {children}
    </div>
  )
}
