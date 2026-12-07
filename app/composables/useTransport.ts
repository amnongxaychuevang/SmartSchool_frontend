import { useApiClient } from '../infrastructure/api/apiClient';
import { API_ENDPOINTS } from '../infrastructure/api/endpoints';

/**
 * Helpers shared by the transport pages (live manifest, map, vehicles & routes,
 * bus students, scan logs): names in the reader's language and the API lists.
 */
export function useTransport() {
  const { locale } = useI18n();
  const f = useFormat();
  const apiClient = useApiClient();

  const pick = (lo?: string | null, en?: string | null) => (locale.value === 'lo' ? lo || en : en || lo) || '';
  const studentName = (s: { fullNameLo?: string | null; fullNameEn?: string | null } | null | undefined) => pick(s?.fullNameLo, s?.fullNameEn);
  const routeName = (r: { routeNameLo?: string | null; routeNameEn?: string | null } | null | undefined) => pick(r?.routeNameLo, r?.routeNameEn);
  const className = (c: { classNameLo?: string | null; classNameEn?: string | null } | null | undefined) => pick(c?.classNameLo, c?.classNameEn);
  /** A stop saved on a rider or a scan (its Lao name, or older English text), in the reader's language. */
  const stopName = (route: { stops?: unknown } | null | undefined, value?: string | null) => {
    if (!value) return '';
    const stops = Array.isArray(route?.stops) ? (route.stops as { nameLo?: string; nameEn?: string }[]) : [];
    const stop = stops.find((s) => s.nameLo === value || s.nameEn === value);
    return stop ? pick(stop.nameLo, stop.nameEn) : value;
  };
  const formatTime = (value: string | null | undefined) => (value ? f.time(value) : '—');
  const formatDateTime = (value: string | null | undefined) => (value ? `${f.date(value)} ${f.time(value)}` : '—');

  /** GET one of the bus lists; the API answers { data: { [key]: [...] } }. */
  async function fetchList<T = any>(endpoint: string, key: string): Promise<T[]> {
    const res = await apiClient<any>(endpoint);
    return res?.data?.[key] ?? res?.[key] ?? [];
  }
  const fetchVehicles = () => fetchList(API_ENDPOINTS.bus.vehicles, 'vehicles');
  const fetchRoutes = () => fetchList(API_ENDPOINTS.bus.routes, 'routes');
  const fetchBusStudents = () => fetchList(API_ENDPOINTS.bus.students, 'students');
  const fetchLogs = () => fetchList(API_ENDPOINTS.bus.logs, 'logs');
  async function fetchManifest(): Promise<{ currentlyOnboard: number; manifest: any[] }> {
    const res = await apiClient<any>(API_ENDPOINTS.bus.manifest);
    return res?.data ?? res ?? { currentlyOnboard: 0, manifest: [] };
  }

  return { pick, studentName, routeName, className, stopName, formatTime, formatDateTime, fetchVehicles, fetchRoutes, fetchBusStudents, fetchLogs, fetchManifest };
}

/** How often the live pages (manifest, scan logs) refresh, in ms. */
export const TRANSPORT_POLL_MS = 10_000;
