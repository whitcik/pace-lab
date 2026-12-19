import { expect, it } from 'vitest'
import { paceScale, speedScale, wheelRange } from './treadmill'

it('keeps the selected speed exact when centering the pace wheel', () => {
  const speed = wheelRange({ mode: speedScale, anchor: 235, step: 1 })
  const { pace } = speed.rowAt(0)
  expect(speed.rowAt(0)).toMatchObject({ primary: '15.3', secondary: '3:55' })
  expect(speed.rowAt(-1).primary).toBe('15.4')

  const converted = wheelRange({ mode: paceScale, anchor: pace, step: 5 })
  expect(converted.rowAt(0)).toMatchObject({ pace, primary: '3:55', secondary: '15.30' })
  expect(converted.rowAt(-1).pace).toBe(230)
  expect(converted.rowAt(1).pace).toBe(240)
})

it('only offers complete steps on either side of the selected speed', () => {
  const wheel = wheelRange({ mode: speedScale, anchor: 300, step: 50 })
  expect(wheel.min).toBe(7)
  expect(wheel.max).toBe(27)
  expect(wheel.rowAt(wheel.first).primary).toBe('27.0')
  expect(wheel.rowAt(wheel.last).primary).toBe('7.0')
})
