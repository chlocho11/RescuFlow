// UI component for User Shell.
import {
  CitizenRescueEventsProvider,
  useCitizenRescueEvents,
} from "../../pages/citizen/CitizenRescueEventsProvider";
import {
  MonitoringAlertsProvider,
  useMonitoringAlerts,
} from "../../features/monitoring-alerts/MonitoringAlertsProvider";
import { MonitoringAlertNotice } from "../../features/monitoring-alerts/MonitoringAlertViews";
import { Menu, ShieldCheck, User } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { Link, Outlet, useLocation } from "react-router";
import { HomeHeader } from "../../components/navigation/HomeHeader";
import { AlertsLink } from "../../components/navigation/AlertsLink";
import type { Role } from "../../../../dev-mocks/scenario";
import { Feedback } from "../../components/ui";
import { useSession } from "../context";
import { MobilePage } from "./MobilePage";
import { useHomeScroll } from "../homeScroll";
import { navigationOrigin } from "../navigation";
import { SideNavigation } from "../../components/navigation/SideNavigation";
import { BottomNavigation } from "../../components/navigation/BottomNavigation";
import { useWeatherBannerPreference } from "../../pages/common/weatherBannerPreference";
import { WeatherWarningNotice } from "../../pages/citizen/WeatherWarningNotice";
import { InAppNotice } from "../../components/InAppNotice";
import { VolunteerMissionNotice } from "../../pages/volunteer/VolunteerMissionNotice";
import { useSelectedForecastArea } from "../../pages/citizen/selectedForecastArea";
import { WeatherPushPreferenceSync } from "../../lib/WeatherPushPreferenceSync";
import {
  retryWeatherPreferenceSync,
  useWeatherSyncState,
} from "../../lib/weatherPreferenceSyncState";
import {
  AppNotificationsProvider,
  useAppNotifications,
} from "../../features/shared-notifications/AppNotifications";
import { AppNotificationNotice } from "../../features/shared-notifications/AppNotificationViews";
import { usePublishedMonitoringUpdates } from "../../features/monitoring-data/usePublishedMonitoringUpdates";
import {
  ActiveRescueLocationNotice,
  RescueLocationSharingProvider,
} from "../../features/live-location/ShareRescueLocation";

