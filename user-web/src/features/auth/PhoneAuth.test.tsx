import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter } from 'react-router'
import { describe, expect, it } from 'vitest'
import App from '../../App'

function openPhone(role = 'citizen') {
  render(<MemoryRouter initialEntries={[`/${role}/login`]}><App /></MemoryRouter>)
}

describe('demo phone flow', () => {
  it('rejects invalid phone input without pretending to send SMS', async () => {
    openPhone()
    await userEvent.click(screen.getByRole('button', { name: 'Send code' }))
    expect(screen.getByText('Enter a valid Malaysian mobile number.')).toBeInTheDocument()
    expect(screen.queryByLabelText('Verification code')).not.toBeInTheDocument()
  })

  for (const role of ['citizen', 'volunteer']) {
    it(`validates a demo code and opens the ${role} destination`, async () => {
      openPhone(role)
      await userEvent.type(screen.getByLabelText('Phone number'), '0123456789')
      await userEvent.click(screen.getByRole('button', { name: 'Send code' }))
      expect(await screen.findByText(/No SMS was sent/)).toBeInTheDocument()
      await userEvent.type(screen.getByLabelText('Verification code'), '999999')
      await userEvent.click(screen.getByRole('button', { name: 'Verify phone number' }))
      expect(await screen.findByText('Use the demo code 123456. No real verification is performed.')).toBeInTheDocument()
      await userEvent.clear(screen.getByLabelText('Verification code'))
      await userEvent.type(screen.getByLabelText('Verification code'), '123456')
      await userEvent.click(screen.getByRole('button', { name: 'Verify phone number' }))
      expect(await screen.findByRole('heading', { name: role === 'citizen' ? 'Citizen application preview' : 'Volunteer application preview' })).toBeInTheDocument()
    })
  }

  it('does not treat a direct destination URL as demo authentication', () => {
    render(<MemoryRouter initialEntries={['/citizen/home']}><App /></MemoryRouter>)
    expect(screen.getByRole('link', { name: 'Start phone preview' })).toBeInTheDocument()
  })
})
