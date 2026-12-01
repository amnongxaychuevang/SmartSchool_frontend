import { describe, it, expect } from 'vitest';
import { getErrorMessage, getScanErrorMessage, isWrongKeyboardInput } from './errors';

describe('getErrorMessage', () => {
  it('prefers the API message carried by a $fetch error', () => {
    const fetchError = Object.assign(new Error('[PUT] "/api/x": 409 Conflict'), { data: { message: 'Request is not pending' } });
    expect(getErrorMessage(fetchError)).toBe('Request is not pending');
  });

  it('reads response._data.message too', () => {
    expect(getErrorMessage({ response: { _data: { message: 'Invalid credentials' } } })).toBe('Invalid credentials');
  });

  it('falls back to Error.message, then a string, then the fallback', () => {
    expect(getErrorMessage(new Error('boom'))).toBe('boom');
    expect(getErrorMessage('plain')).toBe('plain');
    expect(getErrorMessage(null, 'Failed to save')).toBe('Failed to save');
    expect(getErrorMessage({}, 'Failed to save')).toBe('Failed to save');
  });
});

describe('getScanErrorMessage', () => {
  const t = (key: string, params?: Record<string, unknown>) => `${key}:${params?.seconds}`;

  it('turns the gate rate limit into a translated wait message', () => {
    const err = { data: { success: false, code: 'SCAN_RATE_LIMIT', message: 'Too many scans', retryAfter: 12 } };
    expect(getScanErrorMessage(err, t)).toBe('attendance_simulator.rate_limited:12');
  });

  it('keeps the API message for any other error', () => {
    expect(getScanErrorMessage({ data: { message: 'Card not found' } }, t)).toBe('Card not found');
  });
});

describe('scan input checks', () => {
  const t = (key: string) => key;

  it('flags codes typed through a Lao keyboard layout', () => {
    expect(isWrongKeyboardInput('ຂຶ້%ຟ*%ຈຸ%ໂຕ')).toBe(true);
    expect(isWrongKeyboardInput('3C:11:7F:AA')).toBe(false);
  });

  it('translates unknown and inactive cards', () => {
    expect(getScanErrorMessage({ status: 404, data: { message: 'Card not found' } }, t)).toBe('attendance_simulator.card_not_found');
    expect(getScanErrorMessage({ statusCode: 409, data: { message: 'Card is lost' } }, t)).toBe('attendance_simulator.card_inactive');
  });
});
