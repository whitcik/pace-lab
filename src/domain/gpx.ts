import { distanceKm, makeCourse, pointAt } from './course'
import { defaultInterval, defaultSplitPercent, type Plan, type Unit, type Point } from './model'

export const maxFileSize = 10 * 1024 * 1024

function numeric(text: string | null | undefined) {
  return text?.trim() ? Number(text) : NaN
}

function completeElevations(segment: Point[]) {
  const known = segment.filter((p) => Number.isFinite(p.elevation))
  if (known.length < 2) return false
  for (const p of segment) {
    if (!Number.isFinite(p.elevation)) {
      p.elevation = p.km <= known[0].km ? known[0].elevation : pointAt(known, p.km).elevation
    }
  }
  return true
}

// Smooth GPS noise over ±30 m. Keep endpoints and original distances for split calculations.
function smooth(points: Point[]) {
  const start = points[0].km
  const end = points.at(-1)!.km
  return points.map((p) => {
    const span = Math.min(0.03, p.km - start, end - p.km)
    if (!span) return p
    const elevation =
      (pointAt(points, p.km - span).elevation +
        2 * p.elevation +
        pointAt(points, p.km + span).elevation) /
      4
    return { ...p, elevation }
  })
}

export function parseGpx(xml: string, fileName: string) {
  if (/<!DOCTYPE/i.test(xml))
    throw new Error('GPX files with document type declarations are unsupported.')
  const doc = new DOMParser().parseFromString(xml, 'application/xml')
  if (doc.querySelector('parsererror') || doc.documentElement.localName !== 'gpx') {
    throw new Error('Invalid GPX. Choose an XML file with a GPX track or route.')
  }
  const tracks = Array.from(doc.getElementsByTagNameNS('*', 'trkseg'))
  const groups = tracks.length ? tracks : Array.from(doc.getElementsByTagNameNS('*', 'rte'))
  const nameNode = tracks.length ? tracks[0].parentElement : groups[0]
  const title = Array.from(nameNode?.children ?? [])
    .find((el) => el.localName === 'name')
    ?.textContent?.trim()
  const name = (title || fileName.replace(/\.gpx$/i, '').trim() || 'Imported route').slice(0, 80)
  const points: Point[] = []
  let km = 0,
    hasElevation = true
  for (const group of groups) {
    const segment: Point[] = []
    for (const node of Array.from(group.children)) {
      if (node.localName !== (tracks.length ? 'trkpt' : 'rtept')) continue
      const lat = numeric(node.getAttribute('lat'))
      let lng = numeric(node.getAttribute('lon'))
      if (!(Math.abs(lat) <= 90 && Math.abs(lng) <= 180))
        throw new Error('The GPX contains invalid coordinates.')
      const elevation = numeric(
        Array.from(node.children).find((el) => el.localName === 'ele')?.textContent,
      )
      const prev = segment.at(-1)
      if (prev) {
        // Unwrap the antimeridian so short crossings do not span the map.
        lng += 360 * Math.round((prev.lng - lng) / 360)
        const step = distanceKm(prev, { lat, lng })
        if (step < 0.00001) continue
        km += step
      }
      segment.push({ lat, lng, elevation, km })
    }
    if (segment.length < 2) continue
    if (points.length) segment[0].breakBefore = true
    if (!completeElevations(segment)) hasElevation = false
    for (const point of hasElevation ? smooth(segment) : segment) points.push(point)
  }
  if (!points.length)
    throw new Error('No usable track or route. Include at least two distinct points.')
  if (km < 0.1 || km > 500) throw new Error('Choose a course between 100 m and 500 km long.')
  if (!hasElevation) for (const p of points) p.elevation = 0
  return { name, course: makeCourse(points, hasElevation) }
}

export function newGpxPlan(xml: string, fileName: string, unit: Unit): Plan {
  const { name, course } = parseGpx(xml, fileName)
  return {
    name,
    course,
    unit,
    interval: defaultInterval(course, unit),
    overrides: {},
    target: Math.round(course.distance * 330),
    strategy: course.hasElevation ? 'terrain' : 'even',
    splitPercent: defaultSplitPercent,
  }
}
