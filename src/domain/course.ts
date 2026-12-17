import type { GpxCourse, Point } from './model'

const radians = Math.PI / 180

export function distanceKm(a: Pick<Point, 'lat' | 'lng'>, b: Pick<Point, 'lat' | 'lng'>) {
  const h =
    Math.sin(((b.lat - a.lat) * radians) / 2) ** 2 +
    Math.cos(a.lat * radians) *
      Math.cos(b.lat * radians) *
      Math.sin(((b.lng - a.lng) * radians) / 2) ** 2
  return 12742 * Math.asin(Math.min(1, Math.sqrt(h)))
}

function upperPointIndex(points: Point[], km: number) {
  let lo = 0,
    hi = points.length - 1
  while (hi - lo > 1) {
    const mid = (hi + lo) >> 1
    if (points[mid].km < km) lo = mid
    else hi = mid
  }
  return hi
}

/** Interpolate by distance so split boundaries do not depend on device sample frequency. */
export function pointAt(points: Point[], km: number): Point {
  if (km <= points[0].km) return points[0]
  if (km >= points.at(-1)!.km) return points.at(-1)!
  const hi = upperPointIndex(points, km)
  const a = points[hi - 1],
    b = points[hi]
  const t = (km - a.km) / (b.km - a.km)
  return {
    km,
    lat: a.lat + t * (b.lat - a.lat),
    lng: a.lng + t * (b.lng - a.lng),
    elevation: a.elevation + t * (b.elevation - a.elevation),
  }
}

export function makeCourse(points: Point[], hasElevation: boolean): GpxCourse {
  let gain = 0,
    loss = 0
  for (let i = 1; i < points.length; i++) {
    if (points[i].breakBefore) continue
    const change = points[i].elevation - points[i - 1].elevation
    gain += Math.max(0, change)
    loss += Math.max(0, -change)
  }
  return { source: 'gpx', points, hasElevation, gain, loss, distance: points.at(-1)!.km }
}

/** Percent grade averaged over a 200 m window. */
export function gradeAt(course: GpxCourse, km: number) {
  const from = pointAt(course.points, km - 0.1)
  const to = pointAt(course.points, km + 0.1)
  let rise = to.elevation - from.elevation
  // Two GPX segments can share a cumulative distance at different altitudes.
  const points = course.points
  for (let i = upperPointIndex(points, from.km); points[i].km < to.km; i++) {
    if (points[i].breakBefore) rise -= points[i].elevation - points[i - 1].elevation
  }
  return rise / ((to.km - from.km) * 10)
}
