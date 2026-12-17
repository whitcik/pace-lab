import { useState } from 'react'
import type { Plan } from '../../domain/model'
import { clock } from '../../domain/format'
import { halfTimes, type Split } from '../../domain/pacing'
import { DistancePicker } from '../planner/DistancePicker'
import { CourseMap } from './CourseMap'
import { Profile } from './Profile'

interface Props {
  plan: Plan
  splits: Split[]
  online: boolean
  highlighted: number | null
  onDistance: (km: number) => void
}

export function CoursePanel({ plan, splits, online, highlighted, onDistance }: Props) {
  // Keep high-frequency chart pointer updates local to the two linked views.
  const [position, setPosition] = useState<number | null>(null)
  const { course, unit } = plan
  const cursor = position ?? highlighted
  const { first, second } = halfTimes(splits)
  const difference = Math.abs(first - second)
  return (
    <div className="panel course-panel">
      {course.source === 'gpx' ? (
        <CourseMap course={course} unit={unit} cursor={cursor} online={online} />
      ) : (
        <DistancePicker km={course.distance} unit={unit} onDistance={onDistance} />
      )}
      <Profile course={course} unit={unit} splits={splits} cursor={cursor} onCursor={setPosition} />
      {course.source === 'distance' && (
        <dl className="half-times">
          <div>
            <dt>First half</dt>
            <dd>{clock(first)}</dd>
          </div>
          <div>
            <dt>Second half</dt>
            <dd>{clock(second)}</dd>
          </div>
          <div>
            <dt>Difference</dt>
            <dd>
              {clock(difference, difference >= 3600)}
              {difference > 0 && <small>{second < first ? 'faster' : 'slower'}</small>}
            </dd>
          </div>
        </dl>
      )}
    </div>
  )
}
