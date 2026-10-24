/// <reference types="google.maps" />
import { useEffect, useRef, useState } from 'react';
import { importLibrary, setOptions } from '@googlemaps/js-api-loader';
import type { MapItem } from '../../../../dev-mocks/awareness';

let configured = false;
export function GoogleBasemap({ items, onSelect, zoom, center }: {
  items: MapItem[];
  onSelect: (id: string) => void;
  zoom: number;
  center?: google.maps.LatLngLiteral;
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
        if (!configured) {
          setOptions({ key, v: 'weekly' });
          configured = true;
        }
        const { Map } = await importLibrary('maps');
        await importLibrary('marker');
        if (disposed || !host.current) return;
        map.current = new Map(host.current, {
          center: { lat: 3.05, lng: 101.59 }, zoom: 12,
          mapId: import.meta.env.VITE_GOOGLE_MAPS_MAP_ID || 'DEMO_MAP_ID',
          disableDefaultUI: true, clickableIcons: false,
          gestureHandling: 'cooperative', keyboardShortcuts: true,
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
  }, [key]);
  useEffect(() => { if (ready) map.current?.setZoom(zoom); }, [zoom, ready]);
  useEffect(() => { if (ready && center) map.current?.panTo(center); }, [center, ready]);
  useEffect(() => {
    if (!ready || !map.current) return;
    const markers = items.map(item => {
      const marker = new google.maps.marker.AdvancedMarkerElement({
        map: map.current, position: item.position,
        title: `Sample: ${item.title}`,
      });
      const listener = marker.addListener('click', () => select.current(item.id));
      return { marker, listener };
    });
    return () => markers.forEach(({ marker, listener }) => {
      listener.remove();
      marker.map = null;
    });
  }, [items, ready]);
  return <>
    <div ref={host} className="rf-google-map" aria-label="Google map of Selangor" />
    {status && <div className="rf-google-map-status" role="status">{status}</div>}
  </>;
}
