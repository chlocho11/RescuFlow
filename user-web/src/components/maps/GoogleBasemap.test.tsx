import { render, screen } from '@testing-library/react';
import { afterEach, expect, it, vi } from 'vitest';
import { GoogleBasemap } from './GoogleBasemap';

vi.mock('@googlemaps/js-api-loader', () => ({ setOptions: vi.fn(), importLibrary: vi.fn().mockRejectedValue(new Error('offline')) }));
afterEach(() => vi.unstubAllEnvs());

it('explains missing configuration without requesting a map', () => {
  vi.stubEnv('VITE_GOOGLE_MAPS_API_KEY', '');
  render(<GoogleBasemap items={[]} onSelect={() => {}} zoom={12} />);
  expect(screen.getByRole('status')).toHaveTextContent('Google Maps is not configured');
});

it('keeps an actionable message when the map cannot load', async () => {
  vi.stubEnv('VITE_GOOGLE_MAPS_API_KEY', 'test-key');
  render(<GoogleBasemap items={[]} onSelect={() => {}} zoom={12} />);
  expect(await screen.findByText(/Google Maps could not load/)).toBeInTheDocument();
});
