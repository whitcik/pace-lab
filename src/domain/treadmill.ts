import { paceText, treadmillSpeed } from './format'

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

// Integer hundredths keep speed steps exact. Faster rows are always above slower ones.
export const speedScale = {
  name: 'Speed',
  label: 'Speed (km/h)',
  steps: [10, 20, 50, 100, 200, 500],
  jump: 100,
  min: 300,
  max: 3000,
  direction: -1,
  fromPace: (seconds: number) => Math.round(Number(treadmillSpeed(seconds)) * 100),
  toPace: (speed: number) => 360000 / speed,
  display: (speed: number) => speed / 100,
  interval: (speed: number) => (speed / 100).toFixed(1),
}
