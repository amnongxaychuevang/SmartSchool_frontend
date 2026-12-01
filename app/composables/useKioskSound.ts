import type { Ref } from 'vue';

/**
 * Audio feedback for gate scans, so staff at the gate can tell the outcome without
 * looking at the screen.
 *
 * Plays a recorded voice clip from public/sounds/kiosk/<locale>/<cue>.mp3 (e.g. Lao
 * "ເຂົ້າໂຮງຮຽນສຳເລັດ"). Browsers have no Lao text-to-speech voice, so clips are
 * recorded files bundled with the app (works offline). When a clip is missing or
 * cannot play, a tone pattern is used instead: arriving rises, leaving falls.
 */
export type KioskCue = 'check_in' | 'check_out' | 'duplicate' | 'error';

export const KIOSK_CUES: KioskCue[] = ['check_in', 'check_out', 'duplicate', 'error'];

export const kioskSoundUrl = (locale: string, cue: KioskCue) => `/sounds/kiosk/${locale}/${cue}.mp3`;

interface Tone { freq: number; type: OscillatorType; duration: number; delayMs: number }

/** Fallback tones: check-in C-E-G rising, check-out G-E-C falling, repeat one soft A, error low buzz. */
export function kioskTones(cue: KioskCue): Tone[] {
  switch (cue) {
    case 'check_in':
      return [
        { freq: 523.25, type: 'sine', duration: 0.12, delayMs: 0 },
        { freq: 659.25, type: 'sine', duration: 0.12, delayMs: 100 },
        { freq: 783.99, type: 'sine', duration: 0.25, delayMs: 200 },
      ];
    case 'check_out':
      return [
        { freq: 783.99, type: 'sine', duration: 0.12, delayMs: 0 },
        { freq: 659.25, type: 'sine', duration: 0.12, delayMs: 100 },
        { freq: 523.25, type: 'sine', duration: 0.25, delayMs: 200 },
      ];
    case 'duplicate':
      return [{ freq: 440, type: 'sine', duration: 0.18, delayMs: 0 }];
    case 'error':
      return [
        { freq: 180, type: 'sawtooth', duration: 0.2, delayMs: 0 },
        { freq: 140, type: 'sawtooth', duration: 0.3, delayMs: 120 },
      ];
  }
}

function playTones(cue: KioskCue) {
  if (typeof window === 'undefined') return;
  const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
  if (!AudioCtx) return;
  for (const tone of kioskTones(cue)) {
    setTimeout(() => {
      try {
        const ctx = new AudioCtx();
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = tone.type;
        osc.frequency.setValueAtTime(tone.freq, ctx.currentTime);
        gain.gain.setValueAtTime(0.2, ctx.currentTime);
        gain.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + tone.duration);
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start();
        osc.stop(ctx.currentTime + tone.duration);
        setTimeout(() => ctx.close().catch(() => {}), tone.duration * 1000 + 100);
      } catch {
        // No audio (autoplay blocked or no AudioContext): the scan still counts.
      }
    }, tone.delayMs);
  }
}

export function useKioskSound(enabled: Ref<boolean>, locale: Ref<string>) {
  // Clips that failed to load are remembered, so a missing file is requested once.
  const missing = new Set<string>();
  let current: HTMLAudioElement | null = null;

  function play(cue: KioskCue) {
    if (!enabled.value || typeof window === 'undefined') return;
    const url = kioskSoundUrl(locale.value, cue);
    if (missing.has(url) || typeof Audio === 'undefined') {
      playTones(cue);
      return;
    }
    // A new scan cuts off the previous clip instead of talking over it.
    current?.pause();
    const audio = new Audio(url);
    current = audio;
    audio.play().catch(() => {
      missing.add(url);
      playTones(cue);
    });
  }

  /** Loads the current language's clips ahead of the first scan, and notes any that are missing. */
  function preload() {
    if (typeof window === 'undefined' || typeof Audio === 'undefined') return;
    for (const cue of KIOSK_CUES) {
      const url = kioskSoundUrl(locale.value, cue);
      if (missing.has(url)) continue;
      const audio = new Audio();
      audio.preload = 'auto';
      audio.addEventListener('error', () => missing.add(url), { once: true });
      audio.src = url;
    }
  }

  return { play, preload };
}
