import { Activity, useState } from 'react'
import type { Plan } from '../../domain/model'
import { clock } from '../../domain/format'
import { halfTimes, type Split } from '../../domain/pacing'
import { CourseMap } from './CourseMap'
import { Comparison } from '../planner/Comparison'
import { Profile } from './Profile'

interface Props {
  plan: Plan
  splits: Split[]
  comparing: boolean
  onCloseCompare: () => void
  onApply: (variant: Pick<Plan, 'strategy' | 'splitPercent' | 'overrides'>) => void
  online: boolean
  highlighted: number | null
}

export function CoursePanel({
  plan,
  splits,
  online,
  comparing,
  onCloseCompare,
  onApply,
  highlighted,
}: Props) {
  // Keep high-frequency chart pointer updates local to the two linked views.
  const [position, setPosition] = useState<number | null>(null)
  const { course, unit } = plan
  const cursor = highlighted ?? position ?? (comparing ? course.distance / 2 : null)
  const { first, second } = halfTimes(splits)
  const difference = Math.abs(first - second)
  return (
    <div className="panel course-panel">
      {course.source === 'gpx' && (
        <CourseMap course={course} unit={unit} cursor={cursor} online={online} />
      )}
      {comparing && (
        <Comparison
          plan={plan}
          cursor={cursor ?? course.distance / 2}
          onCursor={setPosition}
          onClose={onCloseCompare}
          onApply={onApply}
        />
      )}
      <Activity mode={comparing ? 'hidden' : 'visible'}>
        <Profile
          course={course}
          unit={unit}
          splits={splits}
          cursor={cursor}
          onCursor={setPosition}
        />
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
      </Activity>
    </div>
  )
}
