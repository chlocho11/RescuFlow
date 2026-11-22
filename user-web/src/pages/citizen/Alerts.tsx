import { Bell, ChevronRight, TriangleAlert } from "lucide-react";
import { Link, useLocation, useSearchParams } from "react-router";
import { RainAdvisories, useRainAdvisories } from "./RainAdvisories";
import { selectedForecastArea, useSelectedForecastArea } from "./selectedForecastArea";
import { useSession } from "../../app/context";
import { AdminAlertsLegacy } from "./AdminAlertsLegacy";
import { notificationSource, notificationTime } from "./notificationData";
import type { NotificationSource } from "./notificationData";
import { useNotifications } from "./useNotifications";
import { OfficialWeatherWarnings } from './OfficialWarningAlerts';
import { useOfficialWeatherWarnings } from './useOfficialWeatherWarnings';
const volunteerWeatherOnly: NotificationSource = { load: async () => ({ status: 'ready', records: [] }), markRead: async () => {} };
export function Alerts({ admin = false, dataSource = notificationSource, preview = false }: { admin?: boolean; dataSource?: NotificationSource; preview?: boolean }) {
  return admin ? <AdminAlertsLegacy admin /> : <CitizenAlerts dataSource={dataSource} preview={preview} />;
}
function CitizenAlerts({ dataSource, preview }: { dataSource: NotificationSource; preview: boolean }) {
  const { session } = useSession();
  const prefix = useLocation().pathname.startsWith("/volunteer/") ? "/volunteer" : "";
  const [params] = useSearchParams();
  const selectedArea = useSelectedForecastArea();
  const area = params.has('area') ? selectedForecastArea(params.get('area')) : selectedArea;
  const officialEnabled = !preview && dataSource === notificationSource;
  const official = useOfficialWeatherWarnings(officialEnabled ? area : undefined);
  const rainAdvisories = useRainAdvisories(officialEnabled && !prefix ? area : undefined);
  const { snapshot, error, retry } = useNotifications(officialEnabled && prefix ? volunteerWeatherOnly : dataSource, preview || prefix ? undefined : session?.uid);
  const records = (snapshot?.records || []).filter(item => !officialEnabled || !(item.kind === 'warning' && item.sample));
  return <section className="notification-page"><h1>Alerts</h1>
    {officialEnabled && area !== selectedArea && <p className="home-observation-note">Viewing {area}. Your selected town and weather notifications remain {selectedArea}.</p>}
    {officialEnabled && <OfficialWeatherWarnings area={area} feed={official.feed} onRetry={official.retry} />}
    <RainAdvisories area={area} advisories={rainAdvisories} />
    {error || snapshot?.status === "unavailable" ? <div className="notification-empty" role="status"><p>{officialEnabled ? 'SOS updates are unavailable.' : 'Notifications are unavailable.'}</p><button type="button" onClick={retry}>Try again</button></div> : !snapshot ? <p role="status">Loading notifications…</p> : !records.length ? rainAdvisories.length || official.feed?.entries.length ? null : <div className="notification-empty" role="status"><Bell aria-hidden="true" /><h2>{prefix && officialEnabled ? 'No weather updates yet' : officialEnabled ? 'No SOS updates yet' : 'No notifications yet'}</h2><p>{prefix && officialEnabled ? 'Official weather warnings for this viewing town will appear here.' : 'Warnings and rescue updates will appear here.'}</p></div> : <ul className="notification-list" aria-label="Notifications">
      {[...records].sort((a, b) => Date.parse(b.at) - Date.parse(a.at)).map(item => <li key={item.id}><Link className="notification-row" data-unread={!item.read} to={preview ? `/dev/preview/alerts?id=${encodeURIComponent(item.id)}` : `${prefix}/alerts/${encodeURIComponent(item.id)}`}>
        <span className={`notification-icon ${item.kind}`} aria-hidden="true">{item.kind === "warning" ? <TriangleAlert size={23} /> : <Bell size={23} />}</span>
        <div className="notification-copy"><span className="notification-type">{item.kind === "warning" ? "Flood & weather" : "Rescue update"}{item.sample && " · Example"}</span><h2>{item.title}</h2><p>{item.detail}</p><time dateTime={item.at}>{notificationTime(item.at)}</time></div>
        <span className="notification-indicators">{!item.read && <span className="notification-dot"><span className="notification-sr">Unread</span></span>}<ChevronRight size={17} aria-hidden="true" /></span>
      </Link></li>)}
    </ul>}
  </section>;
}
