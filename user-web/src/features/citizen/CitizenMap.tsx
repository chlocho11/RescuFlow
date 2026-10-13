import { useCallback, useMemo, useState } from 'react'
import { Bell, ChevronDown, ChevronRight, LocateFixed, MapPin, X } from 'lucide-react'
import BottomNav from '../../shared/BottomNav'
import CitizenMapCanvas from './CitizenMapCanvas'
import { cases, floodAlerts, floodLayers, floodZones, radarZones, shelters } from './citizenMapData'
import type { FloodLayer, MapMode, Urgency } from './citizenMapData'
import './CitizenMap.css'

export default function CitizenMap() {
  const [mode, setMode] = useState<MapMode>('Flood')
  const [layer, setLayer] = useState<FloodLayer>('Flood Alert')
  const [filter, setFilter] = useState<Urgency | 'All'>('All')
  const [selected, setSelected] = useState<string | null>(null)
  const [expanded, setExpanded] = useState(false)
  const [recenter, setRecenter] = useState(0)
  const places = useMemo(() => mode === 'Cases' ? cases.filter((place) => filter === 'All' || place.urgency === filter) : layer === 'Shelter' ? shelters : layer === 'Flood Alert' ? floodAlerts : [], [mode, layer, filter])
  const zones = mode === 'Cases' ? [] : layer === 'Rain Radar' ? radarZones : layer === 'Typhoon' ? [] : floodZones
  const place = places.find((entry) => entry.id === selected)
  const selectPlace = useCallback((id: string) => { setSelected(id); setExpanded(true) }, [])

  function changeMode(next: MapMode) {
    setMode(next)
    setSelected(null)
    setExpanded(false)
  }

  return (
    <div className={`citizen-map ${expanded ? 'sheet-expanded' : ''}`}>
      <a className="skip-link" href="#map-content">Skip to map information</a>
      <CitizenMapCanvas places={places} zones={zones} selected={selected} onSelect={selectPlace} recenter={recenter} expanded={expanded} />
      <header className="cm-top">
        <div className="cm-location"><MapPin aria-hidden="true" /><span>Subang Jaya, Selangor</span></div>
        <button className="cm-icon" type="button" aria-label="Show flood alerts" onClick={() => { changeMode('Flood'); setLayer('Flood Alert'); setExpanded(true) }}><Bell aria-hidden="true" /></button>
      </header>
      <div className="cm-mode" role="group" aria-label="Map mode">
        {(['Flood', 'Cases'] as const).map((value) => <button key={value} type="button" aria-pressed={mode === value} onClick={() => changeMode(value)}>{value}</button>)}
      </div>
      {mode === 'Cases' && <div className="cm-filters" role="group" aria-label="Case urgency">
        {(['All', 'High', 'Moderate', 'Low'] as const).map((value) => <button key={value} type="button" aria-pressed={filter === value} onClick={() => { setFilter(value); setSelected(null) }}>{value}</button>)}
      </div>}
      <button className={`cm-recenter cm-icon ${expanded ? 'sheet-open' : ''}`} type="button" aria-label="Recenter on current location" onClick={() => setRecenter((value) => value + 1)}><LocateFixed aria-hidden="true" /></button>
      <span className="sr-only" role="status">{recenter > 0 ? 'Map centred on Subang Jaya.' : ''}</span>

      <section id="map-content" className={`cm-sheet ${expanded ? 'expanded' : 'collapsed'}`} aria-label="Map information">
        <button className="cm-handle" type="button" aria-label={expanded ? 'Collapse map information' : 'Expand map information'} aria-expanded={expanded} onClick={() => setExpanded((value) => !value)}><span /></button>
        {mode === 'Flood' && <div className="cm-layers" role="group" aria-label="Flood layers">{floodLayers.map((value) => <button key={value} type="button" aria-pressed={layer === value} onClick={() => { setLayer(value); setSelected(null); setExpanded(true) }}>{value}</button>)}</div>}
        <div className="cm-sheet-heading"><h1>{place ? place.title : mode === 'Cases' ? 'Rescue cases near you' : layer === 'Shelter' ? 'Shelters Near You' : layer === 'Rain Radar' ? 'Rain Radar' : layer === 'Typhoon' ? 'Weather advisory' : 'Flood alerts near you'}</h1><button type="button" className="cm-icon" aria-label={place ? 'Back to map list' : expanded ? 'Collapse details' : 'Expand details'} onClick={() => { if (place) setSelected(null); else setExpanded((value) => !value) }}>{place ? <X aria-hidden="true" /> : <ChevronDown aria-hidden="true" />}</button></div>
        <div className="cm-sheet-content" hidden={!expanded}>
          {place ? <div className="cm-place-detail">
            {place.urgency && <span className={`cm-urgency ${place.urgency.toLowerCase()}`}>{place.urgency} urgency</span>}
            <p>{place.summary}</p>
            <dl>{place.people && <div><dt>People reported</dt><dd>{place.people}</dd></div>}{place.emergency && <div><dt>Emergency type</dt><dd>{place.emergency}</dd></div>}{place.distance && <div><dt>Distance</dt><dd>{place.distance}</dd></div>}</dl>
            {place.kind === 'case' && <p className="cm-privacy-note">Approximate area only. Personal details are private.</p>}
          </div> : places.length > 0 ? <div className="cm-list">{places.map((entry) => <button type="button" key={entry.id} aria-label={entry.distance ? `${entry.title}, ${entry.distance}` : entry.title} onClick={() => selectPlace(entry.id)}><span>{entry.urgency && <small className={`cm-urgency ${entry.urgency.toLowerCase()}`}>{entry.urgency} urgency</small>}<strong>{entry.title}</strong>{entry.people && <small>{entry.people} people · {entry.emergency}</small>}</span>{entry.distance && <span className="cm-distance">{entry.distance}</span>}<ChevronRight aria-hidden="true" /></button>)}</div> : <p>{mode === 'Cases' ? 'No cases match this filter.' : layer === 'Rain Radar' ? 'Rainfall areas are shown on the map. Heavy rain is expected over the next 3 hours.' : 'No typhoon advisory for this area.'}</p>}
        </div>
        {!expanded && <p className="cm-sheet-hint">{places.length} {mode === 'Cases' ? 'cases' : layer === 'Shelter' ? 'shelters' : 'alerts'} nearby · Expand for details</p>}
      </section>
      <BottomNav role="citizen" />
    </div>
  )
}
