import { useEffect, useRef, useState } from 'react'
import L from 'leaflet'
import { Expand, LocateFixed, Minus, Plus, Shrink } from 'lucide-react'
import { Dialog } from '../../components/Dialog'
import type { GpxCourse, Unit } from '../../domain/model'
import { pointAt } from '../../domain/course'
import { markerLayer, routeLine } from './mapLayers'

interface Props {
  course: GpxCourse
  unit: Unit
  cursor: number | null
  online: boolean
  expanded?: boolean
  onShrink?: () => void
}

export function CourseMap({ course, unit, cursor, online, expanded, onShrink }: Props) {
  const [big, setBig] = useState(false)
  const [moved, setMoved] = useState(false)
  const [offline, setOffline] = useState(false)
  const container = useRef<HTMLDivElement>(null)
  const controls = useRef<{ map: L.Map; fit: () => void; indicator: L.CircleMarker }>(null)
  useEffect(() => {
    const map = L.map(container.current!, {
      attributionControl: false,
      zoomControl: false,
      scrollWheelZoom: false,
      zoomSnap: 0.05,
      zoomDelta: 0.75,
      maxZoom: 19,
      zoomAnimation: false,
    })
    L.control.attribution({ prefix: false }).addTo(map)
    if (online) {
      L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', {
        attribution: '© <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>',
        maxZoom: 19,
      })
        .on('tileerror', () => setOffline(true))
        .on('tileload', () => setOffline(false))
        .addTo(map)
    }
    const { route, casing } = routeLine(course)
    casing.addTo(map)
    route.addTo(map)
    const indicator = L.circleMarker([0, 0], {
      pane: 'tooltipPane',
      radius: 7,
      color: '#fff',
      weight: 3,
      fillColor: '#5032ef',
      fillOpacity: 1,
      interactive: false,
    })
    function fit() {
      map.invalidateSize()
      map.setMinZoom(0)
      map.fitBounds(route.getBounds(), {
        padding: [map.getSize().x < 550 ? 32 : 60, 45],
        animate: false,
      })
      map.setMinZoom(Math.max(0, map.getZoom() - 2))
      setMoved(false)
    }
    fit()
    controls.current = { map, fit, indicator }
    let markers = markerLayer(map, course, unit).addTo(map)
    map.on('dragstart zoomstart', () => setMoved(true))
    map.on('moveend resize', () => {
      markers.remove()
      markers = markerLayer(map, course, unit).addTo(map)
    })
    const observer = new ResizeObserver(fit)
    observer.observe(container.current!)
    return () => {
      observer.disconnect()
      map.remove()
      controls.current = null
    }
  }, [course, unit, online])

  useEffect(() => {
    if (!controls.current) return
    const { indicator, map } = controls.current
    if (cursor === null) indicator.remove()
    else indicator.setLatLng(pointAt(course.points, cursor)).addTo(map)
  }, [course, cursor, online, unit])
  return (
    <div className="map-frame">
      <div
        className="map-surface"
        ref={container}
        role="region"
        aria-label="Course map. Use the arrow keys to pan and plus or minus to zoom."
      />
      <div className="map-actions">
        <button
          aria-label={expanded ? 'Close expanded map' : 'Expand map'}
          title={expanded ? 'Close' : 'Expand map'}
          onClick={() => (expanded ? onShrink?.() : setBig(true))}
        >
          {expanded ? <Shrink /> : <Expand />}
        </button>
        {moved && (
          <button
            aria-label="Fit course"
            title="Fit course"
            onClick={() => controls.current?.fit()}
          >
            <LocateFixed />
          </button>
        )}
        <div>
          <button aria-label="Zoom in" onClick={() => controls.current?.map.zoomIn()}>
            <Plus />
          </button>
          <button aria-label="Zoom out" onClick={() => controls.current?.map.zoomOut()}>
            <Minus />
          </button>
        </div>
      </div>
      {(!online || offline) && (
        <small className="map-message">
          {offline && online ? 'Street tiles unavailable' : 'Offline route view'}
        </small>
      )}
      {big && (
        <Dialog title="Course map" size="map" onClose={() => setBig(false)}>
          <CourseMap
            course={course}
            unit={unit}
            cursor={cursor}
            online={online}
            expanded
            onShrink={() => setBig(false)}
          />
        </Dialog>
      )}
    </div>
  )
}
