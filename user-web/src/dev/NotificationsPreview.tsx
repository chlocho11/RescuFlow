import { useRef, useState } from 'react';
import { useSearchParams } from 'react-router';
import { Bell, Plus } from 'lucide-react';
import { AppNotificationsProvider, useAppNotifications } from '../features/shared-notifications/AppNotifications';
import { AppNotificationFeed, AppNotificationNotice } from '../features/shared-notifications/AppNotificationViews';
import type { AppNotification, AppNotificationRole, AppNotificationSource } from '../features/shared-notifications/appNotificationData';
const ref = '80000000-0000-4000-8000-000000000002';
export function NotificationsPreview() {
 const [params] = useSearchParams();
 const role: AppNotificationRole = params.get('role') === 'admin' ? 'admin' : params.get('role') === 'volunteer' ? 'volunteer' : 'citizen';
 const [initial] = useState<AppNotification[]>(() => [
  ...(role !== 'admin' ? [{ id: '80000000-0000-4000-8000-000000000003', reference: ref, kind: 'chat' as const, area: null, severity: null, title: 'New rescue message', body: 'Open your rescue conversation.', details: { recipientRole: role }, at: new Date().toISOString(), expiresAt: new Date(Date.now()+1800000).toISOString(), read: false }] : []),
  ...(role === 'admin' ? [{ id: '80000000-0000-4000-8000-000000000004', reference: ref, kind: 'admin_review' as const, area: null, severity: null, title: 'SOS awaiting review', body: 'A new request is ready for review.', details: {}, at: new Date().toISOString(), expiresAt: new Date(Date.now()+1800000).toISOString(), read: false }] : []),
 ]);
 const rows = useRef(initial);
 const [source] = useState<AppNotificationSource>(() => ({ async load() { return { status: 'ready', records: [...rows.current] }; }, async markRead(_uid, ids) { rows.current = rows.current.map(item => ids.includes(item.id) ? { ...item, read: true } : item); } }));
 return <AppNotificationsProvider key={role} uid={`preview-${role}`} role={role} source={source}><PreviewContents role={role} add={() => {
  rows.current = [{ ...rows.current[0], id: crypto.randomUUID(), read: false, at: new Date().toISOString() }, ...rows.current];
 }} /></AppNotificationsProvider>;
}
function PreviewContents({ role, add }: { role: AppNotificationRole; add(): void }) {
 const feed = useAppNotifications();
 return <div className="rf-app"><main className="rf-main" style={{ padding: '24px 20px' }}>
  <p>Controlled preview · {role} · no real messages</p><header style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}><h1>Alerts</h1><span aria-label={`${feed.unread} unread`}><Bell size={22} /> {feed.unread}</span></header>
  <button className="rf-button" onClick={() => { add(); feed.reload(); }}><Plus size={18} aria-hidden="true" /> Simulate {role === 'admin' ? 'SOS update' : 'incoming message'}</button>
  <AppNotificationFeed role={role} includeMonitoring />
 </main><div className="rf-in-app-notices"><AppNotificationNotice role={role} /></div></div>;
}