// Handles User Shell for this feature.
export function UserShell({ role = "citizen" }: { role?: Role }) {
  usePublishedMonitoringUpdates();
  const { session } = useSession();
  const content =
    role === "volunteer" ? (
      <UserShellContent role={role} />
    ) : (
      <CitizenRescueEventsProvider
        uid={session?.role === "volunteer" ? undefined : session?.uid}
      >
        <UserShellContent role={role} />
      </CitizenRescueEventsProvider>
    );
  return (
    <AppNotificationsProvider
      uid={session?.uid}
      role={role === "volunteer" ? "volunteer" : "citizen"}
    >
      <MonitoringAlertsProvider
        clientNotices={!session?.uid}
        scope={`${session?.role ?? "guest"}:${session?.uid ?? "guest"}`}
      >
        <RescueLocationSharingProvider
          key={session?.uid || "guest"}
          uid={session?.uid}
        >
          {content}
        </RescueLocationSharingProvider>
      </MonitoringAlertsProvider>
    </AppNotificationsProvider>
  );
}
// Handles User Shell Content for this feature.
function UserShellContent({ role }: { role: Role }) {
  const rescueEvents = useCitizenRescueEvents();
  const unread =
    rescueEvents?.notificationsSnapshot?.records.filter((item) => !item.read) ??
    [];
  const monitoring = useMonitoringAlerts();
  const activity = useAppNotifications();
  const unreadCount = unread.length + monitoring.unread + activity.unread;
  const unreadRequests = new Set(
    unread.map((item) => item.reference).filter(Boolean),
  ).size;
  const [drawer, setDrawer] = useState(false);
  const menuButton = useRef<HTMLButtonElement>(null);
  const { session, signOut, clear } = useSession();
  const location = useLocation();
  const path = location.pathname;
  useHomeScroll(role, session?.uid);
  const alarmScreen = path === "/alarm" || path === "/volunteer/alarm";
  const mapScreen = path.endsWith("/map");
  const homeScreen =
    path === "/" ||
    path === "/volunteer/home" ||
    (!session && /^\/(sos|track|requests|chat)(?:\/|$)/.test(path));
  useEffect(() => {
    clear();
  }, [path]); // eslint-disable-line
  const volunteer = role === "volunteer";
  const alertsTo =
    volunteer || session?.role === "volunteer"
      ? "/volunteer/alerts"
      : "/alerts";
  // Reading another town's warning must not change the notification subscription.
  const selectedTown = useSelectedForecastArea();
  const citizenUid =
    !volunteer && session?.role !== "volunteer" ? session?.uid : undefined;
  const weatherUid = volunteer ? session?.uid : citizenUid;
  const weatherSync = useWeatherSyncState(weatherUid, selectedTown);
  const banners = useWeatherBannerPreference(
    volunteer ? session?.uid : citizenUid,
    volunteer,
  );
  return (
    <div
      className={`rf-app ${volunteer ? "rf-volunteer" : "rf-citizen"}${homeScreen ? " rf-home-screen" : mapScreen ? " rf-citizen-map-screen" : ""}`}
    >
      <WeatherPushPreferenceSync uid={weatherUid} area={selectedTown} />
      <a className="rf-skip" href="#rf-main">
        Skip to content
      </a>
      {homeScreen ? (
        <HomeHeader
          onMenu={() => setDrawer(true)}
          expanded={drawer}
          menuRef={menuButton}
          alertsTo={alertsTo}
          uid={session?.uid}
          unread={unreadCount}
        />
      ) : (
        !mapScreen &&
        !alarmScreen && (
          <header className="rf-user-header">
            <button
              type="button"
              className="rf-icon"
              onClick={() => setDrawer(true)}
              ref={menuButton}
              aria-label="Open menu"
              aria-expanded={drawer}
              aria-haspopup="dialog"
            >
              <Menu />
            </button>
            <div className="rf-shell-header-actions">
              <Link
                className="rf-icon"
                to={volunteer ? "/volunteer/profile" : "/profile"}
                state={navigationOrigin(location)}
                aria-label="Profile"
              >
                <User />
              </Link>
              <AlertsLink to={alertsTo} unread={unreadCount} />
            </div>
          </header>
        )
      )}
      {(mapScreen || alarmScreen) && (
        <div
          className="rf-alerts-floating"
          data-screen={mapScreen ? "map" : "alarm"}
        >
          <AlertsLink to={alertsTo} unread={unreadCount} />
        </div>
      )}
      {!alarmScreen && <ActiveRescueLocationNotice />}
      <main
        key={mapScreen ? "map" : homeScreen ? "home" : "page"}
        id="rf-main"
        tabIndex={-1}
        className={path.endsWith("/map") ? "rf-main map-page" : "rf-main"}
      >
        <Feedback />
        {(weatherSync?.status === "saving" ||
          weatherSync?.status === "failed") && (
          <div className="ios-footer-copy" role="status">
            <p>
              {weatherSync.status === "saving"
                ? `Saving weather notification town: ${selectedTown}…`
                : `Weather notification town could not be saved. Your selected town remains ${selectedTown}.${weatherSync.confirmedArea ? ` Last confirmed notification town: ${weatherSync.confirmedArea}.` : ""}`}
            </p>
            {weatherSync.status === "failed" && (
              <button
                type="button"
                className="rf-button"
                onClick={retryWeatherPreferenceSync}
              >
                Retry notification town
              </button>
            )}
          </div>
        )}
        <Outlet />
      </main>
      <div className="rf-in-app-notices">
        <AppNotificationNotice
          monitoringEnabled={banners.enabled}
          role={volunteer ? "volunteer" : "citizen"}
        />
        <MonitoringAlertNotice
          enabled={banners.enabled}
          volunteer={volunteer || session?.role === "volunteer"}
        />
        {banners.enabled && (
          <WeatherWarningNotice
            uid={volunteer ? session?.uid : citizenUid}
            area={selectedTown}
            volunteer={volunteer}
          />
        )}
        {volunteer && activity.status === "unavailable" && (
          <VolunteerMissionNotice uid={session?.uid} />
        )}
        {!volunteer && rescueEvents?.notice && (
          <InAppNotice
            key={rescueEvents.notice.id}
            label="New SOS update"
            closeLabel="Dismiss SOS update"
            title={rescueEvents.notice.title}
            onDismiss={rescueEvents.dismissNotice}
          >
            <Link
              to={
                rescueEvents.notice.reference
                  ? "/track"
                  : `/alerts/${encodeURIComponent(rescueEvents.notice.id)}`
              }
              state={
                rescueEvents.notice.reference
                  ? { requestReference: rescueEvents.notice.reference }
                  : undefined
              }
              onClick={() => {
                void rescueEvents
                  .markRead(rescueEvents.notice!.id)
                  .catch(() => {});
                rescueEvents.dismissNotice();
              }}
            >
              View update
            </Link>
          </InAppNotice>
        )}
      </div>
      <BottomNavigation
        volunteer={volunteer}
        guest={!volunteer && (!session || session.role === "volunteer")}
        unreadRequests={unreadRequests}
      />
      {drawer && (
        <SideNavigation
          openerRef={menuButton}
          volunteer={volunteer || session?.role === "volunteer"}
          signedIn={!!session}
          onClose={() => setDrawer(false)}
          onSignOut={signOut}
        />
      )}
    </div>
  );
}
// Handles Restricted for this feature.
export function Restricted({ children }: { children: React.ReactNode }) {
  return (
    <MobilePage ignoreOrigin title="Volunteer access" back="/" backLabel="Home">
      <div className="rf-restricted ios-restricted">
        <ShieldCheck />
        <h2>Restricted operational access</h2>
        {children}
        <Link className="rf-button" to="/volunteer/account">
          Review application details
        </Link>
      </div>
    </MobilePage>
  );
}
