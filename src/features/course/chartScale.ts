function tickInterval(range: number, count: number) {
  const scale = 10 ** Math.floor(Math.log10(range / count))
  return [1, 2, 2.5, 5, 10].find((n) => n * scale >= range / count)! * scale
}

export function distanceLabels(distance: number) {
  const interval = tickInterval(distance, 9)
  return Array.from({ length: Math.floor(distance / interval) + 1 }, (_, i) => i * interval)
}

export function chartScale(
  values: number[],
  metric: 'Pace' | 'Grade' | 'Elevation',
  minimumPadding = 10,
) {
  const pace = metric === 'Pace'
  const min = Math.min(...values),
    max = Math.max(...values)
  const padding = pace ? Math.max(minimumPadding, Math.round((max - min) * 0.1)) : 0
  const tick = tickInterval(max - min + 2 * padding || 3, 4)
  const step = metric === 'Grade' ? Math.max(0.1, tick) : Math.ceil(tick)
  const low = pace
    ? Math.max(0, Math.floor((min - padding) / step) * step)
    : Math.floor(min / step) * step - (max === min ? step : 0)
  const high = Math.ceil((max + padding) / step) * step + (!pace && max === min ? step : 0)
  const y = (value: number) => 100 - (100 * (value - low)) / (high - low)
  const ticks = Array.from(
    { length: Math.round((high - low) / step) + 1 },
    (_, i) => low + i * step,
  )
  return { min, max, low, high, ticks, y }
}
