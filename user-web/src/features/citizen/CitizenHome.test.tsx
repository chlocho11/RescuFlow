import { render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter } from 'react-router'
import { expect, it } from 'vitest'
import CitizenHome from './CitizenHome'

it('keeps SOS and the emergency call separate and reveals preparedness in place', async () => {
  render(<MemoryRouter initialEntries={['/citizen/home']}><CitizenHome hasRequest={false} /></MemoryRouter>)
  const actions = within(screen.getByRole('region', { name: 'Quick Actions' }))
  expect(actions.getAllByRole('link')).toHaveLength(2)
  expect(actions.getByRole('link', { name: 'I Need Help' })).toHaveAttribute('href', '/citizen/sos')
  expect(screen.getByRole('link', { name: 'Emergency help' })).toHaveAttribute('href', '/citizen/sos')
  const nav = within(screen.getByRole('navigation', { name: 'Citizen navigation' }))
  expect(nav.getByRole('link', { name: 'Home' })).toHaveAttribute('aria-current', 'page')
  expect(screen.getByRole('img', { name: /Subang Jaya area map/ })).toHaveAttribute('src', '/citizen-flood-map.svg')
  expect(screen.queryByText(/Demo|Mock|Preview|Prototype|Not connected/i)).not.toBeInTheDocument()
  await userEvent.click(screen.getByText('Before', { exact: true }))
  expect(screen.getByText('Keep essential supplies, medication and important documents ready.')).toBeVisible()
})
