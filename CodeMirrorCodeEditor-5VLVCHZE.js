// components/CodeMirrorCodeEditor.tsx
import { useEffect, useMemo, useRef } from "react";
import { basicSetup } from "codemirror";
import { Annotation, Compartment, EditorState, StateEffect, Transaction } from "@codemirror/state";
import { EditorView as EditorView2, keymap as keymap2 } from "@codemirror/view";
import { indentWithTab } from "@codemirror/commands";
import { html } from "@codemirror/lang-html";
import { css } from "@codemirror/lang-css";
import { javascript } from "@codemirror/lang-javascript";
import { python } from "@codemirror/lang-python";
import { oneDark } from "@codemirror/theme-one-dark";

// components/codeMirrorKeys.ts
import { Prec } from "@codemirror/state";
import { keymap } from "@codemirror/view";
import { acceptCompletion, autocompletion, closeCompletion, completionKeymap } from "@codemirror/autocomplete";
var codeMirrorKeys = [
  autocompletion({ defaultKeymap: false }),
  Prec.highest(keymap.of([
    ...completionKeymap.filter((binding) => binding.key !== "Enter"),
    { key: "Tab", run: acceptCompletion },
    { key: "Enter", run: (view) => {
      closeCompletion(view);
      return false;
    } }
  ]))
];

// components/touchKeys.ts
import { EditorView } from "@codemirror/view";
import { insertBracket } from "@codemirror/autocomplete";
var SCRIPT_KEYS = ["{", "}", "(", ")", "=", ";", '"', "'", "`", "[", "]", "<", ">", ".", "/", "+", "-", "*", "!", "&", "|", "$", ":", ",", "_"];
function symbolsForPath(path) {
  if (path.endsWith(".html")) return ["<", ">", "/", "=", '"', "-", ".", "#", ":", ";", "!", "'", "(", ")", "{", "}", "&", "_"];
  if (path.endsWith(".css")) return ["{", "}", ":", ";", ".", "#", "-", "(", ")", ",", "%", '"', "'", ">", "*", "/", "@", "!"];
  if (path.endsWith(".py")) return ["(", ")", ":", "=", '"', "'", "[", "]", "{", "}", "_", ".", ",", "+", "-", "*", "/", "%", "<", ">", "#", "!"];
  if (path.endsWith("x")) return ["<", ">", "/", "{", "}", "(", ")", "=", '"', "'", ";", "`", "[", "]", ".", ":", ",", "!", "&", "|", "?", "$", "+", "-"];
  return SCRIPT_KEYS;
}
function typeSymbol(view, symbol) {
  if (view.state.readOnly) return;
  const paired = insertBracket(view.state, symbol);
  view.dispatch(paired ?? view.state.update(view.state.replaceSelection(symbol), {
    scrollIntoView: true,
    userEvent: "input.type"
  }));
}
var PLAIN = {
  "\u2018": "'",
  "\u2019": "'",
  "\u201C": '"',
  "\u201D": '"',
  "\u2014": "--",
  "\u2013": "-",
  "\u2026": "..."
};
var plainPunctuation = EditorView.inputHandler.of((view, from, to, text) => {
  const plain = PLAIN[text];
  if (!plain || view.state.readOnly) return false;
  if (from !== view.state.selection.main.from || to !== view.state.selection.main.to) {
    view.dispatch({ changes: { from, to, insert: plain }, selection: { anchor: from + plain.length }, userEvent: "input.type" });
  } else typeSymbol(view, plain);
  return true;
});

