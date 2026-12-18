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
