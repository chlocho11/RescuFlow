import { NavLink } from 'react-router'
import { House, Map, ClipboardList, Menu, Phone, Clock3 } from 'lucide-react'
import type { UserRole } from '../features/auth/roles'
import './CitizenNavigation.css'

export default function BottomNav({ role }: { role: UserRole }) {
  if (role === 'citizen') {
    return (
      <nav className="ch-nav" aria-label="Citizen navigation">
        <NavLink to="/citizen/home"><House aria-hidden="true" /><span>Home</span></NavLink>
        <NavLink to="/citizen/map"><Map aria-hidden="true" /><span>Map</span></NavLink>
        <NavLink className="ch-call" to="/citizen/sos" aria-label="Emergency help"><span className="ch-call-icon"><Phone aria-hidden="true" /></span><span>SOS</span></NavLink>
        <NavLink to="/citizen/request"><Clock3 aria-hidden="true" /><span>Track</span></NavLink>
        <NavLink to="/citizen/account"><Menu aria-hidden="true" /><span>More</span></NavLink>
      </nav>
    )
  }
  const items = [
    { path: 'home', label: 'Home', icon: House },
    { path: 'map', label: 'Map', icon: Map },
    { path: 'missions', label: 'Missions', icon: ClipboardList },
    { path: 'account', label: 'More', icon: Menu },
  ]

  return (
    <nav className="bottom-nav" aria-label="Volunteer navigation">
      {items.map(({ path, label, icon: Icon }) => (
        <NavLink key={path} to={`/${role}/${path}`}>
          <Icon aria-hidden="true" /><span>{label}</span>
        </NavLink>
      ))}
    </nav>
  )
}
