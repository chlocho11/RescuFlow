import { Bell, MessageCircle, Siren, Waves, CloudRain, House } from 'lucide-react';
import { Link } from 'react-router';
import { InAppNotice } from '../../components/InAppNotice';
import { notificationTime } from '../../pages/citizen/notificationData';
import { areaNotification, warningNotification, groupedMonitoringNotification, monitoringNotification, useAppNotifications } from './AppNotifications';
import { notificationDestination, type AppNotificationRole } from './appNotificationData';
import './AppNotifications.css';
const route = (path: string, role: AppNotificationRole) => role === 'admin' ? path.replace(/^\/admin(?=\/|$)/, '') || '/' : path;
export function AppNotificationNotice({ role, monitoringEnabled = true }: { role: AppNotificationRole; monitoringEnabled?: boolean }) {
 const feed = useAppNotifications(); const item = feed.notice;
 if (!item || !monitoringEnabled && areaNotification(item)) return null;
 return <InAppNotice key={item.id} label="New notification" closeLabel="Dismiss notification" title={item.title} onDismiss={feed.dismiss}>
  {(groupedMonitoringNotification(item)||item.kind==='flood_risk'||item.kind==='rain_forecast') && <p>{item.body}</p>}
  <Link to={route(notificationDestination(item, role), role)} onClick={() => { if (item.kind !== 'chat') void feed.markRead([item.id]); feed.dismiss(); }}>View {item.kind === 'chat' ? 'message' : 'update'}</Link>
 </InAppNotice>;
}
export function AppNotificationFeed({ role, includeMonitoring = false, category = 'all' }: { role: AppNotificationRole; includeMonitoring?: boolean; category?:'all'|'warnings'|'updates' }) {
 const feed = useAppNotifications();
 const items = feed.records.filter(item => (includeMonitoring || groupedMonitoringNotification(item) || !monitoringNotification(item)) && (category==='all'||(category==='warnings'?warningNotification(item):!warningNotification(item))));
 if (feed.status === 'unavailable') return <section className="app-alert-state" role="status">Activity unavailable. <button onClick={feed.reload}>Retry</button></section>;
 if (feed.status === 'loading') return <p className="app-alert-state" role="status">Loading activity…</p>;
 if (!items.length) return null;
 return <section className="app-alert-group" aria-label="Messages and activity"><header><h2>{category==='warnings'?'Weather alerts':'Messages & activity'}</h2>
  {items.some(item => !item.read) && <button onClick={() => void feed.markRead(items.filter(item => !item.read).map(item => item.id))}>Mark read</button>}</header>
  {feed.error && <p role="status">{feed.error}</p>}
  <ul>{items.map(item => {
   const Icon = item.kind === 'chat' ? MessageCircle : item.kind === 'monitoring_water' ? Waves : (item.kind === 'monitoring_rainfall'||item.kind === 'rain_forecast') ? CloudRain : item.kind === 'pps' ? House : (item.kind === 'admin_review'||item.kind==='flood_risk') ? Siren : Bell;
   return <li key={item.id}><Link data-unread={!item.read} data-severity={item.severity} to={route(notificationDestination(item, role), role)}
    onClick={() => { if (item.kind !== 'chat') void feed.markRead([item.id]); }}>
    <span className="app-alert-icon"><Icon size={22} aria-hidden="true" /></span><span className="app-alert-copy"><strong>{item.title}</strong><span>{item.body}</span><time dateTime={item.at}>{notificationTime(item.at)}</time></span>
    {!item.read && <span className="app-alert-dot" aria-label="Unread" />}
   </Link></li>;
  })}</ul>
 </section>;
}
