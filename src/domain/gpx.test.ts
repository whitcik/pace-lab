// @vitest-environment jsdom
import { expect, it } from 'vitest'
import { newGpxPlan, parseGpx } from './gpx'
import { gradeAt, pointAt } from './course'
const route = '<gpx><rte><rtept lat="0" lon="0"/><rtept lat="0" lon="0.01"/></rte></gpx>'
it('reads routes without elevation', () => {
  const { course, name } = parseGpx(route, 'City.gpx')
  expect(name).toBe('City')
  expect(course.distance).toBeCloseTo(1.112)
  expect(course.hasElevation).toBe(false)
})
it('reads namespaced tracks, interpolates elevation and excludes inter-segment jumps', () => {
  const segment = (lat: number, height: number) =>
    `<trkseg><trkpt lat="${lat}" lon="0"><ele>${height}</ele></trkpt><trkpt lat="${lat}" lon=".005"/><trkpt lat="${lat}" lon=".01"><ele>${height + 10}</ele></trkpt></trkseg>`
  const { course, name } = parseGpx(
    `<gpx xmlns="http://www.topografix.com/GPX/1/1"><trk><name>Test</name>${segment(0, 10)}${segment(1, 100)}</trk></gpx>`,
    'a.gpx',
  )
  expect(name).toBe('Test')
  expect(course.distance).toBeCloseTo(2.224)
  expect(course.gain).toBeCloseTo(20)
  expect(gradeAt(course, 1.112)).toBeCloseTo(0.9)
  expect(pointAt(course.points, 0.556).elevation).toBeCloseTo(15)
})
it.each([
  '<html/>',
  '<gpx/>',
  '<!DOCTYPE x><gpx/>',
  route.replace('lat="0"', 'lat="91"'),
  route.replace('0.01', '0'),
])('rejects invalid GPX %s', (xml) => {
  expect(() => parseGpx(xml, 'route.gpx')).toThrow()
})
it('keeps the short path across the date line', () => {
  const { course } = parseGpx(
    '<gpx><rte><rtept lat="0" lon="179.99"/><rtept lat="0" lon="-179.99"/></rte></gpx>',
    'crossing.gpx',
  )
  expect(course.distance).toBeCloseTo(2.224)
  expect(pointAt(course.points, course.distance / 2).lng).toBeCloseTo(180)
})

it('initializes a flat imported plan with mile splits and a kilometer-based target', () => {
  const plan = newGpxPlan(route, 'City.gpx', 'mi')
  expect(plan).toMatchObject({
    name: 'City',
    unit: 'mi',
    interval: 0.05,
    strategy: 'even',
    overrides: {},
    target: Math.round(plan.course.distance * 330),
  })
})
