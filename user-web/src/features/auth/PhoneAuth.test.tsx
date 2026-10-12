import { act, fireEvent, render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter, Route, Routes } from 'react-router'
import { describe, expect, it, vi } from 'vitest'
import App from '../../App'
import PhoneAuth from './PhoneAuth'
import ApplicationStatus from '../volunteer/ApplicationStatus'
import VolunteerHome from '../volunteer/VolunteerHome'

function openPhone(role = 'citizen') {
  render(<MemoryRouter initialEntries={[`/${role}/login`]}><App /></MemoryRouter>)
}

describe('demo phone flow', () => {
  for (const status of ['pending', 'rejected', 'approved'] as const) {
  it(`authenticates a ${status} Volunteer and opens the permitted destination`, async () => {
    const verified = vi.fn()
    render(<MemoryRouter><Routes>
      <Route path="/" element={<PhoneAuth role="volunteer" volunteerStatus={status} onVerified={verified} />} />
      <Route path="/volunteer/application-status" element={<ApplicationStatus status={status} />} />
      <Route path="/volunteer/home" element={<VolunteerHome status="approved" onScenarioChange={vi.fn()} />} />
    </Routes></MemoryRouter>)
    await userEvent.type(screen.getByLabelText('Phone number'), '167893456')
    await userEvent.click(screen.getByRole('button', { name: 'Send code' }))
    await userEvent.type(await screen.findByLabelText('Verification code'), '123456')
    await userEvent.click(screen.getByRole('button', { name: 'Verify phone number' }))
    expect(await screen.findByRole('heading', { name: status === 'approved' ? 'Volunteer Home' : status === 'pending' ? 'Application awaiting approval' : 'Application not approved' })).toBeInTheDocument()
    expect(verified).toHaveBeenCalledWith('volunteer', 'login')
    if (status !== 'approved') expect(screen.queryByRole('link', { name: 'My missions' })).not.toBeInTheDocument()
  })
  }
  for (const value of ['167893456', '0167893456', '+60 16-7893456']) {
    it(`normalises ${value} beside the fixed +60 prefix`, async () => {
      openPhone()
      const input = screen.getByLabelText('Phone number')
      await userEvent.type(input, value)
      await userEvent.tab()
      expect(input).toHaveValue('167893456')
      await userEvent.click(screen.getByRole('button', { name: 'Send code' }))
      expect(await screen.findByText('+60167893456')).toBeInTheDocument()
    })
  }
  it('switches Citizen login and signup while keeping phone OTP authentication', async () => {
    openPhone()
    expect(screen.getByRole('button', { name: 'Log in' })).toHaveAttribute('aria-pressed', 'true')
    await userEvent.click(screen.getByRole('button', { name: 'Sign up', pressed: false }))
    expect(screen.getByRole('heading', { name: 'Create your Citizen account' })).toBeInTheDocument()
    expect(screen.getByLabelText('Phone number')).toBeInTheDocument()
    expect(screen.getByLabelText('Full name as on IC')).toBeInTheDocument()
    expect(screen.getByLabelText('NRIC')).toBeInTheDocument()
    expect(screen.queryByLabelText(/password/i)).not.toBeInTheDocument()
    await userEvent.click(screen.getByRole('button', { name: 'Log in', pressed: false }))
    expect(screen.getByRole('heading', { name: 'Welcome back' })).toBeInTheDocument()
  })

  it('requires signup preview details before opening the OTP step', async () => {
    openPhone()
    await userEvent.click(screen.getByRole('button', { name: 'Sign up', pressed: false }))
    await userEvent.click(screen.getByRole('button', { name: 'Send code' }))
    expect(screen.getByRole('alert')).toHaveTextContent('Enter your full name and NRIC')
    await userEvent.type(screen.getByLabelText('Full name as on IC'), 'Demo Citizen')
    await userEvent.type(screen.getByLabelText('NRIC'), '000000000000')
    await userEvent.type(screen.getByLabelText('Phone number'), '0123456789')
    await userEvent.click(screen.getByRole('button', { name: 'Send code' }))
    expect(await screen.findByLabelText('Verification code')).toBeInTheDocument()
  })
  it('rejects invalid phone input without pretending to send SMS', async () => {
    openPhone()
    await userEvent.click(screen.getByRole('button', { name: 'Send code' }))
    expect(screen.getByText('Enter a valid Malaysian mobile number.')).toBeInTheDocument()
    expect(screen.queryByLabelText('Verification code')).not.toBeInTheDocument()
  })

  it('uses the same signup navigation and profile fields for Volunteer', async () => {
    openPhone('volunteer')
    expect(screen.getByRole('heading', { name: 'Welcome back' })).toBeInTheDocument()
    await userEvent.click(screen.getByRole('button', { name: 'Sign up', pressed: false }))
    expect(screen.getByRole('heading', { name: 'Create your Volunteer account' })).toBeInTheDocument()
    expect(screen.getByLabelText('Full name as on IC')).toBeInTheDocument()
    expect(screen.getByLabelText('NRIC')).toBeInTheDocument()
    expect(screen.queryByLabelText(/password|Volunteer ID/i)).not.toBeInTheDocument()
    await userEvent.type(screen.getByLabelText('Full name as on IC'), 'Demo Volunteer')
    await userEvent.type(screen.getByLabelText('NRIC'), '000000000000')
    await userEvent.type(screen.getByLabelText('Phone number'), '167893456')
    await userEvent.click(screen.getByRole('button', { name: 'Send code' }))
    await userEvent.type(await screen.findByLabelText('Verification code'), '123456')
    await userEvent.click(screen.getByRole('button', { name: 'Verify phone number' }))
    expect(await screen.findByRole('heading', { name: 'Volunteer application' })).toBeInTheDocument()
    expect(screen.getByLabelText('Full name as shown on your IC')).toHaveValue('Demo Volunteer')
    expect(screen.getByLabelText('NRIC')).toHaveValue('000000000000')
  })

  for (const role of ['citizen', 'volunteer']) {
    it(`validates a demo code and opens the ${role} destination`, async () => {
      openPhone(role)
      await userEvent.type(screen.getByLabelText('Phone number'), '0123456789')
      await userEvent.click(screen.getByRole('button', { name: 'Send code' }))
      expect(await screen.findByLabelText('Verification code')).toBeInTheDocument()
      await userEvent.type(screen.getByLabelText('Verification code'), '999999')
      await userEvent.click(screen.getByRole('button', { name: 'Verify phone number' }))
      expect(await screen.findByText('Incorrect code. Please try again.')).toBeInTheDocument()
      await userEvent.clear(screen.getByLabelText('Verification code'))
      await userEvent.type(screen.getByLabelText('Verification code'), '123456')
      await userEvent.click(screen.getByRole('button', { name: 'Verify phone number' }))
      expect(await screen.findByRole('heading', { name: role === 'citizen' ? 'Citizen Home' : 'Volunteer Home' })).toBeInTheDocument()
    })
  }

  it('does not treat a direct destination URL as demo authentication', () => {
    render(<MemoryRouter initialEntries={['/citizen/home']}><App /></MemoryRouter>)
    expect(screen.getByRole('link', { name: 'Log in' })).toBeInTheDocument()
  })

  it('disables resend during the countdown and restarts it on resend', () => {
    vi.useFakeTimers()
    try {
      openPhone()
      fireEvent.change(screen.getByLabelText('Phone number'), { target: { value: '167893456' } })
      fireEvent.click(screen.getByRole('button', { name: 'Send code' }))
      act(() => vi.advanceTimersByTime(350))
      expect(screen.getByRole('button', { name: 'Resend OTP in 0:30' })).toBeDisabled()
      act(() => vi.advanceTimersByTime(30000))
      fireEvent.click(screen.getByRole('button', { name: 'Resend OTP' }))
      expect(screen.getByRole('button', { name: 'Resend OTP in 0:30' })).toBeDisabled()
    } finally {
      vi.useRealTimers()
    }
  })
})
