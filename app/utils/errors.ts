// True when the request never got an HTTP response: server down, CORS blocked,
// offline. $fetch reports these as a FetchError with no `response`/`status`.
// Wrapped errors (new Error(msg, { cause })) are unwrapped first.
export function isNetworkError(err: unknown): boolean {
  let e = err as { cause?: unknown; response?: unknown; statusCode?: unknown; name?: unknown; message?: unknown } | null;
  for (let i = 0; e && typeof e === 'object' && i < 5; i++) {
    if (e.name === 'FetchError' && !e.response && !e.statusCode) return true;
    if (typeof e.message === 'string' && /failed to fetch|networkerror|load failed|<no response>/i.test(e.message) && !e.response) return true;
    e = e.cause as typeof e;
  }
  return false;
}

// Turns anything thrown (a $fetch FetchError, an Error, a string, ...) into a
// user-facing message. $fetch errors carry the API's `{ message }` body in `data`.
export function getErrorMessage(err: unknown, fallback = 'An error occurred'): string {
  if (err && typeof err === 'object') {
    const e = err as { data?: { message?: unknown }; response?: { _data?: { message?: unknown } }; message?: unknown };
    const apiMessage = e.data?.message ?? e.response?._data?.message;
    if (typeof apiMessage === 'string' && apiMessage) return apiMessage;
    if (typeof e.message === 'string' && e.message) return e.message;
  }
  if (typeof err === 'string' && err) return err;
  return fallback;
}

// The API's JSON error body ({ message, code, ... }) from a $fetch error, if any.
export function getErrorData(err: unknown): Record<string, unknown> | null {
  if (!err || typeof err !== 'object') return null;
  const e = err as { data?: unknown; response?: { _data?: unknown } };
  const data = e.data ?? e.response?._data;
  return data && typeof data === 'object' ? (data as Record<string, unknown>) : null;
}

// Gate scan errors: the per-gate rate limit becomes a translated "wait N seconds".
export function getScanErrorMessage(err: unknown, t: (key: string, params?: Record<string, unknown>) => string, fallback?: string): string {
  const data = getErrorData(err);
  if (data?.code === 'SCAN_RATE_LIMIT') {
    return t('attendance_simulator.rate_limited', { seconds: Number(data.retryAfter) || 60 });
  }
  const e = err as { status?: unknown; statusCode?: unknown; response?: { status?: unknown } } | null;
  const status = Number(e?.status ?? e?.statusCode ?? e?.response?.status);
  // Bus scans: the card belongs to a student the school has not put on any route.
  if (status === 422 && getErrorMessage(err) === 'Student is not registered for the school bus') return t('driver_console.not_bus_student');
  if (status === 404) return t('attendance_simulator.card_not_found');
  if (status === 409) return t('attendance_simulator.card_inactive');
  return getErrorMessage(err, fallback);
}

// Card UIDs are plain ASCII. Anything else means a USB scanner typed through a
// non-English keyboard layout (e.g. Lao), which turns the code into other letters.
export function isWrongKeyboardInput(text: string): boolean {
  return /[^ -~]/.test(text);
}