// components/TouchKeyRow.tsx
import { cursorCharLeft, cursorCharRight, indentMore, undo } from "@codemirror/commands";
import { acceptCompletion as acceptCompletion2 } from "@codemirror/autocomplete";
import { ArrowLeft, ArrowRight, IndentIncrease, KeyboardOff, Undo2 } from "lucide-react";
import { jsx, jsxs } from "react/jsx-runtime";
var TouchKeyRow = ({ getView, path, themeMode }) => {
  const dark = themeMode === "dark";
  const key = `h-9 min-w-[36px] px-2 shrink-0 flex items-center justify-center rounded-md font-mono text-base ${dark ? "bg-white/10 text-gray-100 active:bg-white/30" : "bg-white text-gray-800 shadow-sm active:bg-blue-100"}`;
  const keepFocus = (event) => event.preventDefault();
  const run = (action) => () => {
    const view = getView();
    if (view) action(view);
  };
  const button = (label, content, action) => /* @__PURE__ */ jsx(
    "button",
    {
      type: "button",
      "aria-label": label,
      className: key,
      onPointerDown: keepFocus,
      onMouseDown: keepFocus,
      onClick: run(action),
      children: content
    },
    label
  );
  return /* @__PURE__ */ jsxs(
    "div",
    {
      role: "toolbar",
      "aria-label": "Coding keys",
      className: `shrink-0 flex items-center border-t ${dark ? "bg-[#2b2b2d] border-white/10" : "bg-gray-200 border-gray-300"}`,
      children: [
        /* @__PURE__ */ jsxs("div", { className: "flex flex-1 min-w-0 gap-1.5 overflow-x-auto px-1.5 py-1.5", children: [
          button("Tab", /* @__PURE__ */ jsx(IndentIncrease, { size: 18 }), (view) => acceptCompletion2(view) || indentMore(view)),
          symbolsForPath(path).map((symbol) => button(symbol, symbol, (view) => typeSymbol(view, symbol)))
        ] }),
        /* @__PURE__ */ jsxs("div", { className: `flex shrink-0 gap-1.5 px-1.5 py-1.5 border-l ${dark ? "border-white/10" : "border-gray-300"}`, children: [
          button("Move left", /* @__PURE__ */ jsx(ArrowLeft, { size: 18 }), cursorCharLeft),
          button("Move right", /* @__PURE__ */ jsx(ArrowRight, { size: 18 }), cursorCharRight),
          button("Undo", /* @__PURE__ */ jsx(Undo2, { size: 18 }), undo),
          button("Hide keyboard", /* @__PURE__ */ jsx(KeyboardOff, { size: 18 }), (view) => view.contentDOM.blur())
        ] })
      ]
    }
  );
};

