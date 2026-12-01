import { describe, it, expect } from 'vitest';
import { applyScannerKey, usCharForKey } from './scannerKeys';

// The physical keys a reader presses for a UID such as "3C:11:7F:AA".
const keysFor = (uid: string) =>
  [...uid].map((ch) => {
    if (/[A-Z]/.test(ch)) return { code: `Key${ch}`, shift: true };
    if (/[a-z]/.test(ch)) return { code: `Key${ch.toUpperCase()}`, shift: false };
    if (/\d/.test(ch)) return { code: `Digit${ch}`, shift: false };
    if (ch === ':') return { code: 'Semicolon', shift: true };
    if (ch === '-') return { code: 'Minus', shift: false };
    throw new Error(`no key for ${ch}`);
  });

describe('usCharForKey', () => {
  it('rebuilds a card UID from physical keys, whatever the layout typed', () => {
    const typed = keysFor('3C:11:7F:AA').map((k) => usCharForKey(k.code, k.shift)).join('');
    expect(typed).toBe('3C:11:7F:AA');
  });

  it('handles lower case, digits, numpad and shifted symbols', () => {
    expect(usCharForKey('KeyB', false)).toBe('b');
    expect(usCharForKey('KeyB', false, true)).toBe('B'); // Caps Lock
    expect(usCharForKey('KeyB', true, true)).toBe('b');
    expect(usCharForKey('Digit0', false)).toBe('0');
    expect(usCharForKey('Digit8', true)).toBe('*');
    expect(usCharForKey('Numpad7', false)).toBe('7');
    expect(usCharForKey('Minus', false)).toBe('-');
  });

  it('leaves non-typing keys to the browser', () => {
    expect(usCharForKey('Enter', false)).toBeNull();
    expect(usCharForKey('Backspace', false)).toBeNull();
    expect(usCharForKey('ShiftLeft', true)).toBeNull();
  });
});

describe('applyScannerKey', () => {
  const ev = (code: string, extra: Partial<KeyboardEvent> = {}) => {
    let prevented = false;
    const e = {
      code, shiftKey: false, ctrlKey: false, altKey: false, metaKey: false, isComposing: false,
      getModifierState: () => false,
      preventDefault: () => { prevented = true; },
      ...extra,
    } as unknown as KeyboardEvent;
    return { e, prevented: () => prevented };
  };

  it('appends the US character and stops the Lao one from being typed', () => {
    const { e, prevented } = ev('Digit1'); // a Lao layout would type "ຢ"
    expect(applyScannerKey(e, '3C:')).toBe('3C:1');
    expect(prevented()).toBe(true);
  });

  it('does not intercept Enter or shortcuts', () => {
    expect(applyScannerKey(ev('Enter').e, 'x')).toBeNull();
    expect(applyScannerKey(ev('KeyV', { ctrlKey: true }).e, 'x')).toBeNull();
  });
});
