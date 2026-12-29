import { useSyncExternalStore } from 'react';
import type { TouchUi } from '../types';

export type TouchChoice = 'touch' | 'desktop';

const STORAGE_KEY = 'cs_touch_layout';
const listeners = new Set<() => void>();
// Used when storage is blocked, so the switch still works for this visit.
let memoryChoice: TouchChoice | null = null;

const matches = (query: string) => typeof window.matchMedia === 'function' && window.matchMedia(query).matches;

/**
 * True when touch is the main input. This is about the input, not the screen:
 * a narrow window on a laptop is false, and an iPad stays true with a trackpad
 * attached (WebKit bug 209292). Never use the user agent, because iPads say
 * they are Macs.
 */
export const isTouchFirst = () => matches('(pointer: coarse)');

/** Any touch input at all, such as a laptop with a touchscreen. */
export const hasTouch = () => matches('(any-pointer: coarse)');

const readChoice = (): TouchChoice | null => {
  try {
    const saved = window.localStorage.getItem(STORAGE_KEY);
    if (saved === 'touch' || saved === 'desktop') return saved;
  } catch { /* storage blocked */ }
  return memoryChoice;
};

/** Remembers the learner's choice on this device, for every sandbox on the page. */
export function chooseTouchLayout(choice: TouchChoice) {
  memoryChoice = choice;
  try { window.localStorage.setItem(STORAGE_KEY, choice); } catch { /* storage blocked */ }
  listeners.forEach(listener => listener());
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  window.addEventListener('storage', listener);
  const query = typeof window.matchMedia === 'function' ? window.matchMedia('(pointer: coarse)') : null;
  query?.addEventListener?.('change', listener);
  return () => {
    listeners.delete(listener);
    window.removeEventListener('storage', listener);
    query?.removeEventListener?.('change', listener);
  };
}

export function resolveTouch(touchUi: TouchUi): boolean {
  if (touchUi !== 'auto') return touchUi === 'always';
  const choice = hasTouch() ? readChoice() : null;
  return choice ? choice === 'touch' : isTouchFirst();
}

export function useTouchPreference(touchUi: TouchUi) {
  const isTouch = useSyncExternalStore(subscribe, () => resolveTouch(touchUi), () => false);
  // Without a touchscreen there is no wrong guess to correct.
  const canSwitch = useSyncExternalStore(subscribe, () => touchUi === 'auto' && hasTouch(), () => false);
  return { isTouch, canSwitch };
}
