// UI component for Citizen Push Settings.
import { QuickAccessIcon } from "../../components/navigation/QuickAccessIcon";
import { useEffect, useRef, useState } from "react";
import {
  citizenPushConfigured,
  citizenPushEnabled,
  disableCitizenPush,
  enableCitizenPush,
  supportsCitizenPush,
  syncCitizenWeatherArea,
  type AppPushRole,
} from "../../lib/citizenPush";
import { homeAreas, type HomeArea } from "../citizen/homeAreas";
import {
  retryWeatherPreferenceSync,
  useWeatherSyncState,
} from "../../lib/weatherPreferenceSyncState";
import {
  saveForecastArea,
  useSelectedForecastArea,
} from "../citizen/selectedForecastArea";
import "./NotificationSwitch.css";

// Handles Citizen Push Settings for this feature.
export function CitizenPushSettings({
  uid,
  role = "citizen",
}: {
  uid?: string;
  role?: AppPushRole;
}) {
  return <PushSettingsState key={`${uid}:${role}`} uid={uid} role={role} />;
}

// Handles Push Settings State for this feature.

function PushSettingsState({ uid, role }: { uid?: string; role: AppPushRole }) {
  const alive = useRef(true);
  const [enabled, setEnabled] = useState(false);
  const [checkedUid, setCheckedUid] = useState<string>();
  const checking = Boolean(uid && checkedUid !== `${uid}:${role}`);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const supported = supportsCitizenPush();
  const area = useSelectedForecastArea();
  const weatherSync = useWeatherSyncState(uid, area);
  const [adminArea, setAdminArea] = useState<HomeArea | "">("");
  const [confirmedAdminArea, setConfirmedAdminArea] = useState<HomeArea>();
  const label =
    role === "admin"
      ? "Admin & weather notifications"
      : role === "volunteer"
        ? "Rescue & weather notifications"
        : "SOS & weather notifications";
  useEffect(() => {
    if (!uid) return;
    alive.current = true;
    let active = true;
    void citizenPushEnabled(uid, role)
      .then((value) => {
        if (active) setEnabled(value);
      })
      .catch(() => {
        if (active)
          setMessage("Could not check this browser’s notification setting.");
      })
      .finally(() => {
        if (active) setCheckedUid(`${uid}:${role}`);
      });
    return () => {
      active = false;
      alive.current = false;
    };
  }, [uid, role]);

  // Handles toggle for this feature.

  async function toggle() {
    if (!uid || busy) return;
    setBusy(true);
    setMessage("");
    try {
      if (enabled) await disableCitizenPush(uid, role);
      else
        await enableCitizenPush(
          uid,
          role,
          role === "admin" ? adminArea || undefined : undefined,
        );
      if (!alive.current) return;
      setEnabled(!enabled);
      if (!enabled && role === "admin" && adminArea) {
        setConfirmedAdminArea(adminArea);
        saveForecastArea(adminArea);
      }
      if (enabled)
        window.dispatchEvent(
          new CustomEvent("rescuflow:push-disabled", { detail: { uid } }),
        );
      else if (role !== "admin") retryWeatherPreferenceSync();
    } catch (error) {
      if (!alive.current) return;
      setMessage(
        error instanceof Error
          ? error.message
          : "Notification settings could not be saved.",
      );
      // Device enrolment can succeed while its separate town save fails.
      // Reflect the confirmed device state rather than pretending it is off.
      setEnabled(await citizenPushEnabled(uid, role).catch(() => enabled));
    } finally {
      setBusy(false);
    }
  }
  // Handles save Admin Town for this feature.
  async function saveAdminTown() {
    if (!uid || !adminArea || busy) return;
    setBusy(true);
    setMessage("");
    try {
      if (!(await syncCitizenWeatherArea(uid, adminArea)))
        throw new Error("Enable notifications before saving a town.");
      if (!alive.current) return;
      setConfirmedAdminArea(adminArea);
      saveForecastArea(adminArea);
    } catch (error) {
      setMessage(
        error instanceof Error
          ? error.message
          : "Could not save notification town.",
      );
    } finally {
      setBusy(false);
    }
  }

  return (
    <>
      <div className="ios-inset-group">
        <div className="ios-settings-row">
          <span className="ios-settings-icon blue">
            <QuickAccessIcon name="sos" />
          </span>
          <span>{label}</span>
          <button
            type="button"
            role="switch"
            aria-label={label.replace("&", "and")}
            aria-checked={enabled}
            aria-busy={busy || checking}
            className="notification-switch"
            disabled={
              !uid ||
              !supported ||
              (!citizenPushConfigured && !enabled) ||
              busy ||
              checking ||
              (role === "admin" && !enabled && !adminArea)
            }
            onClick={() => void toggle()}
          >
            <span aria-hidden="true" />
            {busy ? "Saving…" : checking ? "Checking…" : enabled ? "On" : "Off"}
          </button>
        </div>
      </div>
      <p className="ios-footer-copy" role="status">
        {message ||
          (!uid
            ? "Sign in to enable notifications."
            : !supported
              ? "This browser does not support notifications for this app."
              : enabled
                ? "Notifications are on for this browser."
                : !citizenPushConfigured
                  ? "Notifications are unavailable right now."
                  : "Get rescue messages and weather alerts. Delivery depends on browser and device support.")}
      </p>
      {uid && role === "admin" && (
        <div className="ios-footer-copy">
          <label htmlFor="admin-notification-town">Notification town</label>
          <select
            id="admin-notification-town"
            value={adminArea}
            disabled={busy || checking}
            onChange={(event) =>
              setAdminArea(event.target.value as HomeArea | "")
            }
          >
            <option value="">Select town</option>
            {Object.keys(homeAreas).map((town) => (
              <option key={town} value={town}>
                {town}
              </option>
            ))}
          </select>
          {enabled && (
            <button
              type="button"
              className="rf-button"
              disabled={!adminArea || busy || adminArea === confirmedAdminArea}
              onClick={() => void saveAdminTown()}
            >
              Save notification town
            </button>
          )}
          <p role="status">
            {confirmedAdminArea
              ? `Notification town confirmed: ${confirmedAdminArea}.`
              : "Select a town for weather notifications."}
          </p>
        </div>
      )}
      {uid && role !== "admin" && (
        <div className="ios-footer-copy">
          <p>Selected town: {area}.</p>
          <p role="status">
            {weatherSync?.status === "saving"
              ? `Saving notification town: ${area}…`
              : weatherSync?.status === "saved"
                ? `Notification town confirmed: ${area}.`
                : weatherSync?.status === "failed"
                  ? "Notification town could not be saved. Your local selection is unchanged."
                  : weatherSync?.status === "disabled"
                    ? "Weather notifications are off for this browser."
                    : "Notification town has not been confirmed for this browser."}
            {weatherSync?.confirmedArea && weatherSync.status !== "saved"
              ? ` Last confirmed town: ${weatherSync.confirmedArea}.`
              : ""}
          </p>
          {weatherSync?.status === "failed" && (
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
    </>
  );
}
