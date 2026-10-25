import { useEffect, useMemo, useRef, useState } from "react";
import { Crosshair, MapPin } from "lucide-react";
import { GoogleBasemap } from "../../components/maps/GoogleBasemap";
import { Dialog } from "../../components/ui";
import { validPoint } from "./sosModel";
import type { RescueLocation, RescuePoint } from "./sosModel";
export function SosLocation({ value, onChange }: { value: RescueLocation; onChange(value: RescueLocation): void }) {
  const [picker, setPicker] = useState(false), [busy, setBusy] = useState(false), [message, setMessage] = useState("");
  const [latitude, setLatitude] = useState(value.point ? String(value.point.lat) : "");
  const [longitude, setLongitude] = useState(value.point ? String(value.point.lng) : "");
  const life = useRef({ mounted: true, version: 0 });
  const latest = useRef(value);
  useEffect(() => { latest.current = value; }, [value]);
  useEffect(() => { const state = life.current; state.mounted = true; return () => { state.mounted = false; state.version++; }; }, []);
  function select(point: RescuePoint) {
    life.current.version++; setBusy(false);
    setLatitude(String(point.lat)); setLongitude(String(point.lng));
    onChange({ ...value, point, confirmed: false, observedAt: undefined, accuracy: undefined });
  }
  function coordinates(lat: string, lng: string) {
    life.current.version++; setBusy(false); setLatitude(lat); setLongitude(lng);
    const point = lat.trim() && lng.trim() ? { lat: Number(lat), lng: Number(lng) } : undefined;
    onChange({ ...value, point: validPoint(point) ? point : undefined, confirmed: false, observedAt: undefined, accuracy: undefined });
  }
  function locate() {
    if (!navigator.geolocation) { setMessage("Location is unavailable. Choose the rescue location manually."); setPicker(true); return; }
    const version = ++life.current.version;
    setBusy(true); setMessage("Finding your location…");
    navigator.geolocation.getCurrentPosition(position => {
      if (!life.current.mounted || life.current.version !== version) return;
      const point = { lat: position.coords.latitude, lng: position.coords.longitude };
      setBusy(false);
      if (!validPoint(point)) { setMessage("Location is unavailable. Choose the location manually."); return; }
      setLatitude(String(point.lat)); setLongitude(String(point.lng));
      onChange({ ...latest.current, point, confirmed: false, observedAt: new Date(position.timestamp).toISOString(), accuracy: position.coords.accuracy });
      setMessage(`Location received · Accuracy ±${Math.round(position.coords.accuracy)} m. Check the pin before confirming.`);
    }, issue => {
      if (!life.current.mounted || life.current.version !== version) return;
      setBusy(false); setMessage(issue.code === 1 ? "Location permission denied. You can set the location manually." : "Location timed out or is unavailable. Try again or set it manually.");
    }, { timeout: 10000, maximumAge: 0, enableHighAccuracy: true });
  }
  const items = useMemo(() => validPoint(value.point) ? [{ id: "rescue-pin", kind: "case" as const, title: "Selected rescue location", position: value.point!, summary: "", status: "Selected", meta: "", sample: false }] : [], [value.point]);
  function map(large = false) { return <div className={`sos-location-map${large ? " is-picker" : ""}`}><GoogleBasemap items={items} onSelect={() => {}} zoom={value.point ? 16 : 12} center={value.point} onPickPosition={select} mapLabel="Rescue location map" publicMarkers /></div>; }
  return <div className="sos-location">
    {map()}
    <label className="sos-address">Rescue address or landmark (optional)<input value={value.address} autoComplete="street-address" placeholder="Add an address or landmark" onChange={event => onChange({ ...value, address: event.target.value, confirmed: false })} /></label>
    <div className="sos-location-actions"><button type="button" disabled={busy} onClick={locate}><Crosshair size={18} />{busy ? "Locating…" : "Use my location"}</button><button type="button" onClick={() => setPicker(true)}><MapPin size={18} />Set manually</button></div>
    {message && <p className="sos-location-message" role="status">{message}</p>}
    {value.point && <small className="sos-coordinates">{value.point.lat.toFixed(5)}, {value.point.lng.toFixed(5)}{value.observedAt ? ` · Recorded ${new Date(value.observedAt).toLocaleTimeString("en-MY", { hour: "2-digit", minute: "2-digit" })}` : " · Manually selected"}</small>}
    <label className="sos-check"><input type="checkbox" checked={value.confirmed} disabled={!validPoint(value.point)} onChange={event => onChange({ ...value, confirmed: event.target.checked })} />I confirm this location is correct.</label>
    {picker && <Dialog title="Rescue location" onClose={() => setPicker(false)}>
      <div className="sos-picker-content">{map(true)}<p>Tap the map or enter coordinates to place the pin where help is needed.</p>
      <div className="sos-coordinate-fields"><label>Latitude<input type="number" step="any" min="-90" max="90" value={latitude} onChange={event => coordinates(event.target.value, longitude)} /></label><label>Longitude<input type="number" step="any" min="-180" max="180" value={longitude} onChange={event => coordinates(latitude, event.target.value)} /></label></div>
      <button className="sos-submit" type="button" disabled={!validPoint(value.point)} onClick={() => { onChange({ ...value, confirmed: true }); setPicker(false); }}>Confirm location</button></div>
    </Dialog>}
  </div>;
}
