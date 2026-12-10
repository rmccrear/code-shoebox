export interface RunHotkeyEvent {
  key: string;
  metaKey: boolean;
  ctrlKey: boolean;
  altKey: boolean;
  shiftKey: boolean;
}

/** True for Cmd/Ctrl+S and Cmd/Ctrl+R with no Alt or Shift. */
export const isRunHotkey = (event: RunHotkeyEvent): boolean => {
  if (!(event.metaKey || event.ctrlKey) || event.altKey || event.shiftKey) return false;
  const key = event.key.toLowerCase();
  return key === 's' || key === 'r';
};

export const isApplePlatform = (): boolean =>
  typeof navigator !== 'undefined' && /Mac|iPhone|iPad/.test(navigator.platform);

export const getRunHotkeyHint = (): string =>
  isApplePlatform() ? '⌘S or ⌘R' : 'Ctrl+S or Ctrl+R';
