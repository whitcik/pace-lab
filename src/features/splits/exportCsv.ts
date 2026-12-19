import { clock, distanceText, paceText } from '../../domain/format'
import { unitLength, type Plan } from '../../domain/model'
import type { Split } from '../../domain/pacing'

export function exportCsv({ unit, course }: Plan, splits: Split[]) {
  const rows = splits.map((s) => [
    s.number,
    distanceText(s.end / unitLength(unit)),
    ...(course.hasElevation ? [Math.round(s.elevation), s.grade.toFixed(2)] : []),
    paceText(s.pace),
    clock(s.seconds),
    clock(s.elapsed),
  ])
  const header = [
    'Split',
    'Distance (' + unit + ')',
    ...(course.hasElevation ? ['Net elevation (m)', 'Grade (%)'] : []),
    'Pace (min/' + unit + ')',
    'Split time',
    'Cumulative time',
  ]
  const content = [header, ...rows].map((row) => row.join(',')).join('\r\n')
  const link = document.createElement('a')
  link.download = 'pacelab-splits.csv'
  link.href = URL.createObjectURL(new Blob([content], { type: 'text/csv;charset=utf-8' }))
  link.click()
  setTimeout(() => URL.revokeObjectURL(link.href), 1000)
}
