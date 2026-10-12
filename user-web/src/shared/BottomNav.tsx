import { NavLink } from 'react-router'
import { House, Map, ClipboardList, UserRound } from 'lucide-react'
import type { UserRole } from '../features/auth/roles'

export default function BottomNav({ role }: { role: UserRole }) {
  const items = [
    { path: 'home', label: 'Home', icon: House },
    { path: 'map', label: 'Map', icon: Map },
    { path: role === 'citizen' ? 'request' : 'missions', label: role === 'citizen' ? 'Track' : 'Missions', icon: ClipboardList },
    { path: 'account', label: 'Account', icon: UserRound },
  ]

  return (
    <nav className="bottom-nav" aria-label={`${role === 'citizen' ? 'Citizen' : 'Volunteer'} navigation`}>
      {items.map(({ path, label, icon: Icon }) => (
        <NavLink key={path} to={`/${role}/${path}`}>
          <Icon aria-hidden="true" /><span>{label}</span>
        </NavLink>
      ))}
    </nav>
  )
}
