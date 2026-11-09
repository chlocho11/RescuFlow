/// <reference types="google.maps" />
import { useEffect, useRef, useState } from 'react';
import { importLibrary } from '@googlemaps/js-api-loader';
import type { MapItem } from '../../../../dev-mocks/awareness';

import { configureMaps } from "./mapsLoader";
import { radarTileUrl, radarZoom, type RadarFrame } from "./rainViewer";
export function GoogleBasemap({ items, onSelect, zoom, center, publicMarkers = false, onPickPosition, onDragPosition, gestureHandling = "cooperative", mapLabel = "Google map of Selangor", radarMode, radarFrame, onViewportCenter }: {
  items: (MapItem & { sample?: boolean })[];
  onSelect: (id: string) => void;
  zoom: number;
  center?: google.maps.LatLngLiteral;
  publicMarkers?: boolean;
  onPickPosition?: (point: google.maps.LatLngLiteral) => void;
  mapLabel?: string;
  onDragPosition?: (point: google.maps.LatLngLiteral) => void;
  gestureHandling?: google.maps.MapOptions["gestureHandling"];
  radarMode?: boolean;
  radarFrame?: RadarFrame;
  onViewportCenter?: (point: google.maps.LatLngLiteral) => void;
}) {
  const host = useRef<HTMLDivElement>(null);
  const map = useRef<google.maps.Map | null>(null);
  const select = useRef(onSelect);
  const [ready, setReady] = useState(false);
  const key = import.meta.env.VITE_GOOGLE_MAPS_API_KEY?.trim();
  const [status, setStatus] = useState(key ? 'Loading Google Maps…' : 'Google Maps is not configured. The map item list is still available.');
  useEffect(() => { select.current = onSelect; }, [onSelect]);
  useEffect(() => {
    if (!key) return;
    let disposed = false;
    const timeout = window.setTimeout(() => {
      if (!disposed) setStatus('Google Maps could not load. Check connectivity, API key restrictions and billing. Use the map item list below.');
    }, 20000);
    async function load() {
      try {
        configureMaps();
        const { Map } = await importLibrary('maps');
        await importLibrary('marker');
        if (disposed || !host.current) return;
        map.current = new Map(host.current, {
          center: { lat: 3.05, lng: 101.59 }, zoom: 12,
          mapId: import.meta.env.VITE_GOOGLE_MAPS_MAP_ID || 'DEMO_MAP_ID',
          disableDefaultUI: true, clickableIcons: false,
          gestureHandling, keyboardShortcuts: true,
        });
        window.clearTimeout(timeout);
        setReady(true);
        setStatus('');
      } catch {
        if (!disposed) {
          window.clearTimeout(timeout);
          setStatus('Google Maps could not load. Check connectivity, API key restrictions and billing. Use the map item list below.');
        }
      }
    }
    void load();
    return () => {
      disposed = true;
      window.clearTimeout(timeout);
      map.current = null;
    };
  }, [key, gestureHandling]);
  useEffect(() => {
    if (!ready || !map.current || !onPickPosition) return;
    const listener = map.current.addListener("click", (event: google.maps.MapMouseEvent) => {
      if (event.latLng) onPickPosition(event.latLng.toJSON());
    });
    return () => listener.remove();
  }, [ready, onPickPosition]);
  useEffect(() => {
    if (!ready || !map.current || !onDragPosition) return;
    const current = map.current;
    let dragged = false;
    const start = current.addListener("dragstart", () => { dragged = true; });
    const end = current.addListener("idle", () => {
      if (!dragged) return;
      dragged = false;
      const center = current.getCenter();
      if (center) onDragPosition(center.toJSON());
    });
    return () => { start.remove(); end.remove(); };
  }, [ready, onDragPosition]);
  useEffect(() => {
    if (!ready || !map.current) return;
    if (radarMode !== undefined) {
      const limit = radarMode ? radarZoom : null;
      map.current.setOptions({ minZoom: limit, maxZoom: limit });
    }
    map.current.setZoom(zoom);
  }, [zoom, ready, radarMode]);
  useEffect(() => { if (ready && center) map.current?.panTo(center); }, [center, ready]);
  useEffect(() => {
    if (!ready || !map.current || !onViewportCenter) return;
    const current = map.current;
    const report = () => {
      const point = current.getCenter();
      if (point) onViewportCenter(point.toJSON());
    };
    const listener = current.addListener("idle", report);
    report();
    return () => listener.remove();
  }, [ready, onViewportCenter]);
  useEffect(() => {
    if (!ready || !map.current || !radarFrame) return;
    const layers = map.current.overlayMapTypes;
    const overlay = new google.maps.ImageMapType({
      name: "RainViewer radar",
      tileSize: new google.maps.Size(256, 256),
      opacity: 0.72,
      getTileUrl: (point, level) => radarTileUrl(radarFrame, point, level),
    });
    layers.push(overlay);
    return () => {
      const index = layers.getArray().indexOf(overlay);
      if (index >= 0) layers.removeAt(index);
    };
  }, [ready, radarFrame]);
  useEffect(() => {
    if (!ready || !map.current) return;
    const markers = items.map(item => {
      const content = publicMarkers ? document.createElement('div') : undefined;
      if (content) {
        content.className = `citizen-map-marker ${item.kind}`;
        const shapes: Record<string, string> = {
          station: '<path d="M3 8q3-4 6 0t6 0 6 0M3 15q3-4 6 0t6 0 6 0"/>',
          warning: '<path d="m12 3 10 18H2Z"/><path d="M12 9v5m0 3v1"/>',
          shelter: '<path d="m3 11 9-8 9 8M5 10v11h14V10M10 21v-7h4v7"/>',
          rainfall: '<path d="M4 13a5 5 0 1 1 10-6 4 4 0 0 1 5 7M7 16l-1 4m6-4-1 4m6-4-1 4"/>',
          forecast: '<path d="M4 13a5 5 0 1 1 10-6 4 4 0 0 1 5 7M7 16l-1 4m6-4-1 4m6-4-1 4"/>',
          case: '<path d="M12 4v16M4 12h16"/>',
        };
        content.innerHTML = `<svg width="21" height="21" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${shapes[item.kind] || shapes.case}</svg>`;
      }
      const marker = new google.maps.marker.AdvancedMarkerElement({
        map: map.current, position: item.position,
        title: `${item.sample === false ? '' : 'Sample: '}${item.title}`,
        ...(content ? { content, gmpClickable: !radarMode } : {}),
      });
      const listener = radarMode ? undefined : marker.addListener('click', () => select.current(item.id));
      return { marker, listener };
    });
    return () => markers.forEach(({ marker, listener }) => {
      listener?.remove();
      marker.map = null;
    });
  }, [items, ready, publicMarkers, radarMode]);
  return <>
    <div ref={host} className="rf-google-map" aria-label={mapLabel} />
    {status && <div className="rf-google-map-status" role="status">{status}</div>}
  </>;
}
