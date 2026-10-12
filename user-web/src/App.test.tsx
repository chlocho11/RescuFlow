import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter } from 'react-router'
import { describe, expect, it } from 'vitest'
import App from './App'

describe('role routing', () => {
  for (const role of ['Citizen', 'Volunteer']) {
    it(`opens the ${role} authentication destination`, async () => {
      render(<MemoryRouter><App /></MemoryRouter>)
      await userEvent.click(screen.getByRole('link', { name: `Continue as ${role}` }))
      expect(screen.getByRole('heading', { name: 'Enter your phone number' })).toBeInTheDocument()
    })
  }

  it('recovers from an unknown route', async () => {
    render(<MemoryRouter initialEntries={['/missing']}><App /></MemoryRouter>)
    await userEvent.click(screen.getByRole('link', { name: 'Choose your role' }))
    expect(screen.getByRole('heading', { name: 'How will you use RescuFlow?' })).toBeInTheDocument()
  })
})

