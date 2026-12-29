import { afterEach, describe, expect, it } from 'vitest';
import { EditorState } from '@codemirror/state';
import { EditorView } from '@codemirror/view';
import { closeBrackets } from '@codemirror/autocomplete';
import { javascript } from '@codemirror/lang-javascript';
import { plainPunctuation, symbolsForPath, typeSymbol } from './touchKeys';

// jsdom has no text layout, and CodeMirror measures on the next animation frame.
Range.prototype.getClientRects ??= () => [] as unknown as DOMRectList;

let view: EditorView;
const open = (doc: string, readOnly = false) => {
  view?.destroy();
  view = new EditorView({
    doc,
    selection: { anchor: doc.length },
    extensions: [javascript(), closeBrackets(), plainPunctuation, EditorState.readOnly.of(readOnly)],
  });
  return view;
};
// What CodeMirror does with text from an on-screen keyboard.
const typed = (text: string) => {
  const { from, to } = view.state.selection.main;
  return view.state.facet(EditorView.inputHandler).some(handler =>
    handler(view, from, to, text, () => view.state.update({ changes: { from, to, insert: text } })));
};

afterEach(() => view?.destroy());

describe('touch keys', () => {
  it('pairs brackets and steps over the closing one', () => {
    open('call');
    typeSymbol(view, '(');
    expect(view.state.doc.toString()).toBe('call()');
    typeSymbol(view, ')');
    expect(view.state.doc.toString()).toBe('call()');
    expect(view.state.selection.main.head).toBe(6);
  });

  it('inserts symbols that have no pair', () => {
    open('a ');
    typeSymbol(view, '=');
    expect(view.state.doc.toString()).toBe('a =');
  });

  it('leaves read-only source alone', () => {
    open('a', true);
    typeSymbol(view, '=');
    typed('\u201c');
    expect(view.state.doc.toString()).toBe('a');
  });

  it('makes smart quotes and dashes plain, and passes other text on', () => {
    open('let a = ');
    expect(typed('\u201c')).toBe(true);
    expect(view.state.doc.toString()).toBe('let a = ""');
    open('i');
    typed('\u2014');
    expect(view.state.doc.toString()).toBe('i--');
    open('x');
    expect(typed('\u201cquoted\u201d')).toBe(false);
  });

  it('puts the common symbols of each language first', () => {
    expect(symbolsForPath('/index.html')[0]).toBe('<');
    expect(symbolsForPath('/style.css')[0]).toBe('{');
    expect(symbolsForPath('/main.py').slice(0, 3)).toEqual(['(', ')', ':']);
    expect(symbolsForPath('/App.jsx')[0]).toBe('<');
  });
});