// components/CodeMirrorCodeEditor.tsx
import { jsx as jsx2, jsxs as jsxs2 } from "react/jsx-runtime";
var emptyWorkspace = {};
var typeScriptModes = /* @__PURE__ */ new Set(["typescript", "react-ts", "node-ts", "express-ts", "hono-ts", "p5-ts"]);
var externalChange = Annotation.define();
function editorFilename({ activeFile, environmentMode }) {
  if (activeFile) return `/${activeFile}`;
  if (environmentMode === "html") return "/index.html";
  if (environmentMode === "python") return "/main.py";
  if (environmentMode === "react-ts") return "/App.tsx";
  if (["react", "react-app"].includes(environmentMode)) return "/App.jsx";
  return ["typescript", "express-ts", "hono-ts", "p5-ts", "node-ts"].includes(environmentMode) ? "/script.ts" : "/script.js";
}
function editorLanguage({ activeFile, environmentMode }) {
  if (activeFile?.endsWith(".html") || environmentMode === "html") return html();
  if (activeFile?.endsWith(".css")) return css();
  if (activeFile?.endsWith(".py") || environmentMode === "python") return python();
  const typescript = activeFile ? /\.tsx?$/.test(activeFile) : ["typescript", "react-ts", "express-ts", "hono-ts", "p5-ts", "node-ts"].includes(environmentMode);
  const jsx3 = activeFile ? /\.[jt]sx$/.test(activeFile) : ["react", "react-app", "react-ts"].includes(environmentMode);
  return javascript({ typescript, jsx: jsx3 });
}
var CodeMirrorCodeEditor = (props) => {
  const { code, onChange, activeFile, environmentMode, themeMode, readOnly = false, enableEmmet = false, createTypeScriptWorker, workspaceFiles, touch = "off" } = props;
  const isTouch = touch !== "off";
  const parent = useRef(null);
  const controller = useRef(null);
  const callback = useRef(onChange);
  const workspace = useRef(workspaceFiles ?? emptyWorkspace);
  const factory = useRef(createTypeScriptWorker);
  useEffect(() => {
    workspace.current = workspaceFiles ?? emptyWorkspace;
  }, [workspaceFiles]);
  useEffect(() => {
    factory.current = createTypeScriptWorker;
  }, [createTypeScriptWorker]);
  const typeSupport = useMemo(() => new Compartment(), []);
  useEffect(() => {
    callback.current = onChange;
  }, [onChange]);
  const emmetSupport = useMemo(() => new Compartment(), []);
  const path = editorFilename({ activeFile, environmentMode });
  const wantsTypeChecking = !!createTypeScriptWorker && !readOnly && typeScriptModes.has(environmentMode) && /\.tsx?$/.test(path);
  const wantsEmmet = enableEmmet && !readOnly && path.endsWith(".html");
  const extensions = useMemo(() => [
    codeMirrorKeys,
    ...isTouch ? [plainPunctuation] : [],
    basicSetup,
    typeSupport.of([]),
    emmetSupport.of([]),
    keymap2.of([indentWithTab]),
    editorLanguage({ activeFile, environmentMode }),
    EditorView2.lineWrapping,
    EditorState.readOnly.of(readOnly),
    EditorView2.editable.of(!readOnly),
    EditorView2.contentAttributes.of({ "aria-label": "Code editor" }),
    EditorView2.theme({
      "&": { height: "100%", fontSize: isTouch ? "16px" : "14px", backgroundColor: themeMode === "dark" ? "#1e1e1e" : "#fffffe" },
      ".cm-scroller": { overflow: "auto", fontFamily: "ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace", lineHeight: "24px" },
      ".cm-content": { padding: "16px 0", textAlign: "left" },
      ".cm-gutters": { backgroundColor: themeMode === "dark" ? "#1e1e1e" : "#fffffe", border: "none" }
    }, { dark: themeMode === "dark" }),
    ...themeMode === "dark" ? [oneDark] : []
  ], [activeFile, environmentMode, readOnly, themeMode, emmetSupport, typeSupport, isTouch]);
  useEffect(() => {
    const listener = EditorView2.updateListener.of((update) => {
      if (update.docChanged && !update.transactions.some((transaction) => transaction.annotation(externalChange))) {
        const code2 = update.state.doc.toString();
        const current2 = controller.current;
        if (current2?.file) {
          const pending = current2.pendingLocalChanges.get(current2.file) ?? [];
          current2.pendingLocalChanges.set(current2.file, [...pending, code2].slice(-8));
        }
        callback.current(code2);
      }
    });
    const view = new EditorView2({ parent: parent.current, extensions: [listener] });
    const current = { view, files: /* @__PURE__ */ new Map(), pendingLocalChanges: /* @__PURE__ */ new Map(), listener };
    controller.current = current;
    return () => {
      view.destroy();
      controller.current = null;
    };
  }, []);
  useEffect(() => {
    const current = controller.current;
    let canceled = false;
    parent.current.dataset.typescriptStatus = wantsTypeChecking ? "loading" : "disabled";
    if (!wantsTypeChecking) return;
    void import("./codeMirrorTypeScript-JZKOKGVU.js").then(({ startTypeScriptDiagnostics }) => {
      if (canceled) return;
      current.typescript = startTypeScriptDiagnostics(factory.current, environmentMode, (error) => {
        if (canceled) return;
        parent.current.dataset.typescriptStatus = "failed";
        current.view.dispatch({ effects: typeSupport.reconfigure([]) });
        console.error("[CodeShoebox] TypeScript diagnostics failed.", error);
      }, () => {
        if (!canceled) parent.current.dataset.typescriptStatus = "ready";
      });
      current.view.dispatch({ effects: typeSupport.reconfigure(current.typescript.extension(current.path, () => workspace.current)) });
    }).catch((error) => {
      if (!canceled) {
        parent.current.dataset.typescriptStatus = "failed";
        console.error("[CodeShoebox] TypeScript diagnostics failed.", error);
      }
    });
    return () => {
      canceled = true;
      current.typescript?.dispose();
      current.typescript = void 0;
    };
  }, [wantsTypeChecking, environmentMode, typeSupport]);
  useEffect(() => {
    if (!wantsEmmet) return;
    const current = controller.current;
    let canceled = false;
    void import("./codeMirrorEmmet-BMZOYDLO.js").then(({ codeMirrorEmmet }) => {
      if (canceled) return;
      current.emmet = codeMirrorEmmet();
      current.view.dispatch({ effects: emmetSupport.reconfigure(current.emmet) });
      parent.current.dataset.emmetStatus = "ready";
    }).catch((error) => {
      if (!canceled) console.error("[CodeShoebox] Emmet failed to initialize.", error);
    });
    return () => {
      canceled = true;
      current.emmet = void 0;
    };
  }, [wantsEmmet, emmetSupport]);
  useEffect(() => {
    const current = controller.current;
    const file = activeFile ?? "source";
    current.path = path;
    const assistanceKey = `${path}-${wantsEmmet}-${wantsTypeChecking}`;
    parent.current.dataset.emmetStatus = wantsEmmet ? current.emmet ? "ready" : "loading" : "disabled";
    const config = [...extensions, current.listener];
    if (file !== current.file || current.extensions !== extensions || current.assistanceKey !== assistanceKey || workspaceFiles !== current.workspaceFiles) {
      const assistance = [
        typeSupport.reconfigure(wantsTypeChecking && current.typescript ? current.typescript.extension(path, () => workspace.current) : []),
        emmetSupport.reconfigure(wantsEmmet && current.emmet ? current.emmet : [])
      ];
      if (file !== current.file) {
        if (current.file) current.files.set(current.file, current.view.state);
        const saved = current.files.get(file);
        const nextState = saved ?? EditorState.create({ doc: code, extensions: config });
        current.view.setState(nextState.update({ effects: [StateEffect.reconfigure.of(config), ...assistance] }).state);
        current.file = file;
        if (!isTouch) current.view.focus();
      } else {
        current.view.dispatch({ effects: [StateEffect.reconfigure.of(config), ...assistance] });
      }
    }
    current.workspaceFiles = workspaceFiles;
    current.extensions = extensions;
    current.assistanceKey = assistanceKey;
    const pending = current.pendingLocalChanges.get(file) ?? [];
    const echoed = pending.indexOf(code);
    if (echoed >= 0) current.pendingLocalChanges.set(file, pending.slice(echoed + 1));
    else if (current.view.state.doc.toString() !== code) {
      current.pendingLocalChanges.delete(file);
      current.view.dispatch({
        changes: { from: 0, to: current.view.state.doc.length, insert: code },
        annotations: [externalChange.of(true), Transaction.addToHistory.of(false)]
      });
    }
  }, [activeFile, code, extensions, path, wantsEmmet, emmetSupport, wantsTypeChecking, typeSupport, workspaceFiles, isTouch]);
  const isFramed = window.self !== window.top;
  return /* @__PURE__ */ jsxs2("div", { className: `h-full w-full flex overflow-hidden ${isFramed ? "flex-col-reverse" : "flex-col"}`, children: [
    /* @__PURE__ */ jsx2("div", { ref: parent, "data-editor-backend": "codemirror", className: "flex-1 min-h-0 w-full overflow-hidden" }),
    touch === "keys" && !readOnly && /* @__PURE__ */ jsx2(TouchKeyRow, { getView: () => controller.current?.view, path, themeMode })
  ] });
};
export {
  CodeMirrorCodeEditor,
  editorFilename,
  editorLanguage
};
