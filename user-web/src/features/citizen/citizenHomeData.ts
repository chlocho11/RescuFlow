// Local fixtures for Citizen Home only. Replace with verified service data during integration.
export const citizenHomeData = {
  location: 'Subang Jaya, Selangor',
  updated: '09:00',
  risk: 'Moderate',
  rainfall: 32,
  waterLevel: 1.5,
  forecast: [
    { time: '1PM', condition: 'Heavy', amount: 46 },
    { time: '2PM', condition: 'Heavy', amount: 40 },
    { time: '3PM', condition: 'Moderate', amount: 29 },
    { time: '4PM', condition: 'Moderate', amount: 25 },
    { time: '5PM', condition: 'Light', amount: 16 },
    { time: '6PM', condition: 'Light', amount: 12 },
  ],
  nearby: [
    { name: 'Puchong', rain: '14 mm', risk: 'Low' },
    { name: 'Petaling Jaya', rain: '22 mm', risk: 'Moderate' },
    { name: 'Klang', rain: '28 mm', risk: 'Moderate' },
  ],
  updates: [
    { title: 'Water level rising in Subang Jaya', description: 'Water level at SS15 has risen to 1.5m.', time: '09:00', kind: 'water' },
    { title: 'Heavy rain warning', description: 'Heavy rain expected over the next 3 hours.', time: '08:50', kind: 'rain' },
    { title: 'Flood risk in nearby areas', description: 'Puchong, Petaling Jaya and Klang: check local conditions.', time: '08:30', kind: 'area' },
  ],
  preparedness: [
    { title: 'Before', summary: 'Get family and documents ready.', detail: 'Keep essential supplies, medication and important documents ready.' },
    { title: 'During', summary: 'Stay safe as water rises.', detail: 'Follow local alerts and evacuation instructions. Use I Need Help to request rescue.' },
    { title: 'After', summary: 'Recover safely, avoid hazards.', detail: 'Follow local authorities’ guidance before returning home.' },
  ],
}
