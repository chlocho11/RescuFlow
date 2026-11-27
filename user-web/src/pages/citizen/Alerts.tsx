import { Bell, ChevronRight } from "lucide-react";
import { QuickAccessIcon } from "../../components/navigation/QuickAccessIcon";
import { useState } from "react";
import { readFavouriteTowns } from "../common/favouriteTowns";
import type { HomeArea } from "./homeAreas";
import { Link, useLocation, useSearchParams } from "react-router";
import { RainAdvisories, useRainAdvisories } from "./RainAdvisories";
import { selectedForecastArea, useSelectedForecastArea } from "./selectedForecastArea";
import { useSession } from "../../app/context";
import { AdminAlertsLegacy } from "./AdminAlertsLegacy";
import { notificationSource, notificationTime } from "./notificationData";
import type { NotificationRecord, NotificationSource } from "./notificationData";
import { VolunteerUpdates } from "../volunteer/VolunteerUpdates";
import { useNotifications } from "./useNotifications";
import { OfficialWeatherWarnings } from './OfficialWarningAlerts';
import { useOfficialWeatherWarnings } from './useOfficialWeatherWarnings';
const volunteerWeatherOnly: NotificationSource = { load: async () => ({ status: 'ready', records: [] }), markRead: async () => {} };
function groupUpdates(records: NotificationRecord[]) {
  const groups = new Map<string, NotificationRecord[]>();
  for (const item of [...records].sort((a,b) => Date.parse(b.at)-Date.parse(a.at))) {
    const key = item.kind === "rescue" && item.reference ? `rescue:${item.reference}` : item.id;
    const group = groups.get(key);
    if (!group) groups.set(key, [item]);
    else if (!group.some(previous => previous.id === item.id)) group.push(item);
  }
  return [...groups.values()].sort((a,b) => Number(b.some(item => !item.read))-Number(a.some(item => !item.read)));
}
export function Alerts({ admin = false, dataSource = notificationSource, preview = false, volunteerPreview }: { volunteerPreview?: React.ReactNode; admin?: boolean; dataSource?: NotificationSource; preview?: boolean }) {
  return admin ? <AdminAlertsLegacy admin /> : <CitizenAlerts dataSource={dataSource} preview={preview} volunteerPreview={volunteerPreview} />;
}
function CitizenAlerts({ dataSource, preview, volunteerPreview }: { volunteerPreview?: React.ReactNode; dataSource: NotificationSource; preview: boolean }) {
  const { session } = useSession();
  const prefix = useLocation().pathname.startsWith("/volunteer/") ? "/volunteer" : "";
  const [params] = useSearchParams();
  const selectedArea = useSelectedForecastArea();
  const currentArea = params.has('area') ? selectedForecastArea(params.get('area')) : selectedArea;
  const favourites = session?.uid ? readFavouriteTowns(session.uid) : [];
  const [favourite, setFavourite] = useState<HomeArea>();
  const area = favourite && favourites.includes(favourite) ? favourite : currentArea;
  const officialEnabled = !preview && dataSource === notificationSource;
  const official = useOfficialWeatherWarnings(officialEnabled ? area : undefined);
  const rainAdvisories = useRainAdvisories(officialEnabled && !prefix ? area : undefined);
  const { snapshot, error, retry } = useNotifications(officialEnabled && prefix ? volunteerWeatherOnly : dataSource, preview || prefix ? undefined : session?.uid);
  const [filter, setFilter] = useState<"All" | "Warnings" | "Updates">("All");
  const records = (snapshot?.records || []).filter(item =>
    (!officialEnabled || !(item.kind === 'warning' && item.sample)) &&
    (filter === "All" || item.kind === (filter === "Warnings" ? "warning" : "rescue"))
  );
  const showWeather = filter !== "Updates";
  const volunteerFeed = Boolean(prefix && officialEnabled);
  function row(item: NotificationRecord) {
    return <Link className="notification-row" data-kind={item.kind} data-unread={!item.read} to={preview ? `/dev/preview/alerts?id=${encodeURIComponent(item.id)}` : `${prefix}/alerts/${encodeURIComponent(item.id)}`}>
      <span className={`notification-icon ${item.kind}`} aria-hidden="true"><QuickAccessIcon name={item.kind === "rescue" ? "sos" : "alarm"} /></span>
      <div className="notification-copy"><span className="notification-type">{item.kind === "warning" ? "Flood & weather" : "Rescue update"}{item.sample && " · Example"}</span><h2>{item.title}</h2><p>{item.detail}</p><time dateTime={item.at}>{notificationTime(item.at)}</time></div>
      <span className="notification-indicators">{!item.read && <span className="notification-dot"><span className="notification-sr">Unread</span></span>}<ChevronRight size={17} aria-hidden="true" /></span>
    </Link>;
  }
  return <section className="notification-page"><h1>Alerts</h1>
    {officialEnabled && area !== selectedArea && <p className="home-observation-note">Viewing {area}. Your selected town and weather notifications remain {selectedArea}.</p>}
    <div className="notification-filters" role="group" aria-label="Alert filters">{(["All","Warnings","Updates"] as const).map(value =>
      <button key={value} type="button" aria-pressed={filter === value} onClick={() => setFilter(value)}>{value}</button>)}</div>
    {showWeather && favourites.length > 0 && <label className="notification-town">Warning location
      <select value={favourite && favourites.includes(favourite) ? favourite : ""} onChange={event => setFavourite(favourites.find(town => town === event.target.value))}>
        <option value="">Current town · {currentArea}</option>
        <optgroup label="Favourite places">{favourites.map(town => <option key={town}>{town}</option>)}</optgroup>
      </select></label>}
    {showWeather && officialEnabled && <OfficialWeatherWarnings area={area} feed={official.feed} onRetry={official.retry} />}
    {showWeather && <RainAdvisories area={area} advisories={rainAdvisories} />}
    {volunteerFeed && filter !== "Warnings" && <VolunteerUpdates key={session?.uid} uid={session?.role === "volunteer" ? session.uid : undefined} />}
    {!volunteerFeed && !volunteerPreview && filter !== "All" && snapshot?.status === "ready" && !records.length && !(showWeather && (rainAdvisories.length || officialEnabled)) && <p role="status" className="notification-empty">{filter === "Updates" ? "No updates yet." : "No warnings to show."}</p>}
    {error || snapshot?.status === "unavailable" ? <div className="notification-empty" role="status"><p>{officialEnabled ? 'SOS updates are unavailable.' : 'Notifications are unavailable.'}</p><button type="button" onClick={retry}>Try again</button></div> : !snapshot ? <p role="status">Loading notifications…</p> : !records.length ? volunteerPreview || volunteerFeed || filter !== "All" || rainAdvisories.length || official.feed?.entries.length ? null : <div className="notification-empty" role="status"><Bell aria-hidden="true" /><h2>{prefix && officialEnabled ? 'No weather updates yet' : officialEnabled ? 'No SOS updates yet' : 'No notifications yet'}</h2><p>{prefix && officialEnabled ? 'Official weather warnings for this viewing town will appear here.' : 'Warnings and rescue updates will appear here.'}</p></div> : (["warning","rescue"] as const).map(kind => {
      const items = records.filter(item => item.kind === kind);
      const heading = kind === "warning" ? "Weather warnings" : "Rescue updates";
      return items.length ? <section className="alerts-group" key={kind}><h2>{heading}</h2><ul className="notification-list" aria-label={heading}>
      {groupUpdates(items).map(([latest,...earlier]) => <li key={latest.reference || latest.id}>
        {row(latest)}
        {!!earlier.length && <details className="notification-history">
          <summary>Earlier updates ({earlier.length})</summary>
          <ul>{earlier.map(item => <li key={item.id}>{row(item)}</li>)}</ul>
        </details>}
      </li>)}
    </ul></section> : null;
    })}
    {filter !== "Warnings" && volunteerPreview}
  </section>;
}
