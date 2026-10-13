/// <reference types="google.maps" />
import { useEffect, useRef, useState } from 'react'
import { importLibrary, setOptions } from '@googlemaps/js-api-loader'
import { currentLocation, mapBounds, floodZones } from './citizenMapData'
import type { MapPlace } from './citizenMapData'
import mapArtwork from './citizen-map-base.svg'

const apiKey = import.meta.env.VITE_GOOGLE_MAPS_API_KEY?.trim()
const mapId = import.meta.env.VITE_GOOGLE_MAPS_MAP_ID?.trim()
const configured = Boolean(apiKey && mapId)

function point(position: { lat: number; lng: number }) {
  return {
    x: ((position.lng - mapBounds.west) / (mapBounds.east - mapBounds.west)) * 100,
    y: ((mapBounds.north - position.lat) / (mapBounds.north - mapBounds.south)) * 100,
  }
}

function markerClass(place: MapPlace) {
  return `cm-marker ${place.kind} ${place.urgency?.toLowerCase() ?? ''}`
}

function markerLabel(place: MapPlace) {
  return `${place.kind === 'case' ? `${place.urgency} urgency case` : place.kind === 'shelter' ? 'Shelter' : 'Flood alert'}: ${place.title}`
}

export default function CitizenMapCanvas({ places, zones, selected, onSelect, recenter, expanded }: {
  places: MapPlace[]
  zones: typeof floodZones
  selected: string | null
  onSelect: (id: string) => void
  recenter: number
  expanded: boolean
}) {
  const container = useRef<HTMLDivElement>(null)
  const [map, setMap] = useState<google.maps.Map | null>(null)
  const [failed, setFailed] = useState(false)
  const [retry, setRetry] = useState(0)

  useEffect(() => {
    if (!map) return
    const bounds = new google.maps.LatLngBounds()
    bounds.extend(currentLocation)
    places.forEach((place) => bounds.extend(place.position))
    if (places.length) map.fitBounds(bounds, { top: 180, right: 48, bottom: expanded ? 340 : 240, left: 48 })
  }, [map, places, expanded])

  useEffect(() => {
    if (!configured || !container.current) return
    let cancelled = false
    setFailed(false)
    setOptions({ key: apiKey!, v: 'weekly' })
    Promise.all([importLibrary('maps'), importLibrary('marker')]).then(([library]) => {
      if (cancelled || !container.current) return
      const { Map } = library as google.maps.MapsLibrary
      setMap(new Map(container.current, {
        center: currentLocation, zoom: 13, mapId,
        disableDefaultUI: true, zoomControl: true, clickableIcons: false,
        gestureHandling: 'greedy',
      }))
    }).catch(() => { if (!cancelled) setFailed(true) })
    return () => { cancelled = true }
  }, [retry])

  useEffect(() => {
    if (!map) return
    const markers = places.map((place) => {
      const button = document.createElement('button')
      button.type = 'button'
      button.className = `${markerClass(place)} ${selected === place.id ? 'selected' : ''}`
      button.textContent = place.kind === 'shelter' ? '⌂' : '!'
      button.setAttribute('aria-label', markerLabel(place))
      button.onclick = () => onSelect(place.id)
      const marker = new google.maps.marker.AdvancedMarkerElement({ map, position: place.position, title: markerLabel(place) })
      marker.append(button)
      return marker
    })
    const locationDot = document.createElement('span')
    locationDot.className = 'cm-current-dot'
    locationDot.setAttribute('aria-label', 'Current location')
    const current = new google.maps.marker.AdvancedMarkerElement({ map, position: currentLocation, title: 'Current location' })
    current.append(locationDot)
    const polygons = zones.map((zone) => new google.maps.Polygon({ map, paths: zone.path, fillColor: zone.colour, fillOpacity: 0.22, strokeColor: zone.colour, strokeOpacity: 0.45, strokeWeight: 1, clickable: false }))
    return () => { markers.forEach((marker) => { marker.map = null }); current.map = null; polygons.forEach((polygon) => polygon.setMap(null)) }
  }, [map, places, zones, selected, onSelect])

  useEffect(() => {
    if (map && recenter > 0) { map.panTo(currentLocation); map.setZoom(13) }
  }, [map, recenter])

  const locationPoint = point(currentLocation)
  return (
    <>
      <div ref={container} className="cm-basemap" aria-label="Area map" />
      {(!map || failed) && (
        <div className="cm-static-map">
          <img src={mapArtwork} alt="Subang Jaya area streets and waterways" />
          <div className="cm-static-domain">
          <svg className="cm-zone-layer" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">
            {zones.map((zone, index) => <polygon key={index} points={zone.path.map((position) => { const p = point(position); return `${p.x},${p.y}` }).join(' ')} fill={zone.colour} fillOpacity="0.22" stroke={zone.colour} strokeWidth="0.2" />)}
          </svg>
          <span className="cm-current-dot cm-position" style={{ left: `${locationPoint.x}%`, top: `${locationPoint.y}%` }} aria-label="Current location" />
          {places.map((place) => {
            const p = point(place.position)
            return <button key={place.id} type="button" className={`${markerClass(place)} cm-position ${selected === place.id ? 'selected' : ''}`} style={{ left: `${p.x}%`, top: `${p.y}%` }} aria-label={markerLabel(place)} aria-pressed={selected === place.id} onClick={() => onSelect(place.id)}>{place.kind === 'shelter' ? '⌂' : '!'}</button>
          })}
          </div>
        </div>
      )}
      {failed && <div className="cm-load-error" role="status">Map unavailable. <button type="button" onClick={() => setRetry((value) => value + 1)}>Try again</button></div>}
    </>
  )
}
