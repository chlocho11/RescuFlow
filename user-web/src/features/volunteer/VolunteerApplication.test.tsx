import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter } from 'react-router'
import { expect, it, vi } from 'vitest'
import VolunteerApplication from './VolunteerApplication'

it('focuses and describes the first invalid application field', async () => {
  const onPreview = vi.fn()
  render(<MemoryRouter><VolunteerApplication onPreview={onPreview} /></MemoryRouter>)
  await userEvent.type(screen.getByLabelText('Full name as shown on your IC'), 'Demo Applicant')
  await userEvent.click(screen.getByRole('button', { name: 'Submit application' }))
  expect(screen.getByLabelText('Email')).toHaveFocus()
  expect(screen.getByLabelText('Email')).toHaveAttribute('aria-invalid', 'true')
  expect(screen.getByText('Enter a valid email address.')).toBeInTheDocument()
  expect(onPreview).not.toHaveBeenCalled()
})

it('accepts sample document selections without reading or uploading them', async () => {
  const onPreview = vi.fn()
  render(<MemoryRouter><VolunteerApplication onPreview={onPreview} /></MemoryRouter>)
  await userEvent.type(screen.getByLabelText('Full name as shown on your IC'), 'Demo Applicant')
  await userEvent.type(screen.getByLabelText('Email'), 'demo@example.test')
  await userEvent.type(screen.getByLabelText('NRIC'), '000000000000')
  await userEvent.upload(screen.getByLabelText('IC document'), new File(['sample'], 'sample-ic.pdf', { type: 'application/pdf' }))
  await userEvent.upload(screen.getByLabelText('Certificates'), new File(['sample'], 'sample-certificate.pdf', { type: 'application/pdf' }))
  await userEvent.click(screen.getByRole('button', { name: 'Submit application' }))
  expect(screen.getByRole('dialog', { name: 'Application submitted' })).toBeInTheDocument()
  expect(screen.getByText('demo@example.test')).toBeInTheDocument()
  expect(onPreview).not.toHaveBeenCalled()
  await userEvent.click(screen.getByRole('button', { name: 'Back to log in' }))
  expect(onPreview).toHaveBeenCalledOnce()
  expect(screen.getByText('sample-ic.pdf')).toBeInTheDocument()
})
