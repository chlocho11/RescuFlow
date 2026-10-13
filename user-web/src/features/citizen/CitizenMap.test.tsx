import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter } from 'react-router'
import { expect, it } from 'vitest'
import CitizenMap from './CitizenMap'

function openMap() {
  render(<MemoryRouter initialEntries={['/citizen/map']}><CitizenMap /></MemoryRouter>)
}

it('switches layers and opens shelter details from a marker or list', async () => {
  openMap()
  const user = userEvent.setup()
  expect(screen.getByRole('button', { name: 'Flood', pressed: true })).toBeInTheDocument()
  await user.click(screen.getByRole('button', { name: 'Shelter', pressed: false }))
  expect(screen.getByRole('heading', { name: 'Shelters Near You' })).toBeInTheDocument()
  expect(screen.getByText('3 km')).toBeVisible()
  await user.click(screen.getByRole('button', { name: 'Shelter: Dewan Camelia Putra Heights' }))
  expect(screen.getByRole('heading', { name: 'Dewan Camelia Putra Heights' })).toBeInTheDocument()
  await user.click(screen.getByRole('button', { name: 'Back to map list' }))
  await user.click(screen.getByRole('button', { name: 'Masjid Al-Falah USJ 9, 5.3 km' }))
  expect(screen.getByRole('heading', { name: 'Masjid Al-Falah USJ 9' })).toBeInTheDocument()
  await user.click(screen.getByRole('button', { name: 'Rain Radar', pressed: false }))
  expect(screen.getByText(/Rainfall areas are shown/)).toBeVisible()
  expect(screen.queryByRole('button', { name: 'Shelter: Dewan Camelia Putra Heights' })).not.toBeInTheDocument()
  await user.click(screen.getByRole('button', { name: 'Typhoon', pressed: false }))
  expect(screen.getByRole('heading', { name: 'Weather advisory' })).toBeInTheDocument()
})

it('filters cases and shows public area-level case information', async () => {
  openMap()
  const user = userEvent.setup()
  await user.click(screen.getByRole('button', { name: 'Cases', pressed: false }))
  await user.click(screen.getByRole('button', { name: 'High', pressed: false }))
  expect(screen.queryByRole('button', { name: 'Moderate urgency case: USJ' })).not.toBeInTheDocument()
  await user.click(screen.getByRole('button', { name: 'High urgency case: Subang Jaya' }))
  expect(screen.getByRole('heading', { name: 'Subang Jaya' })).toBeInTheDocument()
  expect(screen.getByText('4')).toBeVisible()
  expect(screen.getByText('Approximate area only. Personal details are private.')).toBeVisible()
  expect(screen.queryByText(/Victim:|Jaden|IC number/i)).not.toBeInTheDocument()
  await user.click(screen.getByRole('button', { name: 'Flood', pressed: false }))
  expect(screen.getByRole('heading', { name: 'Flood alerts near you' })).toBeInTheDocument()
})

it('collapses the sheet, recentres and preserves Citizen navigation', async () => {
  openMap()
  const user = userEvent.setup()
  await user.click(screen.getByRole('button', { name: 'Expand map information' }))
  expect(screen.getByRole('button', { name: 'Collapse map information' })).toHaveAttribute('aria-expanded', 'true')
  await user.click(screen.getByRole('button', { name: 'Collapse map information' }))
  expect(screen.queryByRole('button', { name: 'Water level rising · Subang Jaya' })).not.toBeInTheDocument()
  await user.click(screen.getByRole('button', { name: 'Recenter on current location' }))
  expect(screen.getByRole('status')).toHaveTextContent('Map centred on Subang Jaya.')
  expect(screen.getByRole('link', { name: 'Map' })).toHaveAttribute('aria-current', 'page')
  expect(screen.getAllByRole('link').some((link) => link.getAttribute('href') === '/citizen/sos')).toBe(true)
})
