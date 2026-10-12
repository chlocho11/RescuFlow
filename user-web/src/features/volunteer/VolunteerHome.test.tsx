import { render, screen } from '@testing-library/react'
import { MemoryRouter } from 'react-router'
import { describe, expect, it, vi } from 'vitest'
import VolunteerHome from './VolunteerHome'

it('pending and rejected applicants cannot see mission operations', () => {
  const props = { onScenarioChange: vi.fn() }
  const view = render(<MemoryRouter><VolunteerHome {...props} status="pending" /></MemoryRouter>)
  expect(screen.getByText('Application awaiting review')).toBeInTheDocument()
  expect(screen.queryByRole('heading', { name: 'Sample available missions' })).not.toBeInTheDocument()
  view.rerender(<MemoryRouter><VolunteerHome {...props} status="rejected" /></MemoryRouter>)
  expect(screen.getByText('Application not approved')).toBeInTheDocument()
  expect(screen.queryByRole('heading', { name: 'Sample available missions' })).not.toBeInTheDocument()
})

describe('approved volunteer demo', () => {
  it('shows sample missions without a claim operation', () => {
    render(<MemoryRouter><VolunteerHome status="approved" onScenarioChange={vi.fn()} /></MemoryRouter>)
    expect(screen.getByRole('heading', { name: 'Sample available missions' })).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: 'Accept mission' })).not.toBeInTheDocument()
    expect(screen.getByText(/No real approval or mission access/)).toBeInTheDocument()
  })
})
