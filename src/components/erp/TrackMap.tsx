import React, { useEffect, useRef, useState } from 'react';

// Reusable Leaflet map (loaded from CDN — no npm dependency, no API key).
// Plots coloured markers and an optional route polyline over OpenStreetMap tiles.

export interface MapPoint { lat: number; lon: number; label?: string; color?: string }

let leafletPromise: Promise<void> | null = null;
function loadLeaflet(): Promise<void> {
  if (typeof window !== 'undefined' && (window as unknown as { L?: unknown }).L) return Promise.resolve();
  if (leafletPromise) return leafletPromise;
  leafletPromise = new Promise<void>((resolve, reject) => {
    const css = document.createElement('link');
    css.rel = 'stylesheet';
    css.href = 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/leaflet.min.css';
    document.head.appendChild(css);
    const s = document.createElement('script');
    s.src = 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/leaflet.min.js';
    s.async = true;
    s.onload = () => resolve();
    s.onerror = () => reject(new Error('Failed to load map library'));
    document.body.appendChild(s);
  });
  return leafletPromise;
}

/* eslint-disable @typescript-eslint/no-explicit-any */
export const TrackMap: React.FC<{ markers: MapPoint[]; path?: MapPoint[]; paths?: MapPoint[][]; height?: number }> = ({ markers, path, paths, height = 360 }) => {
  const ref = useRef<HTMLDivElement>(null);
  const mapRef = useRef<any>(null);
  const layerRef = useRef<any>(null);
  const [err, setErr] = useState('');

  useEffect(() => {
    let cancelled = false;
    loadLeaflet()
      .then(() => {
        if (cancelled || !ref.current) return;
        const L = (window as any).L;
        if (!mapRef.current) {
          mapRef.current = L.map(ref.current, { zoomControl: true, attributionControl: false, scrollWheelZoom: true });
          L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', { maxZoom: 19 }).addTo(mapRef.current);
        }
        if (layerRef.current) mapRef.current.removeLayer(layerRef.current);
        const group = L.layerGroup().addTo(mapRef.current);
        layerRef.current = group;

        const valid = (p: MapPoint) => isFinite(p.lat) && isFinite(p.lon);
        const lines = (paths ?? [path && path.length ? path : markers]).map(line => line.filter(valid).map(p => [p.lat, p.lon] as [number, number]));
        const latlngs = lines.flat();
        lines.forEach(line => { if (line.length > 1) L.polyline(line, { color: '#0ea5e9', weight: 3, opacity: 0.75 }).addTo(group); });

        markers.filter(valid).forEach((p) => {
          const tooltip = document.createElement('span');
          tooltip.textContent = p.label || p.lat.toFixed(5) + ', ' + p.lon.toFixed(5);
          L.circleMarker([p.lat, p.lon], { radius: 7, color: '#fff', weight: 2, fillColor: p.color || '#0ea5e9', fillOpacity: 1 })
            .addTo(group)
            .bindTooltip(tooltip, { direction: 'top' });
        });

        const bounds = (!paths && latlngs.length ? latlngs : markers.filter(valid).map((m) => [m.lat, m.lon] as [number, number]));
        if (bounds.length === 1) mapRef.current.setView(bounds[0], 15);
        else if (bounds.length > 1) mapRef.current.fitBounds(bounds, { padding: [28, 28] });
        else mapRef.current.setView([21.2514, 81.6296], 10); // Raipur fallback
        setTimeout(() => mapRef.current && mapRef.current.invalidateSize(), 60);
      })
      .catch(() => { if (!cancelled) setErr('Map could not load — check the internet connection.'); });
    return () => { cancelled = true; };
  }, [markers, path, paths]);

  // Tear down the map on unmount.
  useEffect(() => () => { if (mapRef.current) { mapRef.current.remove(); mapRef.current = null; } }, []);

  if (err) return <div className="rounded-xl border border-amber-200 bg-amber-50 px-4 py-6 text-center text-sm text-amber-700">{err}</div>;
  return <div ref={ref} style={{ height }} className="w-full overflow-hidden rounded-2xl border border-slate-200 bg-slate-100" />;
};
