import { reactive } from 'vue';

export type ToastType = 'success' | 'error' | 'info';

export interface Toast {
  id: number;
  type: ToastType;
  message: string;
  title?: string;
  /** How long it stays open, for the countdown bar. */
  ms: number;
}

// One notice at a time for the whole app, rendered by <AppToast> in app.vue as a centred card.
// It closes by itself: 2.5 s, longer for a long message so it can still be read; OK closes it at once.
const toasts = reactive<Toast[]>([]);
const timers = new Map<number, ReturnType<typeof setTimeout>>();
let nextId = 1;
const MAX_VISIBLE = 1;

function dismiss(id: number) {
  const i = toasts.findIndex((t) => t.id === id);
  if (i !== -1) toasts.splice(i, 1);
  clearTimeout(timers.get(id));
  timers.delete(id);
}

function show(type: ToastType, message: string, title?: string) {
  if (!import.meta.client) return;
  const id = nextId++;
  const ms = Math.min(6000, 2500 + Math.max(0, message.length - 60) * 40);
  toasts.push({ id, type, message, title, ms });
  while (toasts.length > MAX_VISIBLE) dismiss(toasts[0]!.id);
  timers.set(id, setTimeout(() => dismiss(id), ms));
}

/** Short, self-closing notices ("Saved"). Questions and errors that need an answer stay in useDialog. */
export function useToast() {
  return {
    success: (message: string, title?: string) => show('success', message, title),
    error: (message: string, title?: string) => show('error', message, title),
    info: (message: string, title?: string) => show('info', message, title),
    dismiss,
  };
}

/** For <AppToast> only. */
export const toastState = toasts;
