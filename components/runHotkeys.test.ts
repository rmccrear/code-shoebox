import { describe, expect, it } from 'vitest';
import { isRunHotkey } from './runHotkeys';

const ev = (key: string, mods: Partial<Record<'metaKey' | 'ctrlKey' | 'altKey' | 'shiftKey', boolean>> = {}) => ({
  key, metaKey: false, ctrlKey: false, altKey: false, shiftKey: false, ...mods,
});

describe('isRunHotkey', () => {
  it('accepts Cmd/Ctrl+S and Cmd/Ctrl+R in either case', () => {
    expect(isRunHotkey(ev('s', { metaKey: true }))).toBe(true);
    expect(isRunHotkey(ev('s', { ctrlKey: true }))).toBe(true);
    expect(isRunHotkey(ev('r', { metaKey: true }))).toBe(true);
    expect(isRunHotkey(ev('r', { ctrlKey: true }))).toBe(true);
    expect(isRunHotkey(ev('S', { metaKey: true }))).toBe(true);
  });

  it('rejects other combinations', () => {
    expect(isRunHotkey(ev('s'))).toBe(false);
    expect(isRunHotkey(ev('r', { metaKey: true, shiftKey: true }))).toBe(false);
    expect(isRunHotkey(ev('s', { metaKey: true, altKey: true }))).toBe(false);
    expect(isRunHotkey(ev('a', { metaKey: true }))).toBe(false);
  });
});
