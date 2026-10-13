// Presentation fixtures only: approximate area centres, not victim GPS or operational priority rules.
export type MapMode = 'Flood' | 'Cases'
export type FloodLayer = 'Flood Alert' | 'Shelter' | 'Rain Radar' | 'Typhoon'
export type Urgency = 'High' | 'Moderate' | 'Low'
export type MapPlace = {
  id: string
  title: string
  position: { lat: number; lng: number }
  kind: 'shelter' | 'case' | 'alert'
  summary: string
  distance?: string
  urgency?: Urgency
  people?: number
  emergency?: string
}
export const currentLocation = { lat: 3.073, lng: 101.585 }
export const mapBounds = { north: 3.12, south: 3.01, west: 101.51, east: 101.67 }
export const floodLayers: FloodLayer[] = ['Flood Alert', 'Shelter', 'Rain Radar', 'Typhoon']
export const shelters: MapPlace[] = [
  { id: 's1', title: 'Dewan Camelia Putra Heights', position: { lat: 3.035, lng: 101.574 }, kind: 'shelter', distance: '3 km', summary: 'Temporary shelter. Check with local authorities for opening and capacity.' },
  { id: 's2', title: 'Masjid Al-Falah USJ 9', position: { lat: 3.048, lng: 101.587 }, kind: 'shelter', distance: '5.3 km', summary: 'Community shelter location. Bring essential medication and documents.' },
]
export const cases: MapPlace[] = [
  { id: 'c1', title: 'Subang Jaya', position: { lat: 3.081, lng: 101.57 }, kind: 'case', urgency: 'High', people: 4, emergency: 'Trapped by floodwater', summary: 'Household unable to leave as water rises. Area location only.', },
  { id: 'c2', title: 'USJ', position: { lat: 3.057, lng: 101.603 }, kind: 'case', urgency: 'Moderate', people: 2, emergency: 'Evacuation assistance', summary: 'Two people need assistance reaching a safe area.' },
  { id: 'c3', title: 'Putra Heights', position: { lat: 3.033, lng: 101.55 }, kind: 'case', urgency: 'Low', people: 3, emergency: 'Access affected by flooding', summary: 'Road access is affected. Three people reported in the area.' },
]
export const floodAlerts: MapPlace[] = [
  { id: 'a1', title: 'Water level rising · Subang Jaya', position: { lat: 3.085, lng: 101.612 }, kind: 'alert', summary: 'Water level 1.5 m and rising. Follow local flood alerts.' },
  { id: 'a2', title: 'Heavy rain · USJ', position: { lat: 3.047, lng: 101.557 }, kind: 'alert', summary: 'Heavy rain expected over the next 3 hours.' },
]
export const floodZones = [
  { colour: '#a86961', path: [{ lat: 3.093, lng: 101.60 }, { lat: 3.096, lng: 101.63 }, { lat: 3.069, lng: 101.625 }, { lat: 3.073, lng: 101.597 }] },
  { colour: '#7499b1', path: [{ lat: 3.079, lng: 101.551 }, { lat: 3.08, lng: 101.581 }, { lat: 3.055, lng: 101.592 }, { lat: 3.045, lng: 101.56 }] },
]
export const radarZones = [
  { colour: '#7499b1', path: [{ lat: 3.11, lng: 101.52 }, { lat: 3.11, lng: 101.58 }, { lat: 3.035, lng: 101.645 }, { lat: 3.015, lng: 101.605 }] },
]
