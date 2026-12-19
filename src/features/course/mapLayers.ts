import L from 'leaflet'
import { pointAt } from '../../domain/course'
import { displayDistance, unitLength, type GpxCourse, type Unit } from '../../domain/model'

export function markerLayer(map: L.Map, course: GpxCourse, unit: Unit) {
  const layer = L.layerGroup()
  const at = (km: number) => L.latLng(pointAt(course.points, km))
  const start = at(0),
    finish = at(course.distance)
  const nearby = map.latLngToLayerPoint(start).distanceTo(map.latLngToLayerPoint(finish)) < 26
  const pin = (p: L.LatLng, kind: string, size: number, text = '') => {
    const icon = L.divIcon({ className: 'pin ' + kind, html: text, iconSize: [size, size] })
    L.marker(p, { icon, interactive: false, keyboard: false }).addTo(layer)
  }
  pin(start, 'start' + (nearby ? ' joined' : ''), 24)
  pin(finish, 'finish' + (nearby ? ' joined' : ''), 26)
  const count = displayDistance({ course, unit })
  const small = map.getSize().x < 500
  const maxLabels = small ? 5 : 10
  const spacing = [0.5, 1, 2, 5, 10, 20, 50, 100].find((n) => count / n <= maxLabels) ?? 100
  const used = [start, finish].map((p) => map.latLngToLayerPoint(p))
  for (let n = spacing; n < count; n += spacing) {
    const p = at(n * unitLength(unit)),
      screen = map.latLngToLayerPoint(p)
    if (used.some((other) => other.distanceTo(screen) < (small ? 25 : 33))) continue
    used.push(screen)
    pin(p, 'distance', n >= 100 ? 30 : small ? 20 : 25, String(n))
  }
  return layer
}

export function routeLine(course: GpxCourse) {
  const sections: L.LatLng[][] = [[]]
  for (const p of course.points) {
    if (p.breakBefore) sections.push([])
    sections.at(-1)!.push(L.latLng(p))
  }
  const route = L.polyline(sections, {
    color: '#6441fc',
    weight: 4.5,
    interactive: false,
    smoothFactor: 0.65,
  })
  const casing = L.polyline(sections, {
    color: '#fff',
    weight: 8,
    opacity: 0.94,
    interactive: false,
    smoothFactor: 0.65,
  })
  return { route, casing }
}
