// Temporary browser-only layout harness. Synthetic data, no application RPC/provider calls.
import { createRoot } from 'react-dom/client';
import { useState } from 'react';
import { SessionContext } from './src/app/context';
import { Dialog } from './src/components/ui';
import { MissionResources } from './src/features/mission-resources/MissionResources';
import './src/styles/user.css';
const session = { session: { role: 'volunteer' as const, uid: 'TEST-ONLY-layout', name: 'TEST ONLY' },
  signIn() {}, async signOut() {}, async run() { return false; }, error: '', notice: '', clear() {}, draft: null, saveDraft() {} };
function App() {
  const [mode, setMode] = useState('reviewed');
  const [long, setLong] = useState(false);
  const source = { async load() { return mode === 'unavailable' ? { state: 'unavailable' as const } : {
    state: 'reviewed' as const, assessmentId: '00000000-0000-4000-8000-000000000025',
    reviewedAt: '2026-11-24T02:01:00Z', generatedAt: '2026-11-24T02:00:00Z', stale: mode === 'stale',
    resources: [{ resource: 'Mobility assistance', reason: long ? `TEST ONLY long content ${'LongUnbrokenSyntheticDescription'.repeat(30)}` : 'TEST ONLY: limited mobility was reported. Coordinate appropriate assistance with Admin.', confirmationNeeded: true as const },
      { resource: 'Evacuation transport', reason: 'TEST ONLY: evacuation assistance was requested.', confirmationNeeded: true as const }],
    limitations: ['TEST ONLY fixture. No equipment availability, route safety or actual AI result is established.'],
  }; } };
  return <SessionContext.Provider value={session}><div className="rf-app rf-volunteer">
    <div style={{ padding: 12, background: '#fff3d6', color: '#6b470b' }}>CONTROLLED UI CHECK · Synthetic reviewed guidance</div>
    <Dialog title="TEST ONLY · Assigned rescue" onClose={() => setMode('unavailable')}><div className="volunteer-case-sheet">
      <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
        {['reviewed', 'stale', 'completed', 'unavailable'].map(value => <button key={value} type="button" onClick={() => setMode(value)}>{value}</button>)}
        <button type="button" onClick={() => setLong(value => !value)}>Toggle long text</button>
      </div>
      <MissionResources key={`${mode}:${long}`} reference="00000000-0000-4000-8000-000000000024" completed={mode === 'completed'} source={source} />
      <a className="volunteer-case-primary volunteer-case-route" href="#route-test">TEST ONLY · Navigate remains a separate action</a>
    </div></Dialog>
  </div></SessionContext.Provider>;
}
createRoot(document.getElementById('root')!).render(<App />);
