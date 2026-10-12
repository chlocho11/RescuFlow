import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter } from 'react-router'
import { describe, expect, it, vi } from 'vitest'
import SosForm from './SosForm'

describe('SOS local preview', () => {
  it('requires situation details and a positive whole victim count', async () => {
    const onPreview = vi.fn()
    render(<MemoryRouter><SosForm onPreview={onPreview} /></MemoryRouter>)
    await userEvent.click(screen.getByRole('button', { name: 'Request rescue' }))
    expect(screen.getByText('Describe your situation and the help needed.')).toBeInTheDocument()
    await userEvent.clear(screen.getByLabelText('Number of people affected'))
    await userEvent.type(screen.getByLabelText('Number of people affected'), '0')
    await userEvent.click(screen.getByRole('button', { name: 'Request rescue' }))
    expect(screen.getByText('Enter a whole number of at least 1.')).toBeInTheDocument()
    expect(onPreview).not.toHaveBeenCalled()
  })

  it('creates a local preview without claiming backend receipt', async () => {
    const onPreview = vi.fn()
    render(<MemoryRouter><SosForm onPreview={onPreview} /></MemoryRouter>)
    await userEvent.type(screen.getByLabelText('Situation description'), 'Water is rising. Two people need help leaving the house.')
    await userEvent.click(screen.getByRole('button', { name: 'Request rescue' }))
    await screen.findByText('Creating local preview…')
    await waitFor(() => expect(onPreview).toHaveBeenCalledOnce())
    expect(onPreview.mock.calls[0][0].description).toContain('Water is rising')
  })
})
