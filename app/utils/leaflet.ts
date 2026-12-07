// Leaflet is loaded once from its CDN on the first map that needs it, and shared.

let pending: Promise<any> | null = null;

export function loadLeaflet(): Promise<any> {
  const w = window as any;
  if (w.L) return Promise.resolve(w.L);
  if (pending) return pending;
  pending = new Promise((resolve, reject) => {
    const link = document.createElement('link');
    link.rel = 'stylesheet';
    link.href = 'https://unpkg.com/leaflet@1.9.4/dist/leaflet.css';
    document.head.appendChild(link);

    const script = document.createElement('script');
    script.src = 'https://unpkg.com/leaflet@1.9.4/dist/leaflet.js';
    script.onload = () => resolve(w.L);
    script.onerror = () => { pending = null; reject(new Error('Leaflet failed to load')); };
    document.head.appendChild(script);
  });
  return pending;
}

/** Where a map opens when it has nothing of its own to show yet (Vientiane). Only a view, not data. */
export const MAP_FALLBACK_CENTER: [number, number] = [17.9757, 102.6331];

export interface MapStop {
  nameLo?: string;
  nameEn?: string;
  time?: string;
  lat?: number | null;
  lng?: number | null;
}

/** The stops that have been pinned, with their place in the route order. */
export function pinnedStops(stops: unknown): { stop: MapStop; order: number }[] {
  if (!Array.isArray(stops)) return [];
  return (stops as MapStop[])
    .map((stop, i) => ({ stop, order: i + 1 }))
    .filter(({ stop }) => typeof stop.lat === 'number' && typeof stop.lng === 'number');
}

/** A numbered round marker for a route stop. */
export function stopIcon(L: any, order: number, active = false) {
  const bg = active ? '#d97706' : '#0f766e';
  return L.divIcon({
    className: 'route-stop-marker',
    html: `<div style="width:24px;height:24px;border-radius:50%;background:${bg};border:2px solid #fff;box-shadow:0 2px 6px rgba(0,0,0,.35);color:#fff;font:700 11px/20px system-ui,sans-serif;text-align:center">${order}</div>`,
    iconSize: [24, 24],
    iconAnchor: [12, 12],
  });
}
