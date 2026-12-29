import { useEffect, useState, type RefObject } from 'react';
import type { TouchUi } from '../types';
import { useTouchPreference } from './touchPreference';

/** Below this width the editor and output take turns instead of sharing the space. */
export const PHONE_WIDTH = 640;
/** A smaller gap than this is browser chrome or a hardware-keyboard bar, not a keyboard. */
const MIN_KEYBOARD_HEIGHT = 150;

export interface TouchWorkspace {
  /** Touch sizes, key row and no automatic focus. */
  isTouch: boolean;
  /** Whether to offer the switch between the touch and desktop layouts. */
  canSwitch: boolean;
  /** One pane at a time. */
  isPhone: boolean;
  /** Visible area left above the on-screen keyboard, or null while it is closed. */
  aboveKeyboard: { top: number; height: number } | null;
}

export function useTouchWorkspace(ref: RefObject<HTMLElement | null>, touchUi: TouchUi): TouchWorkspace {
  const { isTouch, canSwitch } = useTouchPreference(touchUi);
  const [isPhone, setIsPhone] = useState(() => isTouch && window.innerWidth < PHONE_WIDTH);
  const [aboveKeyboard, setAboveKeyboard] = useState<TouchWorkspace['aboveKeyboard']>(null);

  useEffect(() => {
    const element = ref.current;
    if (!isTouch || !element || typeof ResizeObserver !== 'function') return;
    // Measure the container, not the screen: a lesson page has its own sidebar.
    const observer = new ResizeObserver(([entry]) => {
      if (entry.contentRect.width > 0) setIsPhone(entry.contentRect.width < PHONE_WIDTH);
    });
    observer.observe(element);
    return () => observer.disconnect();
  }, [ref, isTouch]);

  useEffect(() => {
    const viewport = window.visualViewport;
    if (!isTouch || !viewport) return;
    // iOS lays the keyboard over the page and only shrinks the visual viewport.
    const update = () => {
      // Pinch zoom also shrinks the visual viewport.
      const open = viewport.scale < 1.05
        && window.innerHeight - viewport.height > MIN_KEYBOARD_HEIGHT;
      setAboveKeyboard(previous => {
        if (!open) return null;
        return previous?.top === viewport.offsetTop && previous.height === viewport.height
          ? previous
          : { top: viewport.offsetTop, height: viewport.height };
      });
    };
    update();
    viewport.addEventListener('resize', update);
    viewport.addEventListener('scroll', update);
    return () => {
      viewport.removeEventListener('resize', update);
      viewport.removeEventListener('scroll', update);
    };
  }, [isTouch]);

  return { isTouch, canSwitch, isPhone: isTouch && isPhone, aboveKeyboard: isTouch ? aboveKeyboard : null };
}
