import { EditorView } from '@codemirror/view';
import { insertBracket } from '@codemirror/autocomplete';

const SCRIPT_KEYS = ['{', '}', '(', ')', '=', ';', '"', "'", '`', '[', ']', '<', '>', '.', '/', '+', '-', '*', '!', '&', '|', '$', ':', ',', '_'];

/** Symbols for the current language, most used first, because the row scrolls. */
export function symbolsForPath(path: string): string[] {
  if (path.endsWith('.html')) return ['<', '>', '/', '=', '"', '-', '.', '#', ':', ';', '!', "'", '(', ')', '{', '}', '&', '_'];
  if (path.endsWith('.css')) return ['{', '}', ':', ';', '.', '#', '-', '(', ')', ',', '%', '"', "'", '>', '*', '/', '@', '!'];
  if (path.endsWith('.py')) return ['(', ')', ':', '=', '"', "'", '[', ']', '{', '}', '_', '.', ',', '+', '-', '*', '/', '%', '<', '>', '#', '!'];
  if (path.endsWith('x')) return ['<', '>', '/', '{', '}', '(', ')', '=', '"', "'", ';', '`', '[', ']', '.', ':', ',', '!', '&', '|', '?', '$', '+', '-'];
  return SCRIPT_KEYS;
}

/** Types a symbol the way a keyboard would: brackets pair up and suggestions open. */
export function typeSymbol(view: EditorView, symbol: string) {
  if (view.state.readOnly) return;
  const paired = insertBracket(view.state, symbol);
  view.dispatch(paired ?? view.state.update(view.state.replaceSelection(symbol), {
    scrollIntoView: true,
    userEvent: 'input.type',
  }));
}

const PLAIN: Record<string, string> = {
  '\u2018': "'", '\u2019': "'", '\u201c': '"', '\u201d': '"', '\u2014': '--', '\u2013': '-', '\u2026': '...',
};

/** The keyboard's "smart" punctuation is a syntax error in code. Pasted text is left alone. */
export const plainPunctuation = EditorView.inputHandler.of((view, from, to, text) => {
  const plain = PLAIN[text];
  if (!plain || view.state.readOnly) return false;
  if (from !== view.state.selection.main.from || to !== view.state.selection.main.to) {
    view.dispatch({ changes: { from, to, insert: plain }, selection: { anchor: from + plain.length }, userEvent: 'input.type' });
  } else typeSymbol(view, plain);
  return true;
});
