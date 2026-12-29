import React from 'react';
import type { EditorView } from '@codemirror/view';
import { cursorCharLeft, cursorCharRight, indentMore, undo } from '@codemirror/commands';
import { acceptCompletion } from '@codemirror/autocomplete';
import { ArrowLeft, ArrowRight, IndentIncrease, KeyboardOff, Undo2 } from 'lucide-react';
import type { ThemeMode } from '../types';
import { symbolsForPath, typeSymbol } from './touchKeys';

interface TouchKeyRowProps {
  getView: () => EditorView | undefined;
  path: string;
  themeMode: ThemeMode;
}

export const TouchKeyRow: React.FC<TouchKeyRowProps> = ({ getView, path, themeMode }) => {
  const dark = themeMode === 'dark';
  const key = `h-9 min-w-[36px] px-2 shrink-0 flex items-center justify-center rounded-md font-mono text-base ${
    dark ? 'bg-white/10 text-gray-100 active:bg-white/30' : 'bg-white text-gray-800 shadow-sm active:bg-blue-100'}`;
  // Keep focus in the editor, or iOS closes the keyboard on every tap.
  const keepFocus = (event: React.SyntheticEvent) => event.preventDefault();
  const run = (action: (view: EditorView) => unknown) => () => {
    const view = getView();
    if (view) action(view);
  };
  const button = (label: string, content: React.ReactNode, action: (view: EditorView) => unknown) => (
    <button key={label} type="button" aria-label={label} className={key}
      onPointerDown={keepFocus} onMouseDown={keepFocus} onClick={run(action)}>
      {content}
    </button>
  );

  return (
    <div role="toolbar" aria-label="Coding keys"
      className={`shrink-0 flex items-center border-t ${dark ? 'bg-[#2b2b2d] border-white/10' : 'bg-gray-200 border-gray-300'}`}>
      <div className="flex flex-1 min-w-0 gap-1.5 overflow-x-auto px-1.5 py-1.5">
        {button('Tab', <IndentIncrease size={18} />, view => acceptCompletion(view) || indentMore(view))}
        {symbolsForPath(path).map(symbol => button(symbol, symbol, view => typeSymbol(view, symbol)))}
      </div>
      <div className={`flex shrink-0 gap-1.5 px-1.5 py-1.5 border-l ${dark ? 'border-white/10' : 'border-gray-300'}`}>
        {button('Move left', <ArrowLeft size={18} />, cursorCharLeft)}
        {button('Move right', <ArrowRight size={18} />, cursorCharRight)}
        {button('Undo', <Undo2 size={18} />, undo)}
        {button('Hide keyboard', <KeyboardOff size={18} />, view => view.contentDOM.blur())}
      </div>
    </div>
  );
};
