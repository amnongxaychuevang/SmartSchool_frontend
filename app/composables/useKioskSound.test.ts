import { describe, it, expect } from 'vitest';
import { KIOSK_CUES, kioskSoundUrl, kioskTones } from './useKioskSound';

describe('kiosk sound', () => {
  it('looks for one clip per cue in the language folder', () => {
    expect(kioskSoundUrl('lo', 'check_in')).toBe('/sounds/kiosk/lo/check_in.mp3');
    expect(KIOSK_CUES).toEqual(['check_in', 'check_out', 'duplicate', 'error']);
  });

  it('falls back to tones that tell arriving from leaving', () => {
    const up = kioskTones('check_in').map((t) => t.freq);
    const down = kioskTones('check_out').map((t) => t.freq);
    expect(up).toEqual([...up].sort((a, b) => a - b));
    expect(down).toEqual([...down].sort((a, b) => b - a));
    expect(up).not.toEqual(down);
  });
});
