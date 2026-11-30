import { beforeEach, expect, it, vi } from 'vitest';
import { render, screen, waitFor, within } from '@testing-library/react';
import savedAssessment from '../../../dev-mocks/first-01-saved-message.json';
import userEvent from '@testing-library/user-event';
import { MemoryRouter, Route, Routes } from 'react-router';
import { LiveSos } from '../../../admin-web/src/pages/LiveSos';

const reference = '00000000-0000-4000-8000-000000000024';
const controlled = vi.hoisted(() => ({ rpc: vi.fn(), abortSignal: vi.fn(), channel: vi.fn() }));
vi.mock('../lib/supabase', () => ({ supabase: {
  rpc: controlled.rpc,
  from: () => ({ select: () => { const query = { eq: () => query, abortSignal: controlled.abortSignal }; return query; } }),
  realtime: { setAuth: () => Promise.resolve() },
  channel: () => { const channel = { on: () => channel, subscribe: () => channel }; return channel; },
  removeChannel: () => Promise.resolve(),
} }));
vi.mock('../components/maps/GoogleBasemap', () => ({ GoogleBasemap: () => null }));
vi.mock('../components/maps/useRainRadar', () => ({ useRainRadar: () => ({}) }));

beforeEach(() => {
  vi.clearAllMocks();
  controlled.abortSignal.mockResolvedValue({ error: null, data: [{ reference, received_at: '2026-11-23T16:00:00Z',
    priority_level: 'high', priority_reason: 'People reported trapped by floodwater.', assigned_at: null, review_note: null, status: 'under_review', citizen_sos_photos: [],
    original: { emergency: 'TEST ONLY evacuation', description: 'TEST ONLY original report is preserved.',
      people: 2, waterLevel: 'Not sure', extraHelp: [], reportedUrgency: '', location: { address: 'TEST ONLY Klang', confirmed: true } },
  }] });
  controlled.rpc.mockImplementation((name: string) => name === 'can_review_citizen_sos'
    ? { abortSignal: () => Promise.resolve({ error: null, data: true }) }
    : name === 'get_sos_ai_assessment'
    ? { abortSignal: () => Promise.resolve({ error: null, data: { state: 'unavailable' } }) }
    : Promise.resolve({ error: null, data: null }));
});

it('shows AI unavailable beside the original normal-route report and keeps manual SOS approval separate', async () => {
  render(<MemoryRouter initialEntries={[`/sos/${reference}`]}><Routes><Route path="/sos/:id" element={<LiveSos mode="queue" />} /></Routes></MemoryRouter>);
  await userEvent.click(await screen.findByText('Original Citizen report'));
  expect(await screen.findByText('TEST ONLY original report is preserved.')).toBeVisible();
  expect(await screen.findByText('AI assessment unavailable. Continue reviewing the original report.')).toBeVisible();
  await userEvent.click(screen.getByRole('button', { name: 'Approve request' }));
  await waitFor(() => expect(controlled.rpc).toHaveBeenCalledWith('review_citizen_sos_with_priority', expect.objectContaining({ p_reference: reference, p_decision: 'approved' })));
  expect(controlled.rpc.mock.calls.some(([name]) => name === 'review_sos_ai_resources')).toBe(false);
});

it('shows the proposal and submits a separate private reason only with an explicit override', async () => {
  render(<MemoryRouter initialEntries={[`/sos/${reference}`]}><Routes><Route path="/sos/:id" element={<LiveSos mode="queue" />} /></Routes></MemoryRouter>);
  expect(await screen.findByText('People reported trapped by floodwater.')).toBeVisible();
  await userEvent.selectOptions(screen.getByLabelText('Priority decision'), 'medium');
  await userEvent.click(screen.getByRole('button', { name: 'Approve request' }));
  expect(screen.getByRole('alert')).toHaveTextContent('Enter a reason for changing priority.');
  expect(controlled.rpc.mock.calls.some(([name]) => name === 'review_citizen_sos_with_priority')).toBe(false);
  await userEvent.type(screen.getByRole('textbox', { name: /Reason for changing priority/ }), 'Group reached a safe waiting point.');
  await userEvent.click(screen.getByRole('button', { name: 'Approve request' }));
  await waitFor(() => expect(controlled.rpc).toHaveBeenCalledWith('review_citizen_sos_with_priority', {
    p_reference: reference, p_decision: 'approved', p_note: '', p_priority: 'medium', p_priority_reason: 'Group reached a safe waiting point.',
  }));
});

it('keeps approval available at zero evidence coverage and shows only the confirmed priority decision', async () => {
  const initial = await controlled.abortSignal();
  const row = { ...initial.data[0], original: savedAssessment.original };
  let confirmed = false;
  let confirm: (() => void) | undefined;
  controlled.abortSignal.mockImplementation(async () => ({ error: null, data: [{
    ...row, status: confirmed ? 'approved' : 'under_review',
    priority_level: confirmed ? 'medium' : 'high',
    priority_reason: confirmed ? 'TEST ONLY confirmed safe waiting point.' : row.priority_reason,
  }] }));
  const fallback = controlled.rpc.getMockImplementation()!;
  controlled.rpc.mockImplementation((name: string, ...args: unknown[]) => {
    if (name === 'get_sos_ai_assessment') return { abortSignal: async () => ({
      error: null, data: { ...savedAssessment.assessment,
        evidence_bundle: { items: [], checks: [], limitations: ['TEST ONLY missing monitoring'] } },
    }) };
    if (name === 'review_citizen_sos_with_priority') return new Promise(resolve => {
      confirm = () => { confirmed = true; resolve({ error: null, data: null }); };
    });
    return fallback(name, ...args);
  });
  render(<MemoryRouter initialEntries={[`/sos/${reference}`]}><Routes><Route path="/sos/:id" element={<LiveSos mode="queue" />} /></Routes></MemoryRouter>);
  expect(await screen.findByRole('progressbar', { name: 'Evidence coverage' })).toHaveAttribute('aria-valuenow', '0');
  expect(within(screen.getByRole('region', { name: 'Suggested priority' })).getByText('High')).toBeVisible();
  await userEvent.selectOptions(screen.getByLabelText('Priority decision'), 'medium');
  await userEvent.type(screen.getByRole('textbox', { name: /Reason for changing priority/ }), 'TEST ONLY confirmed safe waiting point.');
  await userEvent.click(screen.getByRole('button', { name: 'Approve request' }));
  expect(screen.getByRole('button', { name: 'Approve request' })).toBeDisabled();
  expect(screen.queryByRole('region', { name: 'Reviewed priority' })).toBeNull();
  confirm!();
  expect(await screen.findByRole('region', { name: 'Reviewed priority' })).toBeVisible();
  expect(within(screen.getByRole('region', { name: 'Reviewed priority' })).getByText('Medium')).toBeVisible();
  expect(screen.queryByRole('button', { name: 'Approve request' })).toBeNull();
});
