import { render, screen } from '@testing-library/react'
import { MemoryRouter } from 'react-router'
import { expect, it } from 'vitest'
import BottomNav from './BottomNav'

for (const [path, active] of [['home', 'Home'], ['map', 'Map'], ['request', 'Track'], ['account', 'More'], ['sos', null]]) {
  it(`preserves the Citizen call navigation on ${path}`, () => {
    render(<MemoryRouter initialEntries={[`/citizen/${path}`]}><BottomNav role="citizen" /></MemoryRouter>)
    expect(screen.getAllByRole('link')).toHaveLength(5)
    expect(screen.getByRole('link', { name: 'Emergency help' })).toHaveAttribute('href', '/citizen/sos')
    expect(screen.queryByRole('link', { name: 'Request rescue' })).not.toBeInTheDocument()
    if (active) expect(screen.getByRole('link', { name: active })).toHaveAttribute('aria-current', 'page')
  })
}
