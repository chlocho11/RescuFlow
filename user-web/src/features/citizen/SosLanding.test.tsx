import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter, Route, Routes } from 'react-router'
import { expect, it, vi } from 'vitest'
import SosLanding from './SosLanding'
import SosForm from './SosForm'

it('opens the request form from SOS without submitting a request', async () => {
  const submit = vi.fn()
  render(<MemoryRouter initialEntries={['/citizen/sos']}><Routes>
    <Route path="/citizen/sos" element={<SosLanding />} />
    <Route path="/citizen/sos/request" element={<SosForm onPreview={submit} />} />
  </Routes></MemoryRouter>)
  expect(screen.getByRole('heading', { name: 'Emergency help needed?' })).toBeInTheDocument()
  expect(screen.getByRole('link', { name: 'Call Malaysia emergency services on 999' })).toHaveAttribute('href', 'tel:999')
  await userEvent.click(screen.getByRole('link', { name: 'SOS — open rescue request form' }))
  expect(screen.getByRole('heading', { name: 'SOS request form' })).toBeInTheDocument()
  expect(screen.getByRole('link', { name: 'Back' })).toHaveAttribute('href', '/citizen/sos')
  expect(submit).not.toHaveBeenCalled()
})
