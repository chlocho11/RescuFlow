// UI component for Sos Location.
import { useEffect, useMemo, useRef, useState } from "react";
import { Crosshair, MapPin } from "lucide-react";
import { useSearchParams } from "react-router";
import { GoogleBasemap } from "../../components/maps/GoogleBasemap";
import { LocationPicker } from "./LocationPicker";
import { googleLocationLookup, requestDeviceLocation } from "./locationLookup";
import type { LocationLookup } from "./locationLookup";
import { validPoint } from "./sosModel";
import type { RescueLocation, RescuePoint } from "./sosModel";
// Handles Sos Location for this feature.
export function SosLocation({
  value,
  onChange,
  lookup = googleLocationLookup,
}: {
  value: RescueLocation;
  onChange(value: RescueLocation): void;
  lookup?: LocationLookup;
}) {
  const [params, setParams] = useSearchParams();
  const picker = params.get("location") === "edit";
  const [busy, setBusy] = useState(false),
    [message, setMessage] = useState("");
  const life = useRef({ mounted: true, version: 0 });
  const pendingLookup = useRef<AbortController | null>(null);
  useEffect(() => {
    const state = life.current;
    state.mounted = true;
    return () => {
      state.mounted = false;
      state.version++;
      pendingLookup.current?.abort();
    };
  }, []);
  // Handles close for this feature.
  function close() {
    setParams(
      (previous) => {
        const next = new URLSearchParams(previous);
        next.delete("location");
        return next;
      },
      { replace: true },
    );
  }
  // Handles open for this feature.
  function open() {
    pendingLookup.current?.abort();
    life.current.version++;
    setBusy(false);
    setParams((previous) => {
      const next = new URLSearchParams(previous);
      next.set("location", "edit");
      return next;
    });
  }
  // Handles select for this feature.
  function select(point: RescuePoint) {
    pendingLookup.current?.abort();
    life.current.version++;
    setBusy(false);
    onChange({
      ...value,
      point,
      address: "",
      confirmed: false,
      observedAt: undefined,
      accuracy: undefined,
    });
  }
  // Handles locate for this feature.
  async function locate() {
    pendingLookup.current?.abort();
    const controller = new AbortController();
    pendingLookup.current = controller;
    const version = ++life.current.version;
    setBusy(true);
    setMessage("Finding your location…");
    try {
      const position = await requestDeviceLocation();
      if (!life.current.mounted || life.current.version !== version) return;
      const place = position.point
        ? await lookup
            .reverse(position.point, controller.signal)
            .catch(() => null)
        : null;
      if (!life.current.mounted || life.current.version !== version) return;
      onChange({ ...position, address: place?.address || "" });
      setMessage(
        `Location received · Accuracy ±${Math.round(position.accuracy || 0)} m. Check the pin before confirming.`,
      );
    } catch (issue) {
      if (life.current.mounted && life.current.version === version)
        setMessage(
          issue instanceof Error ? issue.message : "Location is unavailable.",
        );
    } finally {
      if (life.current.mounted && life.current.version === version)
        setBusy(false);
    }
  }
  const items = useMemo(
    () =>
      validPoint(value.point)
        ? [
            {
              id: "rescue-pin",
              kind: "case" as const,
              title: "Selected rescue location",
              position: value.point!,
              summary: "",
              status: "Selected",
              meta: "",
              sample: false,
            },
          ]
        : [],
    [value.point],
  );
  return (
    <div className="sos-location">
      <div className="sos-location-map">
        <GoogleBasemap
          items={items}
          onSelect={() => {}}
          zoom={value.point ? 16 : 12}
          center={value.point}
          onPickPosition={select}
          mapLabel="Rescue location map"
          publicMarkers
        />
      </div>
      <label className="sos-address">
        Rescue address or landmark (optional)
        <input
          value={value.address}
          autoComplete="street-address"
          placeholder="Add an address or landmark"
          onChange={(event) => {
            pendingLookup.current?.abort();
            life.current.version++;
            setBusy(false);
            onChange({
              ...value,
              address: event.target.value,
              confirmed: false,
            });
          }}
        />
      </label>
      <div className="sos-location-actions">
        <button
          type="button"
          disabled={busy}
          onClick={() => {
            void locate();
          }}
        >
          <Crosshair size={18} />
          {busy ? "Locating…" : "Use my location"}
        </button>
        <button type="button" onClick={open}>
          <MapPin size={18} />
          Set manually
        </button>
      </div>
      {message && (
        <p className="sos-location-message" role="status">
          {message}
        </p>
      )}
      {value.point && (
        <small className="sos-coordinates">
          {value.point.lat.toFixed(5)}, {value.point.lng.toFixed(5)}
          {value.observedAt
            ? ` · Recorded ${new Date(value.observedAt).toLocaleTimeString("en-MY", { hour: "2-digit", minute: "2-digit" })}`
            : " · Manually selected"}
        </small>
      )}
      <label className="sos-check">
        <input
          type="checkbox"
          checked={value.confirmed}
          disabled={!validPoint(value.point)}
          onChange={(event) =>
            onChange({ ...value, confirmed: event.target.checked })
          }
        />
        I confirm this location is correct.
      </label>
      {picker && (
        <LocationPicker
          initial={value}
          lookup={lookup}
          onClose={close}
          onConfirm={(next) => {
            life.current.version++;
            onChange(next);
            close();
          }}
        />
      )}
    </div>
  );
}
