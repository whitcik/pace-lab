import { paceText } from './format'

export const paceScale = {
  name: 'Pace',
  label: 'Pace (min/km)',
  steps: [1, 5, 10, 15, 30, 60],
  jump: 30,
  min: 120,
  max: 1200,
  direction: 1,
  fromPace: Math.round,
  toPace: (seconds: number) => seconds,
  display: (seconds: number) => seconds,
  interval: paceText,
}

// Integer tenths keep speed steps exact. Faster rows are always above slower ones.
export const speedScale = {
  name: 'Speed',
  label: 'Speed (km/h)',
  steps: [1, 2, 5, 10, 20, 50],
  jump: 10,
  min: 30,
  max: 300,
  direction: -1,
  fromPace: (seconds: number) => Math.round(36000 / seconds),
  toPace: (speed: number) => 36000 / speed,
  display: (speed: number) => speed / 10,
  interval: (speed: number) => (speed / 10).toFixed(1),
}

export function treadmillSpeed(secondsPerKm: number): string {
  return (3600 / secondsPerKm).toFixed(2)
}

export interface Scale {
  mode: typeof paceScale | typeof speedScale
  anchor: number
  step: number
}

export function wheelRange({ mode, anchor, step }: Scale) {
  const bySpeed = mode === speedScale
  const origin = mode.fromPace(anchor)
  const delta = step * mode.direction
  const first = -Math.floor(Math.abs(origin - (bySpeed ? mode.max : mode.min)) / step)
  const last = Math.floor(Math.abs(origin - (bySpeed ? mode.min : mode.max)) / step)
  const tickAt = (index: number) => origin + index * delta

  function rowAt(index: number) {
    const tick = tickAt(index)
    // Only the center row in pace mode retains fractional seconds from a selected speed.
    const pace = !bySpeed && index === 0 ? anchor : mode.toPace(tick)
    const paceLabel = paceText(pace)
    const speedLabel = bySpeed ? mode.interval(tick) : treadmillSpeed(pace)
    return {
      tick,
      pace,
      primary: bySpeed ? speedLabel : paceLabel,
      secondary: bySpeed ? paceLabel : speedLabel,
    }
  }

  return {
    first,
    last,
    rowAt,
    min: mode.display(tickAt(bySpeed ? last : first)),
    max: mode.display(tickAt(bySpeed ? first : last)),
  }
}
