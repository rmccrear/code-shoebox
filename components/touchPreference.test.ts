import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { act, renderHook } from '@testing-library/react';
import { chooseTouchLayout, useTouchPreference } from './touchPreference';
import type { TouchUi } from '../types';

const device = (primary: 'coarse' | 'fine', anyCoarse: boolean) =>
  vi.stubGlobal('matchMedia', (query: string) => ({
    matches: query === '(pointer: coarse)' ? primary === 'coarse' : query === '(any-pointer: coarse)' && anyCoarse,
    addEventListener: () => {}, removeEventListener: () => {},
  }));
const read = (touchUi: TouchUi = 'auto') => renderHook(() => useTouchPreference(touchUi)).result;

beforeEach(() => localStorage.clear());
afterEach(() => vi.unstubAllGlobals());

describe('useTouchPreference', () => {
  it('follows the main input, not the window size', () => {
    vi.stubGlobal('innerWidth', 375);
    device('fine', false);
    expect(read().current).toEqual({ isTouch: false, canSwitch: false });
    vi.stubGlobal('innerWidth', 1366);
    device('coarse', true);
    expect(read().current).toEqual({ isTouch: true, canSwitch: true });
  });

  it('keeps the desktop layout on a touchscreen laptop, but offers the switch', () => {
    device('fine', true);
    expect(read().current).toEqual({ isTouch: false, canSwitch: true });
  });

  it('switches every sandbox and remembers the choice', () => {
    device('coarse', true);
    const first = read();
    const second = read();
    act(() => chooseTouchLayout('desktop'));
    expect(first.current.isTouch).toBe(false);
    expect(second.current.isTouch).toBe(false);
    expect(read().current.isTouch).toBe(false);
  });

  it('ignores a saved choice when the host forces a layout', () => {
    device('coarse', true);
    act(() => chooseTouchLayout('desktop'));
    expect(read('always').current).toEqual({ isTouch: true, canSwitch: false });
    act(() => chooseTouchLayout('touch'));
    expect(read('off').current).toEqual({ isTouch: false, canSwitch: false });
  });
});
