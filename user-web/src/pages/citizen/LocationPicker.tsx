// UI component for Location Picker.
import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { ArrowLeft, Crosshair, MapPin, Search, X } from "lucide-react";
import { GoogleBasemap } from "../../components/maps/GoogleBasemap";
import { requestDeviceLocation } from "./locationLookup";
import type { LocationLookup, LocationPlace } from "./locationLookup";
import { validPoint } from "./sosModel";
import type { RescueLocation, RescuePoint } from "./sosModel";
// Handles Location Picker for this feature.
export function LocationPicker({
  initial,
  lookup,
  onConfirm,
  onClose,
}: {
  initial: RescueLocation;
  lookup: LocationLookup;
  onConfirm(value: RescueLocation): void;
  onClose(): void;
}) {
  const [selection, setSelection] = useState(initial),
    [query, setQuery] = useState(initial.address),
    [results, setResults] = useState<LocationPlace[]>([]);
  const [busy, setBusy] = useState(false),
    [error, setError] = useState("");
  const dialog = useRef<HTMLDialogElement>(null),
    pending = useRef<AbortController | null>(null);
  useEffect(() => {
    const opener = document.activeElement as HTMLElement | null;
    const previousOverflow = document.documentElement.style.overflow;
    document.documentElement.style.overflow = "hidden";
    dialog.current?.showModal();
    return () => {
      pending.current?.abort();
      document.documentElement.style.overflow = previousOverflow;
      opener?.focus();
    };
  }, []);
  // Handles request for this feature.
  function request() {
    pending.current?.abort();
    const controller = new AbortController();
    pending.current = controller;
    setBusy(true);
    setError("");
    return controller;
  }
  // Handles select Place for this feature.
  function selectPlace(place: LocationPlace) {
    setSelection({
      point: place.point,
      address: place.address,
      confirmed: false,
    });
    setResults([]);
  }
  // Handles search for this feature.
  async function search() {
    if (!query.trim()) return;
    const controller = request();
    setSelection({ address: "", confirmed: false });
    try {
      const places = await lookup.search(query.trim(), controller.signal);
      if (controller.signal.aborted) return;
      if (!places.length) {
        setError(
          "No places found. Try a more specific address or choose the pin on the map.",
        );
        return;
      }
      selectPlace(places[0]);
      setResults(places.length > 1 ? places.slice(0, 5) : []);
    } catch (issue) {
      if (!controller.signal.aborted)
        setError(
          issue instanceof Error
            ? issue.message
            : "Address search is unavailable.",
        );
    } finally {
      if (!controller.signal.aborted) setBusy(false);
    }
  }
  // Handles choose for this feature.
  async function choose(point: RescuePoint) {
    const controller = request();
    setSelection({ point, address: "", confirmed: false });
    setResults([]);
    try {
      const place = await lookup.reverse(point, controller.signal);
      if (!controller.signal.aborted && place)
        setSelection({ point, address: place.address, confirmed: false });
    } catch {
      /* The manually chosen point remains usable without an address lookup. */
    } finally {
      if (!controller.signal.aborted) setBusy(false);
    }
  }
  // Handles locate for this feature.
  async function locate() {
    const controller = request();
    setResults([]);
    try {
      const position = await requestDeviceLocation();
      if (controller.signal.aborted) return;
      setSelection(position);
      const place = position.point
        ? await lookup
            .reverse(position.point, controller.signal)
            .catch(() => null)
        : null;
      if (!controller.signal.aborted && place)
        setSelection({ ...position, address: place.address });
    } catch (issue) {
      if (!controller.signal.aborted)
        setError(
          issue instanceof Error ? issue.message : "Location is unavailable.",
        );
    } finally {
      if (!controller.signal.aborted) setBusy(false);
    }
  }
  return createPortal(
    <dialog
      className="sos-map-page"
      ref={dialog}
      aria-label="Rescue location"
      onCancel={(event) => {
        event.preventDefault();
        onClose();
      }}
    >
      <div className="sos-map-page-layout">
        <div className="sos-map-picker-canvas">
          <GoogleBasemap
            items={[]}
            onSelect={() => {}}
            zoom={selection.point ? 16 : 12}
            center={selection.point}
            onPickPosition={(point) => {
              void choose(point);
            }}
            onDragPosition={(point) => {
              void choose(point);
            }}
            gestureHandling="greedy"
            mapLabel="Choose rescue location on Google Maps"
          />
          <MapPin
            className={`sos-map-center-pin${selection.point ? " is-selected" : ""}`}
            size={40}
            fill="var(--rf-blue-strong)"
            color="white"
            aria-hidden="true"
          />
          <header>
            <button type="button" aria-label="Back to SOS" onClick={onClose}>
              <ArrowLeft size={20} />
            </button>
            <h2>Rescue location</h2>
            <button
              type="button"
              aria-label="Close location picker"
              onClick={onClose}
            >
              <X size={20} />
            </button>
          </header>
          <form
            className="sos-map-search"
            onSubmit={(event) => {
              event.preventDefault();
              event.stopPropagation();
              void search();
            }}
          >
            <input
              aria-label="Search address or place"
              placeholder="Search address or place"
              value={query}
              onChange={(event) => setQuery(event.target.value)}
            />
            <button
              type="submit"
              aria-label="Search places"
              disabled={busy || !query.trim()}
            >
              <Search size={20} />
            </button>
          </form>
          {!!results.length && (
            <ul className="sos-map-results" aria-label="Search results">
              {results.map((place, index) => (
                <li key={index}>
                  <button
                    type="button"
                    onClick={() => {
                      pending.current?.abort();
                      setBusy(false);
                      selectPlace(place);
                    }}
                  >
                    {place.address}
                  </button>
                </li>
              ))}
            </ul>
          )}
          <button
            className="sos-map-locate"
            type="button"
            aria-label="Use my location"
            disabled={busy}
            onClick={() => {
              void locate();
            }}
          >
            <Crosshair size={23} />
          </button>
          {error && (
            <div className="sos-map-error" role="alert">
              {error}
              {query.trim() && (
                <a
                  href={`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(query.trim())}`}
                  target="_blank"
                  rel="noreferrer"
                >
                  Search in Google Maps
                </a>
              )}
            </div>
          )}
        </div>
        <section className="sos-map-selection">
          <span className="sos-map-handle" aria-hidden="true" />
          <h3>
            {selection.address ||
              (selection.point
                ? "Selected map location"
                : "Choose where help is needed")}
          </h3>
          <p>
            {busy
              ? "Finding location…"
              : "Search, tap, or move the map to place the pin where help is needed."}
          </p>
          {selection.point && (
            <>
              <small>
                {selection.point.lat.toFixed(5)},{" "}
                {selection.point.lng.toFixed(5)}
              </small>
              <a
                href={`https://www.google.com/maps/search/?api=1&query=${selection.point.lat},${selection.point.lng}`}
                target="_blank"
                rel="noreferrer"
              >
                Open in Google Maps
              </a>
            </>
          )}
          <button
            className="sos-submit"
            type="button"
            disabled={busy || !validPoint(selection.point)}
            onClick={() => onConfirm({ ...selection, confirmed: true })}
          >
            Confirm location
          </button>
        </section>
      </div>
    </dialog>,
    document.body,
  );
}
