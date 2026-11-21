import { render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router';
import { afterEach, expect, it, vi } from 'vitest';
import { UserShell } from './UserShell';
vi.mock('../context', () => ({ useSession: () => ({ session: { uid: 'TEST-ONLY-citizen' }, clear: () => {}, signOut: () => {} }) }));
vi.mock('../../components/ui', () => ({ Feedback: () => null }));
vi.mock('../../components/navigation/BottomNavigation', () => ({ BottomNavigation: () => null }));
vi.mock('../../lib/WeatherPushPreferenceSync', () => ({ WeatherPushPreferenceSync: ({ area }: { area: string }) => <span>Push town: {area}</span> }));
vi.mock('../../pages/citizen/WeatherWarningNotice', () => ({ WeatherWarningNotice: ({ area }: { area: string }) => <span>Notice town: {area}</span> }));
afterEach(() => localStorage.clear());
it('keeps saved Klang notifications when opening a nearby PJ warning URL', () => {
  localStorage.setItem('rescuflow:forecast-area', 'Klang');
  render(<MemoryRouter initialEntries={['/alerts?area=Petaling%20Jaya']}><UserShell /></MemoryRouter>);
  expect(screen.getByText('Push town: Klang')).toBeVisible();
  expect(screen.getByText('Notice town: Klang')).toBeVisible();
});
