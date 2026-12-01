// USB barcode/RFID readers act as a keyboard: they "press" physical keys. The
// character a key produces depends on the active Windows layout, so with a Lao
// layout the key labelled "1" types "ຢ" and the card UID arrives as Lao letters.
// KeyboardEvent.code names the physical key whatever the layout, so mapping it
// back to the US character recovers exactly what the reader sent.

const SHIFTED_DIGITS = ')!@#$%^&*(';

const PUNCTUATION: Record<string, [string, string]> = {
  Minus: ['-', '_'],
  Equal: ['=', '+'],
  BracketLeft: ['[', '{'],
  BracketRight: [']', '}'],
  Backslash: ['\\', '|'],
  Semicolon: [';', ':'],
  Quote: ["'", '"'],
  Backquote: ['`', '~'],
  Comma: [',', '<'],
  Period: ['.', '>'],
  Slash: ['/', '?'],
  Space: [' ', ' '],
  NumpadDecimal: ['.', '.'],
  NumpadDivide: ['/', '/'],
  NumpadMultiply: ['*', '*'],
  NumpadSubtract: ['-', '-'],
  NumpadAdd: ['+', '+'],
};

/**
 * The US-layout character for a physical key, or null for keys that type nothing
 * (Enter, Backspace, Shift, arrows ...), which are left to the browser.
 */
export function usCharForKey(code: string, shift: boolean, capsLock = false): string | null {
  const letter = /^Key([A-Z])$/.exec(code);
  if (letter) return shift !== capsLock ? letter[1]! : letter[1]!.toLowerCase();

  const digit = /^Digit(\d)$/.exec(code);
  if (digit) return shift ? SHIFTED_DIGITS[Number(digit[1])]! : digit[1]!;

  const numpad = /^Numpad(\d)$/.exec(code);
  if (numpad) return numpad[1]!;

  const punct = PUNCTUATION[code];
  return punct ? punct[shift ? 1 : 0] : null;
}

/**
 * keydown handler for a scanner input: types the US character of each key
 * instead of the layout's, so scans work with any keyboard language.
 * Returns the new value, or null when the browser should handle the key itself.
 */
export function applyScannerKey(event: KeyboardEvent, value: string): string | null {
  if (event.ctrlKey || event.altKey || event.metaKey || event.isComposing) return null;
  const ch = usCharForKey(event.code, event.shiftKey, event.getModifierState?.('CapsLock') ?? false);
  if (ch === null) return null;
  event.preventDefault();
  return value + ch;
}
