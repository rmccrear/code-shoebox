"use strict";
var __create = Object.create;
var __defProp = Object.defineProperty;
var __getOwnPropDesc = Object.getOwnPropertyDescriptor;
var __getOwnPropNames = Object.getOwnPropertyNames;
var __getProtoOf = Object.getPrototypeOf;
var __hasOwnProp = Object.prototype.hasOwnProperty;
var __esm = (fn, res) => function __init() {
  return fn && (res = (0, fn[__getOwnPropNames(fn)[0]])(fn = 0)), res;
};
var __export = (target, all) => {
  for (var name in all)
    __defProp(target, name, { get: all[name], enumerable: true });
};
var __copyProps = (to, from, except, desc) => {
  if (from && typeof from === "object" || typeof from === "function") {
    for (let key of __getOwnPropNames(from))
      if (!__hasOwnProp.call(to, key) && key !== except)
        __defProp(to, key, { get: () => from[key], enumerable: !(desc = __getOwnPropDesc(from, key)) || desc.enumerable });
  }
  return to;
};
var __toESM = (mod, isNodeMode, target) => (target = mod != null ? __create(__getProtoOf(mod)) : {}, __copyProps(
  // If the importer is in node compatibility mode or this is not an ESM
  // file that has been converted to a CommonJS file using a Babel-
  // compatible transform (i.e. "__esModule" has not been set), then set
  // "default" to the CommonJS "module.exports" for node compatibility.
  isNodeMode || !mod || !mod.__esModule ? __defProp(target, "default", { value: mod, enumerable: true }) : target,
  mod
));
var __toCommonJS = (mod) => __copyProps(__defProp({}, "__esModule", { value: true }), mod);

// components/EditorBackendContext.ts
var import_react7, EditorBackendContext;
var init_EditorBackendContext = __esm({
  "components/EditorBackendContext.ts"() {
    "use strict";
    import_react7 = require("react");
    EditorBackendContext = (0, import_react7.createContext)("codemirror");
  }
});

// components/emmet.ts
var registerHtmlEmmetForModel;
var init_emmet = __esm({
  "components/emmet.ts"() {
    "use strict";
    registerHtmlEmmetForModel = (monaco, enabledModel) => import("emmet-monaco-es").then(({ emmetHTML }) => {
      const languagesProxy = new Proxy(monaco.languages, {
        get(target, property) {
          if (property !== "registerCompletionItemProvider") {
            return Reflect.get(target, property, target);
          }
          return (languageSelector, provider) => target.registerCompletionItemProvider(languageSelector, {
            ...provider,
            provideCompletionItems(model, position, context, token) {
              if (model !== enabledModel) return void 0;
              return provider.provideCompletionItems(model, position, context, token);
            }
          });
        }
      });
      const gatedMonaco = new Proxy(monaco, {
        get(target, property) {
          if (property === "languages") return languagesProxy;
          return Reflect.get(target, property, target);
        }
      });
      return emmetHTML(gatedMonaco, ["html"], { tokenizer: "standard" });
    });
  }
});

// components/jsxHighlighting.ts
var JSX_LANGUAGE_ID, setupByMonaco, prepareJsxHighlighting;
var init_jsxHighlighting = __esm({
  "components/jsxHighlighting.ts"() {
    "use strict";
    JSX_LANGUAGE_ID = "jsx";
    setupByMonaco = /* @__PURE__ */ new WeakMap();
    prepareJsxHighlighting = (monaco) => {
      if (!monaco.languages.getLanguages().some(({ id }) => id === JSX_LANGUAGE_ID)) {
        monaco.languages.register({
          id: JSX_LANGUAGE_ID,
          extensions: [".jsx"],
          aliases: ["JSX"]
        });
      }
      const existingSetup = setupByMonaco.get(monaco);
      if (existingSetup) return existingSetup;
      const setup = Promise.all([
        import("@shikijs/core"),
        import("@shikijs/engine-javascript"),
        import("@shikijs/langs/jsx"),
        import("@shikijs/themes/dark-plus"),
        import("@shikijs/themes/light-plus"),
        import("@shikijs/monaco")
      ]).then(async ([
        { createHighlighterCore },
        { createJavaScriptRegexEngine },
        { default: jsx15 },
        { default: darkPlus },
        { default: lightPlus },
        { shikiToMonaco }
      ]) => {
        const highlighter = await createHighlighterCore({
          langs: [jsx15],
          themes: [
            { ...darkPlus, name: "vs-dark" },
            { ...lightPlus, name: "light" }
          ],
          engine: createJavaScriptRegexEngine()
        });
        shikiToMonaco(
          highlighter,
          monaco
        );
      }).catch((error) => {
        setupByMonaco.delete(monaco);
        throw error;
      });
      setupByMonaco.set(monaco, setup);
      return setup;
    };
  }
});

// components/editorDeclarations.ts
function getEditorDeclarations(mode) {
  const key = { react: "react-ts", "react-app": "react-ts", express: "express-ts", hono: "hono-ts", p5: "p5-ts" }[mode] ?? mode;
  const declaration = declarations[key];
  return declaration ? [declaration] : [];
}
var CONSOLE_SHIM, declarations;
var init_editorDeclarations = __esm({
  "components/editorDeclarations.ts"() {
    "use strict";
    CONSOLE_SHIM = `
declare var console: {
  log(...data: any[]): void;
  error(...data: any[]): void;
  warn(...data: any[]): void;
  info(...data: any[]): void;
  debug(...data: any[]): void;
  table(data: any, columns?: string[]): void;
  dir(item?: any): void;
  group(...data: any[]): void;
  groupEnd(): void;
  time(label?: string): void;
  timeEnd(label?: string): void;
  count(label?: string): void;
  assert(condition?: boolean, ...data: any[]): void;
  trace(...data: any[]): void;
  clear(): void;
};
`;
    declarations = {
      "react-ts": { source: `
                declare namespace React {
                    type ReactNode = any;
                    interface FC<P = {}> {
                        (props: P): ReactNode;
                    }
                    interface Dispatch<A> {
                        (value: A): void;
                    }
                    type SetStateAction<S> = S | ((prevState: S) => S);
                }

                declare module 'react' {
                    export type ReactNode = any;
                    export interface FC<P = {}> {
                        (props: P): ReactNode;
                    }
                    export interface Dispatch<A> {
                        (value: A): void;
                    }
                    export type SetStateAction<S> = S | ((prevState: S) => S);
                    export function useState<S>(initialState: S | (() => S)): [S, Dispatch<SetStateAction<S>>];

                    const React: {
                        FC: FC<any>;
                        useState: typeof useState;
                    };
                    export default React;
                }

                declare module 'react-dom/client' {
                    export interface Root {
                        render(children: any): void;
                        unmount(): void;
                    }
                    export function createRoot(container: Element | DocumentFragment): Root;
                }
                `, path: "react-shim.d.ts" },
      "express-ts": { source: `
                declare module 'express' {
                    export interface Request {
                        params: any;
                        query: any;
                        body: any;
                        method: string;
                        url: string;
                    }
                    export interface Response {
                        status(code: number): this;
                        json(data: any): void;
                        send(data: any): void;
                    }
                    export interface Application {
                        get(path: string, handler: (req: Request, res: Response) => void): void;
                        post(path: string, handler: (req: Request, res: Response) => void): void;
                        listen(port: number, cb?: () => void): void;
                    }
                    function express(): Application;
                    export default express;
                }
                `, path: "express.d.ts" },
      "hono-ts": { source: `
                declare module 'hono' {
                    export interface Context {
                        text(content: string): any;
                        json(data: any): any;
                        req: {
                            param(name: string): string;
                            query(name: string): string;
                            query(): Record<string, string>;
                        };
                    }
                    export class Hono {
                        get(path: string, handler: (c: Context) => any): void;
                        post(path: string, handler: (c: Context) => any): void;
                        fire(): void;
                    }
                }
                declare class Hono {
                    get(path: string, handler: (c: any) => any): void;
                    post(path: string, handler: (c: any) => any): void;
                    fire(): void;
                }
                `, path: "hono.d.ts" },
      "p5-ts": { source: `
                declare function createCanvas(w: number, h: number): any;
                declare function background(gray: number, alpha?: number): void;
                declare function background(r: number, g: number, b: number, a?: number): void;
                declare function background(color: string): void;
                declare function stroke(gray: number, alpha?: number): void;
                declare function stroke(r: number, g: number, b: number, a?: number): void;
                declare function noStroke(): void;
                declare function fill(gray: number, alpha?: number): void;
                declare function fill(r: number, g: number, b: number, a?: number): void;
                declare function fill(color: string): void;
                declare function noFill(): void;
                declare function circle(x: number, y: number, d: number): void;
                declare function line(x1: number, y1: number, x2: number, y2: number): void;
                declare function rect(x: number, y: number, w: number, h: number): void;
                declare function ellipse(x: number, y: number, w: number, h: number): void;
                declare function triangle(x1: number, y1: number, x2: number, y2: number, x3: number, y3: number): void;
                declare function dist(x1: number, y1: number, x2: number, y2: number): number;
                declare function random(max?: number): number;
                declare function random(min: number, max: number): number;
                declare function colorMode(mode: string, max?: number): void;
                declare function angleMode(mode: string): void;
                declare function translate(x: number, y: number): void;
                declare function rotate(angle: number): void;
                declare function push(): void;
                declare function pop(): void;
                declare function frameRate(fps: number): void;
                declare function strokeWeight(weight: number): void;
                declare var width: number;
                declare var height: number;
                declare var frameCount: number;
                declare var mouseX: number;
                declare var mouseY: number;
                declare var mouseIsPressed: boolean;
                declare var keyIsPressed: boolean;
                declare const PI: number;
                declare const TWO_PI: number;
                declare const DEGREES: string;
                declare const RADIANS: string;
                declare const HSB: string;
                declare const RGB: string;

                // Allow defining setup and draw on window for global mode
                interface Window {
                    setup?: () => void;
                    draw?: () => void;
                }
                `, path: "p5-shim.d.ts" }
    };
  }
});

// components/MonacoCodeEditor.tsx
var MonacoCodeEditor_exports = {};
__export(MonacoCodeEditor_exports, {
  MonacoCodeEditor: () => MonacoCodeEditor
});
var import_react8, import_react9, import_jsx_runtime9, EDITOR_FONT_FAMILY, CONSOLE_ONLY_JS_MODES, applyJavaScriptLibs, MonacoCodeEditor;
var init_MonacoCodeEditor = __esm({
  "components/MonacoCodeEditor.tsx"() {
    "use strict";
    import_react8 = require("react");
    import_react9 = __toESM(require("@monaco-editor/react"), 1);
    init_emmet();
    init_jsxHighlighting();
    init_editorDeclarations();
    import_jsx_runtime9 = require("react/jsx-runtime");
    EDITOR_FONT_FAMILY = 'ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, "Liberation Mono", "Courier New", monospace';
    CONSOLE_ONLY_JS_MODES = ["node-js", "express", "hono"];
    applyJavaScriptLibs = (monaco, environmentMode) => {
      const consoleOnly = CONSOLE_ONLY_JS_MODES.includes(environmentMode);
      const ts = monaco.languages.typescript;
      ts.javascriptDefaults.setCompilerOptions({
        target: ts.ScriptTarget.ES2020,
        allowNonTsExtensions: true,
        allowJs: true,
        lib: consoleOnly ? ["es2020"] : ["es2020", "dom"]
      });
      ts.javascriptDefaults.addExtraLib(
        consoleOnly ? CONSOLE_SHIM : "",
        "ts:code-shoebox-console.d.ts"
      );
    };
    MonacoCodeEditor = ({
      code,
      onChange,
      themeMode,
      environmentMode,
      sessionId,
      activeFile,
      enableEmmet = false,
      readOnly = false
    }) => {
      const editorTheme = themeMode === "dark" ? "vs-dark" : "light";
      const editorThemeRef = (0, import_react8.useRef)(editorTheme);
      (0, import_react8.useEffect)(() => {
        editorThemeRef.current = editorTheme;
      }, [editorTheme]);
      const modelPath = (0, import_react8.useMemo)(() => {
        const basePath = `sandbox-${environmentMode}-${sessionId}`;
        if (activeFile) return `${basePath}-${activeFile}`;
        switch (environmentMode) {
          case "typescript":
          case "express-ts":
          case "hono-ts":
          case "p5-ts":
          case "node-ts":
            return `${basePath}.ts`;
          case "react-ts":
            return `${basePath}.tsx`;
          case "html":
            return `${basePath}.html`;
          case "python":
            return `${basePath}.py`;
          case "react":
          case "react-app":
            return `${basePath}.jsx`;
          case "p5":
            return `${basePath}.js`;
          default:
            return `${basePath}.js`;
        }
      }, [sessionId, environmentMode, activeFile]);
      const language = (0, import_react8.useMemo)(() => {
        if (activeFile?.endsWith(".html")) return "html";
        if (activeFile?.endsWith(".css")) return "css";
        if (activeFile?.endsWith(".js")) return "javascript";
        if (activeFile?.endsWith(".jsx")) return "jsx";
        if (environmentMode === "html") return "html";
        if (environmentMode === "react-app") return "jsx";
        if (environmentMode === "python") return "python";
        const tsModes = ["typescript", "react-ts", "express-ts", "hono-ts", "node-ts", "p5-ts"];
        if (tsModes.includes(environmentMode)) return "typescript";
        return "javascript";
      }, [environmentMode, activeFile]);
      const handleBeforeMount = (monaco) => {
        if (language !== "jsx") return;
        void prepareJsxHighlighting(monaco).then(() => monaco.editor.setTheme(editorThemeRef.current)).catch((error) => {
          console.error("[CodeShoebox] Failed to enable JSX syntax highlighting.", error);
        });
      };
      const handleEditorDidMount = (editor, monaco) => {
        editor.focus();
        const refreshEditorMetrics = () => {
          monaco.editor.remeasureFonts();
          editor.layout();
        };
        refreshEditorMetrics();
        window.requestAnimationFrame(refreshEditorMetrics);
        window.setTimeout(refreshEditorMetrics, 250);
        document.fonts?.ready.then(refreshEditorMetrics).catch(() => void 0);
        if (enableEmmet && language === "html" && !readOnly) {
          const model = editor.getModel();
          if (model) {
            let editorDisposed = false;
            let disposeEmmet;
            void registerHtmlEmmetForModel(monaco, model).then((dispose) => {
              if (editorDisposed) dispose();
              else disposeEmmet = dispose;
            }).catch((error) => {
              if (!editorDisposed) console.error("[CodeShoebox] Failed to enable Emmet.", error);
            });
            editor.onDidDispose(() => {
              editorDisposed = true;
              disposeEmmet?.();
            });
          }
        }
        if (language === "javascript") {
          applyJavaScriptLibs(monaco, environmentMode);
          editor.onDidFocusEditorText(() => applyJavaScriptLibs(monaco, environmentMode));
        }
        if (language === "typescript") {
          monaco.languages.typescript.typescriptDefaults.setCompilerOptions({
            jsx: monaco.languages.typescript.JsxEmit.React,
            target: monaco.languages.typescript.ScriptTarget.ES2020,
            allowNonTsExtensions: true,
            moduleResolution: monaco.languages.typescript.ModuleResolutionKind.NodeJs,
            noLib: false,
            esModuleInterop: true
          });
          for (const { source, path } of getEditorDeclarations(environmentMode)) {
            monaco.languages.typescript.typescriptDefaults.addExtraLib(source, path);
          }
        }
      };
      return /* @__PURE__ */ (0, import_jsx_runtime9.jsx)("div", { className: "monaco-editor-container h-full w-full overflow-hidden", children: /* @__PURE__ */ (0, import_jsx_runtime9.jsx)(
        import_react9.default,
        {
          height: "100%",
          path: modelPath,
          language,
          theme: editorTheme,
          value: code,
          onChange,
          beforeMount: handleBeforeMount,
          onMount: handleEditorDidMount,
          loading: /* @__PURE__ */ (0, import_jsx_runtime9.jsx)("div", { className: "h-full w-full flex items-center justify-center text-sm opacity-50", children: "Loading Editor..." }),
          options: {
            readOnly,
            minimap: { enabled: false },
            fontSize: 14,
            wordWrap: "on",
            automaticLayout: true,
            padding: { top: 16, bottom: 16 },
            scrollBeyondLastLine: false,
            fontFamily: EDITOR_FONT_FAMILY,
            fontLigatures: false,
            fixedOverflowWidgets: true,
            renderValidationDecorations: "on",
            lineHeight: 24,
            letterSpacing: 0
          }
        },
        `${modelPath}-${enableEmmet ? "emmet" : "plain"}`
      ) });
    };
  }
});

// components/codeMirrorKeys.ts
var import_state, import_view, import_autocomplete, codeMirrorKeys;
var init_codeMirrorKeys = __esm({
  "components/codeMirrorKeys.ts"() {
    "use strict";
    import_state = require("@codemirror/state");
    import_view = require("@codemirror/view");
    import_autocomplete = require("@codemirror/autocomplete");
    codeMirrorKeys = [
      (0, import_autocomplete.autocompletion)({ defaultKeymap: false }),
      import_state.Prec.highest(import_view.keymap.of([
        ...import_autocomplete.completionKeymap.filter((binding) => binding.key !== "Enter"),
        { key: "Tab", run: import_autocomplete.acceptCompletion },
        { key: "Enter", run: (view) => {
          (0, import_autocomplete.closeCompletion)(view);
          return false;
        } }
      ]))
    ];
  }
});

// components/touchKeys.ts
function symbolsForPath(path) {
  if (path.endsWith(".html")) return ["<", ">", "/", "=", '"', "-", ".", "#", ":", ";", "!", "'", "(", ")", "{", "}", "&", "_"];
  if (path.endsWith(".css")) return ["{", "}", ":", ";", ".", "#", "-", "(", ")", ",", "%", '"', "'", ">", "*", "/", "@", "!"];
  if (path.endsWith(".py")) return ["(", ")", ":", "=", '"', "'", "[", "]", "{", "}", "_", ".", ",", "+", "-", "*", "/", "%", "<", ">", "#", "!"];
  if (path.endsWith("x")) return ["<", ">", "/", "{", "}", "(", ")", "=", '"', "'", ";", "`", "[", "]", ".", ":", ",", "!", "&", "|", "?", "$", "+", "-"];
  return SCRIPT_KEYS;
}
function typeSymbol(view, symbol) {
  if (view.state.readOnly) return;
  const paired = (0, import_autocomplete2.insertBracket)(view.state, symbol);
  view.dispatch(paired ?? view.state.update(view.state.replaceSelection(symbol), {
    scrollIntoView: true,
    userEvent: "input.type"
  }));
}
var import_view2, import_autocomplete2, SCRIPT_KEYS, PLAIN, plainPunctuation;
var init_touchKeys = __esm({
  "components/touchKeys.ts"() {
    "use strict";
    import_view2 = require("@codemirror/view");
    import_autocomplete2 = require("@codemirror/autocomplete");
    SCRIPT_KEYS = ["{", "}", "(", ")", "=", ";", '"', "'", "`", "[", "]", "<", ">", ".", "/", "+", "-", "*", "!", "&", "|", "$", ":", ",", "_"];
    PLAIN = {
      "\u2018": "'",
      "\u2019": "'",
      "\u201C": '"',
      "\u201D": '"',
      "\u2014": "--",
      "\u2013": "-",
      "\u2026": "..."
    };
    plainPunctuation = import_view2.EditorView.inputHandler.of((view, from, to, text) => {
      const plain = PLAIN[text];
      if (!plain || view.state.readOnly) return false;
      if (from !== view.state.selection.main.from || to !== view.state.selection.main.to) {
        view.dispatch({ changes: { from, to, insert: plain }, selection: { anchor: from + plain.length }, userEvent: "input.type" });
      } else typeSymbol(view, plain);
      return true;
    });
  }
});

// components/TouchKeyRow.tsx
var import_commands, import_autocomplete3, import_lucide_react6, import_jsx_runtime10, TouchKeyRow;
var init_TouchKeyRow = __esm({
  "components/TouchKeyRow.tsx"() {
    "use strict";
    import_commands = require("@codemirror/commands");
    import_autocomplete3 = require("@codemirror/autocomplete");
    import_lucide_react6 = require("lucide-react");
    init_touchKeys();
    import_jsx_runtime10 = require("react/jsx-runtime");
    TouchKeyRow = ({ getView, path, themeMode }) => {
      const dark = themeMode === "dark";
      const key = `h-9 min-w-[36px] px-2 shrink-0 flex items-center justify-center rounded-md font-mono text-base ${dark ? "bg-white/10 text-gray-100 active:bg-white/30" : "bg-white text-gray-800 shadow-sm active:bg-blue-100"}`;
      const keepFocus = (event) => event.preventDefault();
      const run = (action) => () => {
        const view = getView();
        if (view) action(view);
      };
      const button = (label, content, action) => /* @__PURE__ */ (0, import_jsx_runtime10.jsx)(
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
      return /* @__PURE__ */ (0, import_jsx_runtime10.jsxs)(
        "div",
        {
          role: "toolbar",
          "aria-label": "Coding keys",
          className: `shrink-0 flex items-center border-t ${dark ? "bg-[#2b2b2d] border-white/10" : "bg-gray-200 border-gray-300"}`,
          children: [
            /* @__PURE__ */ (0, import_jsx_runtime10.jsxs)("div", { className: "flex flex-1 min-w-0 gap-1.5 overflow-x-auto px-1.5 py-1.5", children: [
              button("Tab", /* @__PURE__ */ (0, import_jsx_runtime10.jsx)(import_lucide_react6.IndentIncrease, { size: 18 }), (view) => (0, import_autocomplete3.acceptCompletion)(view) || (0, import_commands.indentMore)(view)),
              symbolsForPath(path).map((symbol) => button(symbol, symbol, (view) => typeSymbol(view, symbol)))
            ] }),
            /* @__PURE__ */ (0, import_jsx_runtime10.jsxs)("div", { className: `flex shrink-0 gap-1.5 px-1.5 py-1.5 border-l ${dark ? "border-white/10" : "border-gray-300"}`, children: [
              button("Move left", /* @__PURE__ */ (0, import_jsx_runtime10.jsx)(import_lucide_react6.ArrowLeft, { size: 18 }), import_commands.cursorCharLeft),
              button("Move right", /* @__PURE__ */ (0, import_jsx_runtime10.jsx)(import_lucide_react6.ArrowRight, { size: 18 }), import_commands.cursorCharRight),
              button("Undo", /* @__PURE__ */ (0, import_jsx_runtime10.jsx)(import_lucide_react6.Undo2, { size: 18 }), import_commands.undo),
              button("Hide keyboard", /* @__PURE__ */ (0, import_jsx_runtime10.jsx)(import_lucide_react6.KeyboardOff, { size: 18 }), (view) => view.contentDOM.blur())
            ] })
          ]
        }
      );
    };
  }
});

// components/codeMirrorTypeScript.ts
var codeMirrorTypeScript_exports = {};
__export(codeMirrorTypeScript_exports, {
  startTypeScriptDiagnostics: () => startTypeScriptDiagnostics
});
function startTypeScriptDiagnostics(createWorker, mode, onError, onReady) {
  const worker = createWorker();
  let nextId = 0;
  let disposed = false;
  let generation = 0;
  let failed = false;
  const pending2 = /* @__PURE__ */ new Map();
  function fail(error) {
    if (failed || disposed) return;
    failed = true;
    worker.terminate();
    for (const request of pending2.values()) {
      clearTimeout(request.timer);
      request.reject(error);
    }
    pending2.clear();
    onError(error);
  }
  worker.onmessage = ({ data }) => {
    const request = pending2.get(data.id);
    if (!request) return;
    clearTimeout(request.timer);
    pending2.delete(data.id);
    if ("error" in data) {
      request.reject(new Error(data.error));
      fail(new Error(data.error));
    } else {
      onReady();
      request.resolve(data.diagnostics);
    }
  };
  worker.onerror = (event) => {
    event.preventDefault();
    fail(new Error(event.message || "TypeScript worker failed"));
  };
  worker.onmessageerror = () => fail(new Error("Invalid TypeScript worker response"));
  return {
    extension(path, workspace) {
      const activeGeneration = ++generation;
      return (0, import_lint.linter)(async (view) => {
        if (disposed || failed || activeGeneration !== generation) return [];
        const code = view.state.doc.toString();
        const files = workspace();
        const id = ++nextId;
        try {
          const diagnostics = await new Promise((resolve, reject) => {
            const timer = setTimeout(() => fail(new Error("TypeScript worker timed out")), 3e4);
            pending2.set(id, { resolve, reject, timer });
            const request = { id, mode, path, code, files };
            try {
              worker.postMessage(request);
            } catch (error) {
              fail(error instanceof Error ? error : new Error(String(error)));
            }
          });
          return disposed || activeGeneration !== generation || view.state.doc.toString() !== code || workspace() !== files ? [] : diagnostics;
        } catch {
          return [];
        }
      }, { delay: 400 });
    },
    dispose() {
      disposed = true;
      worker.terminate();
      worker.onmessage = worker.onerror = worker.onmessageerror = null;
      for (const request of pending2.values()) {
        clearTimeout(request.timer);
        request.resolve([]);
      }
      pending2.clear();
    }
  };
}
var import_lint;
var init_codeMirrorTypeScript = __esm({
  "components/codeMirrorTypeScript.ts"() {
    "use strict";
    import_lint = require("@codemirror/lint");
  }
});

// components/codeMirrorEmmet.ts
var codeMirrorEmmet_exports = {};
__export(codeMirrorEmmet_exports, {
  codeMirrorEmmet: () => codeMirrorEmmet
});
function codeMirrorEmmet() {
  return import_state2.Prec.high([
    import_codemirror6_plugin.emmetConfig.of({ syntax: import_codemirror6_plugin.EmmetKnownSyntax.html, autocompleteTab: true }),
    (0, import_codemirror6_plugin.abbreviationTracker)({ syntax: import_codemirror6_plugin.EmmetKnownSyntax.html }),
    // Add Emmet alongside HTML's built-in tag/attribute completions.
    // This extension is installed only on this editable, opted-in HTML state.
    // State-local language data avoids Monaco's global-provider workaround.
    import_state2.EditorState.languageData.of(() => [{ autocomplete: import_codemirror6_plugin.emmetCompletionSource }])
  ]);
}
var import_state2, import_codemirror6_plugin;
var init_codeMirrorEmmet = __esm({
  "components/codeMirrorEmmet.ts"() {
    "use strict";
    import_state2 = require("@codemirror/state");
    import_codemirror6_plugin = require("@emmetio/codemirror6-plugin");
  }
});

// components/CodeMirrorCodeEditor.tsx
var CodeMirrorCodeEditor_exports = {};
__export(CodeMirrorCodeEditor_exports, {
  CodeMirrorCodeEditor: () => CodeMirrorCodeEditor,
  editorFilename: () => editorFilename,
  editorLanguage: () => editorLanguage
});
function editorFilename({ activeFile, environmentMode }) {
  if (activeFile) return `/${activeFile}`;
  if (environmentMode === "html") return "/index.html";
  if (environmentMode === "python") return "/main.py";
  if (environmentMode === "react-ts") return "/App.tsx";
  if (["react", "react-app"].includes(environmentMode)) return "/App.jsx";
  return ["typescript", "express-ts", "hono-ts", "p5-ts", "node-ts"].includes(environmentMode) ? "/script.ts" : "/script.js";
}
function editorLanguage({ activeFile, environmentMode }) {
  if (activeFile?.endsWith(".html") || environmentMode === "html") return (0, import_lang_html.html)();
  if (activeFile?.endsWith(".css")) return (0, import_lang_css.css)();
  if (activeFile?.endsWith(".py") || environmentMode === "python") return (0, import_lang_python.python)();
  const typescript = activeFile ? /\.tsx?$/.test(activeFile) : ["typescript", "react-ts", "express-ts", "hono-ts", "p5-ts", "node-ts"].includes(environmentMode);
  const jsx15 = activeFile ? /\.[jt]sx$/.test(activeFile) : ["react", "react-app", "react-ts"].includes(environmentMode);
  return (0, import_lang_javascript.javascript)({ typescript, jsx: jsx15 });
}
var import_react10, import_codemirror, import_state3, import_view3, import_commands2, import_lang_html, import_lang_css, import_lang_javascript, import_lang_python, import_theme_one_dark, import_jsx_runtime11, emptyWorkspace, typeScriptModes, externalChange, CodeMirrorCodeEditor;
var init_CodeMirrorCodeEditor = __esm({
  "components/CodeMirrorCodeEditor.tsx"() {
    "use strict";
    import_react10 = require("react");
    import_codemirror = require("codemirror");
    import_state3 = require("@codemirror/state");
    import_view3 = require("@codemirror/view");
    import_commands2 = require("@codemirror/commands");
    import_lang_html = require("@codemirror/lang-html");
    import_lang_css = require("@codemirror/lang-css");
    import_lang_javascript = require("@codemirror/lang-javascript");
    import_lang_python = require("@codemirror/lang-python");
    import_theme_one_dark = require("@codemirror/theme-one-dark");
    init_codeMirrorKeys();
    init_touchKeys();
    init_TouchKeyRow();
    import_jsx_runtime11 = require("react/jsx-runtime");
    emptyWorkspace = {};
    typeScriptModes = /* @__PURE__ */ new Set(["typescript", "react-ts", "node-ts", "express-ts", "hono-ts", "p5-ts"]);
    externalChange = import_state3.Annotation.define();
    CodeMirrorCodeEditor = (props) => {
      const { code, onChange, activeFile, environmentMode, themeMode, readOnly = false, enableEmmet = false, createTypeScriptWorker, workspaceFiles, touch = "off" } = props;
      const isTouch = touch !== "off";
      const parent = (0, import_react10.useRef)(null);
      const controller = (0, import_react10.useRef)(null);
      const callback = (0, import_react10.useRef)(onChange);
      const workspace = (0, import_react10.useRef)(workspaceFiles ?? emptyWorkspace);
      const factory = (0, import_react10.useRef)(createTypeScriptWorker);
      (0, import_react10.useEffect)(() => {
        workspace.current = workspaceFiles ?? emptyWorkspace;
      }, [workspaceFiles]);
      (0, import_react10.useEffect)(() => {
        factory.current = createTypeScriptWorker;
      }, [createTypeScriptWorker]);
      const typeSupport = (0, import_react10.useMemo)(() => new import_state3.Compartment(), []);
      (0, import_react10.useEffect)(() => {
        callback.current = onChange;
      }, [onChange]);
      const emmetSupport = (0, import_react10.useMemo)(() => new import_state3.Compartment(), []);
      const path = editorFilename({ activeFile, environmentMode });
      const wantsTypeChecking = !!createTypeScriptWorker && !readOnly && typeScriptModes.has(environmentMode) && /\.tsx?$/.test(path);
      const wantsEmmet = enableEmmet && !readOnly && path.endsWith(".html");
      const extensions = (0, import_react10.useMemo)(() => [
        codeMirrorKeys,
        ...isTouch ? [plainPunctuation] : [],
        import_codemirror.basicSetup,
        typeSupport.of([]),
        emmetSupport.of([]),
        import_view3.keymap.of([import_commands2.indentWithTab]),
        editorLanguage({ activeFile, environmentMode }),
        import_view3.EditorView.lineWrapping,
        import_state3.EditorState.readOnly.of(readOnly),
        import_view3.EditorView.editable.of(!readOnly),
        import_view3.EditorView.contentAttributes.of({ "aria-label": "Code editor" }),
        import_view3.EditorView.theme({
          "&": { height: "100%", fontSize: isTouch ? "16px" : "14px", backgroundColor: themeMode === "dark" ? "#1e1e1e" : "#fffffe" },
          ".cm-scroller": { overflow: "auto", fontFamily: "ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace", lineHeight: "24px" },
          ".cm-content": { padding: "16px 0", textAlign: "left" },
          ".cm-gutters": { backgroundColor: themeMode === "dark" ? "#1e1e1e" : "#fffffe", border: "none" }
        }, { dark: themeMode === "dark" }),
        ...themeMode === "dark" ? [import_theme_one_dark.oneDark] : []
      ], [activeFile, environmentMode, readOnly, themeMode, emmetSupport, typeSupport, isTouch]);
      (0, import_react10.useEffect)(() => {
        const listener = import_view3.EditorView.updateListener.of((update) => {
          if (update.docChanged && !update.transactions.some((transaction) => transaction.annotation(externalChange))) {
            const code2 = update.state.doc.toString();
            const current2 = controller.current;
            if (current2?.file) {
              const pending2 = current2.pendingLocalChanges.get(current2.file) ?? [];
              current2.pendingLocalChanges.set(current2.file, [...pending2, code2].slice(-8));
            }
            callback.current(code2);
          }
        });
        const view = new import_view3.EditorView({ parent: parent.current, extensions: [listener] });
        const current = { view, files: /* @__PURE__ */ new Map(), pendingLocalChanges: /* @__PURE__ */ new Map(), listener };
        controller.current = current;
        return () => {
          view.destroy();
          controller.current = null;
        };
      }, []);
      (0, import_react10.useEffect)(() => {
        const current = controller.current;
        let canceled = false;
        parent.current.dataset.typescriptStatus = wantsTypeChecking ? "loading" : "disabled";
        if (!wantsTypeChecking) return;
        void Promise.resolve().then(() => (init_codeMirrorTypeScript(), codeMirrorTypeScript_exports)).then(({ startTypeScriptDiagnostics: startTypeScriptDiagnostics2 }) => {
          if (canceled) return;
          current.typescript = startTypeScriptDiagnostics2(factory.current, environmentMode, (error) => {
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
      (0, import_react10.useEffect)(() => {
        if (!wantsEmmet) return;
        const current = controller.current;
        let canceled = false;
        void Promise.resolve().then(() => (init_codeMirrorEmmet(), codeMirrorEmmet_exports)).then(({ codeMirrorEmmet: codeMirrorEmmet2 }) => {
          if (canceled) return;
          current.emmet = codeMirrorEmmet2();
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
      (0, import_react10.useEffect)(() => {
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
            const nextState = saved ?? import_state3.EditorState.create({ doc: code, extensions: config });
            current.view.setState(nextState.update({ effects: [import_state3.StateEffect.reconfigure.of(config), ...assistance] }).state);
            current.file = file;
            if (!isTouch) current.view.focus();
          } else {
            current.view.dispatch({ effects: [import_state3.StateEffect.reconfigure.of(config), ...assistance] });
          }
        }
        current.workspaceFiles = workspaceFiles;
        current.extensions = extensions;
        current.assistanceKey = assistanceKey;
        const pending2 = current.pendingLocalChanges.get(file) ?? [];
        const echoed = pending2.indexOf(code);
        if (echoed >= 0) current.pendingLocalChanges.set(file, pending2.slice(echoed + 1));
        else if (current.view.state.doc.toString() !== code) {
          current.pendingLocalChanges.delete(file);
          current.view.dispatch({
            changes: { from: 0, to: current.view.state.doc.length, insert: code },
            annotations: [externalChange.of(true), import_state3.Transaction.addToHistory.of(false)]
          });
        }
      }, [activeFile, code, extensions, path, wantsEmmet, emmetSupport, wantsTypeChecking, typeSupport, workspaceFiles, isTouch]);
      const isFramed = window.self !== window.top;
      return /* @__PURE__ */ (0, import_jsx_runtime11.jsxs)("div", { className: `h-full w-full flex overflow-hidden ${isFramed ? "flex-col-reverse" : "flex-col"}`, children: [
        /* @__PURE__ */ (0, import_jsx_runtime11.jsx)("div", { ref: parent, "data-editor-backend": "codemirror", className: "flex-1 min-h-0 w-full overflow-hidden" }),
        touch === "keys" && !readOnly && /* @__PURE__ */ (0, import_jsx_runtime11.jsx)(TouchKeyRow, { getView: () => controller.current?.view, path, themeMode })
      ] });
    };
  }
});

// components/CodeEditor.tsx
var CodeEditor_exports = {};
__export(CodeEditor_exports, {
  CodeEditor: () => CodeEditor
});
var import_react11, import_jsx_runtime12, Monaco, CodeMirror, CodeEditor;
var init_CodeEditor = __esm({
  "components/CodeEditor.tsx"() {
    "use strict";
    import_react11 = require("react");
    init_EditorBackendContext();
    import_jsx_runtime12 = require("react/jsx-runtime");
    Monaco = (0, import_react11.lazy)(() => Promise.resolve().then(() => (init_MonacoCodeEditor(), MonacoCodeEditor_exports)).then((module2) => ({ default: module2.MonacoCodeEditor })));
    CodeMirror = (0, import_react11.lazy)(() => Promise.resolve().then(() => (init_CodeMirrorCodeEditor(), CodeMirrorCodeEditor_exports)).then((module2) => ({ default: module2.CodeMirrorCodeEditor })));
    CodeEditor = (props) => {
      const backend = (0, import_react11.useContext)(EditorBackendContext);
      const Implementation = backend === "codemirror" ? CodeMirror : Monaco;
      return /* @__PURE__ */ (0, import_jsx_runtime12.jsx)(import_react11.Suspense, { fallback: /* @__PURE__ */ (0, import_jsx_runtime12.jsx)("div", { className: "h-full w-full flex items-center justify-center text-sm opacity-50", children: "Loading Editor..." }), children: /* @__PURE__ */ (0, import_jsx_runtime12.jsx)(Implementation, { ...props }, `${backend}-${props.environmentMode}-${props.sessionId}`) });
    };
  }
});

// export.ts
var export_exports = {};
__export(export_exports, {
  CodeShoebox: () => CodeShoebox,
  baseTheme: () => baseTheme,
  borisTheme: () => borisTheme,
  modernLabTheme: () => modernLabTheme,
  serializeReactAppBundle: () => serializeReactAppBundle,
  themes: () => themes,
  useAutoKey: () => useAutoKey,
  useSandboxState: () => useSandboxState
});
module.exports = __toCommonJS(export_exports);

// components/CodeShoebox.tsx
var import_react13 = require("react");

// components/CodingEnvironment.tsx
var import_react12 = __toESM(require("react"), 1);
var import_lucide_react7 = require("lucide-react");

// components/ReadOnlyCodeViewer.tsx
var import_jsx_runtime = require("react/jsx-runtime");
var ReadOnlyCodeViewer = ({
  code,
  filename,
  language,
  themeMode
}) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)(
  "pre",
  {
    "aria-label": `Read-only code: ${filename}`,
    className: `m-0 h-full w-full overflow-auto select-text p-4 font-mono text-sm leading-6 whitespace-pre ${themeMode === "dark" ? "bg-[#1e1e1e] text-gray-100" : "bg-white text-gray-900"}`,
    "data-filename": filename,
    "data-language": language,
    tabIndex: 0,
    children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("code", { children: code })
  }
);

// components/MediaPanel.tsx
var import_react = require("react");
var import_lucide_react = require("lucide-react");
var import_jsx_runtime2 = require("react/jsx-runtime");
var escapeHtmlAttribute = (value) => value.replace(/&/g, "&amp;").replace(/"/g, "&quot;").replace(/'/g, "&#39;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/\r/g, "&#13;").replace(/\n/g, "&#10;");
var escapeCssString = (value) => value.replace(/\\/g, "\\\\").replace(/"/g, '\\"').replace(/\r\n|\r|\n/g, "\\a ");
var getSnippets = (asset) => {
  switch (asset.kind) {
    case "image":
      return [
        { language: "HTML", code: `<img src="${escapeHtmlAttribute(asset.src)}" alt="${escapeHtmlAttribute(asset.alt)}">` },
        { language: "CSS", code: `.media-image { background-image: url("${escapeCssString(asset.src)}"); }` }
      ];
    case "audio":
      return [
        { language: "HTML", code: `<audio controls src="${escapeHtmlAttribute(asset.src)}"></audio>` },
        { language: "JavaScript", code: `const audio = new Audio(${JSON.stringify(asset.src)});
void audio.play();` }
      ];
    case "video":
      return [
        { language: "HTML", code: `<video id="media-video" controls src="${escapeHtmlAttribute(asset.src)}"></video>` },
        { language: "JavaScript", code: "const video = document.querySelector('#media-video');\nvoid video?.play();" }
      ];
  }
};
var SnippetBlock = ({ language, code }) => /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)("div", { children: [
  /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("h3", { className: "mb-1 text-xs font-bold uppercase tracking-wide", children: language }),
  /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("pre", { className: "overflow-x-auto rounded bg-black/20 p-3 text-xs", children: /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("code", { children: code }) })
] });
var getAssetKey = (asset, index) => `${index}:${asset.kind}:${asset.name}:${asset.src}`;
var MediaPanel = ({ mediaAssets, themeMode }) => {
  const panelId = (0, import_react.useId)();
  const visibleAssets = mediaAssets.slice(0, 3);
  const [selectedAssetKey, setSelectedAssetKey] = (0, import_react.useState)(null);
  const [failedAssetKey, setFailedAssetKey] = (0, import_react.useState)(null);
  const selectedIndex = visibleAssets.findIndex((item, index) => getAssetKey(item, index) === selectedAssetKey);
  const effectiveSelectedIndex = selectedIndex >= 0 ? selectedIndex : 0;
  const asset = visibleAssets[effectiveSelectedIndex];
  if (!asset) {
    return /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("section", { className: `flex h-full items-center justify-center p-6 ${themeMode === "dark" ? "bg-[#1e1e1e] text-gray-300" : "bg-white text-gray-600"}`, children: /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("p", { className: "rounded-lg border border-dashed border-current/25 px-5 py-4 text-center text-sm", children: "No media assets supplied." }) });
  }
  const snippets = getSnippets(asset);
  const activeAssetKey = getAssetKey(asset, effectiveSelectedIndex);
  return /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)("section", { className: `h-full overflow-auto p-4 ${themeMode === "dark" ? "bg-[#1e1e1e] text-gray-100" : "bg-white text-gray-900"}`, children: [
    /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("div", { role: "tablist", "aria-label": "Media assets", className: "mb-4 flex gap-1 overflow-x-auto", children: visibleAssets.map((item, index) => /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)(
      "button",
      {
        id: `${panelId}-tab-${index}`,
        type: "button",
        role: "tab",
        "aria-selected": index === effectiveSelectedIndex,
        "aria-controls": `${panelId}-panel`,
        onClick: () => {
          setSelectedAssetKey(getAssetKey(item, index));
          setFailedAssetKey(null);
        },
        className: `shrink-0 rounded px-3 py-1.5 text-sm font-medium transition-colors ${index === effectiveSelectedIndex ? themeMode === "dark" ? "bg-white/10 text-blue-300" : "bg-blue-50 text-blue-700" : "opacity-60 hover:opacity-90"}`,
        children: [
          item.name,
          /* @__PURE__ */ (0, import_jsx_runtime2.jsx)(import_lucide_react.Lock, { "aria-hidden": "true", className: "ml-1 inline h-3 w-3" })
        ]
      },
      `${index}-${item.name}`
    )) }),
    mediaAssets.length > visibleAssets.length && /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("p", { className: "mb-4 text-xs opacity-70", children: "Only the first 3 assets are shown." }),
    /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)(
      "div",
      {
        id: `${panelId}-panel`,
        role: "tabpanel",
        "aria-labelledby": `${panelId}-tab-${effectiveSelectedIndex}`,
        children: [
          /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)("div", { className: `flex min-h-40 items-center justify-center rounded-lg border p-3 ${themeMode === "dark" ? "border-white/10 bg-black/20" : "border-gray-200 bg-gray-50"}`, children: [
            asset.kind === "image" && /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("img", { src: asset.src, alt: asset.alt, onError: () => setFailedAssetKey(activeAssetKey), className: "max-h-64 max-w-full rounded object-contain" }),
            asset.kind === "audio" && /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("audio", { src: asset.src, controls: true, preload: "metadata", "aria-label": `Audio preview: ${asset.name}`, onError: () => setFailedAssetKey(activeAssetKey), className: "w-full" }),
            asset.kind === "video" && /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("video", { src: asset.src, controls: true, preload: "metadata", "aria-label": `Video preview: ${asset.name}`, onError: () => setFailedAssetKey(activeAssetKey), className: "max-h-64 max-w-full rounded" })
          ] }),
          failedAssetKey === activeAssetKey && /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)("p", { role: "alert", className: "mt-3 text-sm text-red-500", children: [
            "Could not load ",
            asset.name,
            "."
          ] }),
          /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("div", { className: "mt-5 space-y-4", children: snippets.map((snippet) => /* @__PURE__ */ (0, import_jsx_runtime2.jsx)(SnippetBlock, { ...snippet }, snippet.language)) })
        ]
      }
    )
  ] });
};

// components/ApiServerPanel.tsx
var import_lucide_react2 = require("lucide-react");
var import_jsx_runtime3 = require("react/jsx-runtime");
var getRouteLabel = (route) => {
  if (!route.query) return route.path;
  const query = new URLSearchParams(Object.entries(route.query)).toString();
  return query ? `${route.path}?${query}` : route.path;
};
var ApiServerPanel = ({ mockApi, themeMode }) => {
  const routes = mockApi?.routes ?? [];
  const defaultDelayMs = mockApi?.defaultDelayMs ?? 1e3;
  const dark = themeMode === "dark";
  return /* @__PURE__ */ (0, import_jsx_runtime3.jsxs)(
    "section",
    {
      "aria-label": "Mock API server",
      className: `h-full overflow-auto p-4 ${dark ? "bg-[#181818] text-gray-200" : "bg-slate-50 text-slate-800"}`,
      children: [
        /* @__PURE__ */ (0, import_jsx_runtime3.jsxs)("div", { className: `mb-4 rounded-lg border p-3 ${dark ? "border-blue-400/30 bg-blue-400/10" : "border-blue-200 bg-blue-50"}`, children: [
          /* @__PURE__ */ (0, import_jsx_runtime3.jsxs)("div", { className: "flex items-center gap-2 text-sm font-semibold", children: [
            /* @__PURE__ */ (0, import_jsx_runtime3.jsx)(import_lucide_react2.CloudOff, { "aria-hidden": "true", size: 16 }),
            /* @__PURE__ */ (0, import_jsx_runtime3.jsx)("span", { children: "Mock API \u2014 no network request" })
          ] }),
          /* @__PURE__ */ (0, import_jsx_runtime3.jsx)("p", { className: "mt-1 text-xs opacity-70", children: "Use these relative routes with fetch(). Responses are simulated inside the sandbox." })
        ] }),
        routes.length === 0 ? /* @__PURE__ */ (0, import_jsx_runtime3.jsx)("p", { className: "text-sm opacity-60", children: "No mock API routes are configured for this activity." }) : /* @__PURE__ */ (0, import_jsx_runtime3.jsx)("div", { className: "space-y-3", children: routes.map((route, index) => {
          const delayMs = route.delayMs ?? defaultDelayMs;
          const status = route.networkError ? "Network error" : route.status ?? 200;
          return /* @__PURE__ */ (0, import_jsx_runtime3.jsxs)(
            "article",
            {
              className: `rounded-lg border p-3 ${dark ? "border-white/10 bg-white/[0.03]" : "border-slate-200 bg-white"}`,
              children: [
                /* @__PURE__ */ (0, import_jsx_runtime3.jsxs)("div", { className: "flex flex-wrap items-center gap-2", children: [
                  /* @__PURE__ */ (0, import_jsx_runtime3.jsx)("span", { className: "rounded bg-emerald-500/15 px-2 py-0.5 font-mono text-xs font-bold text-emerald-500", children: route.method }),
                  /* @__PURE__ */ (0, import_jsx_runtime3.jsx)("code", { className: "break-all text-sm font-semibold", children: getRouteLabel(route) })
                ] }),
                /* @__PURE__ */ (0, import_jsx_runtime3.jsxs)("dl", { className: "mt-2 flex flex-wrap gap-x-4 gap-y-1 text-xs opacity-70", children: [
                  /* @__PURE__ */ (0, import_jsx_runtime3.jsxs)("div", { children: [
                    /* @__PURE__ */ (0, import_jsx_runtime3.jsx)("dt", { className: "inline font-semibold", children: "Status: " }),
                    /* @__PURE__ */ (0, import_jsx_runtime3.jsx)("dd", { className: "inline", children: status })
                  ] }),
                  /* @__PURE__ */ (0, import_jsx_runtime3.jsxs)("div", { children: [
                    /* @__PURE__ */ (0, import_jsx_runtime3.jsx)("dt", { className: "inline font-semibold", children: "Delay: " }),
                    /* @__PURE__ */ (0, import_jsx_runtime3.jsxs)("dd", { className: "inline", children: [
                      delayMs,
                      " ms"
                    ] })
                  ] })
                ] }),
                route.requestHeaders !== void 0 && /* @__PURE__ */ (0, import_jsx_runtime3.jsxs)("div", { className: "mt-3", children: [
                  /* @__PURE__ */ (0, import_jsx_runtime3.jsx)("p", { className: "mb-1 text-xs font-semibold opacity-70", children: "Required request headers" }),
                  /* @__PURE__ */ (0, import_jsx_runtime3.jsx)("pre", { className: `overflow-auto rounded p-3 text-xs ${dark ? "bg-black/30" : "bg-slate-100"}`, children: JSON.stringify(route.requestHeaders, null, 2) })
                ] }),
                route.requestBody !== void 0 && /* @__PURE__ */ (0, import_jsx_runtime3.jsxs)("div", { className: "mt-3", children: [
                  /* @__PURE__ */ (0, import_jsx_runtime3.jsx)("p", { className: "mb-1 text-xs font-semibold opacity-70", children: "Required JSON request body" }),
                  /* @__PURE__ */ (0, import_jsx_runtime3.jsx)("pre", { className: `overflow-auto rounded p-3 text-xs ${dark ? "bg-black/30" : "bg-slate-100"}`, children: JSON.stringify(route.requestBody, null, 2) })
                ] }),
                route.networkError ? /* @__PURE__ */ (0, import_jsx_runtime3.jsx)("p", { className: "mt-3 font-mono text-xs text-red-400", children: route.errorMessage ?? "Simulated network error" }) : /* @__PURE__ */ (0, import_jsx_runtime3.jsxs)("div", { className: "mt-3", children: [
                  /* @__PURE__ */ (0, import_jsx_runtime3.jsx)("p", { className: "mb-1 text-xs font-semibold opacity-70", children: "Response JSON" }),
                  /* @__PURE__ */ (0, import_jsx_runtime3.jsx)("pre", { className: `overflow-auto rounded p-3 text-xs ${dark ? "bg-black/30" : "bg-slate-100"}`, children: JSON.stringify(route.body, null, 2) })
                ] })
              ]
            },
            `${route.method}-${getRouteLabel(route)}-${index}`
          );
        }) })
      ]
    }
  );
};

// runtime/mockApi.ts
var isMockApiEnabled = (mode, mockApi) => mode === "fetch" || mode === "html-js-fetch" || mode === "react-app" && mockApi !== void 0;

// components/OutputFrame.tsx
var import_react3 = require("react");

// runtime/templates/consoleValue.ts
var CONSOLE_VALUE_SOURCE = String.raw`
    var CS_CONSOLE_LIMITS = {
        props: 5,         // object properties in a one-line preview (Chrome)
        indexes: 100,     // array items in a one-line preview (Chrome)
        entries: 5,       // Map/Set entries in a one-line preview (Chrome)
        previewString: 100,
        treeString: 10000,
        inlineText: 80,   // an element whose only child is short text prints inline
        depth: 6,         // tree levels below the logged value
        nodes: 2000,      // tree nodes per console call
        accessors: 200    // prototype accessors read per object
    };
    var CS_ELLIPSIS = '…';
    var CS_ESCAPES = { '\b': '\\b', '\f': '\\f', '\n': '\\n', '\r': '\\r', '\t': '\\t', '\v': '\\v', "'": "\\'", '\\': '\\\\' };

    function csSeg(kind, text) { return { kind: kind, text: text }; }
    function csSegText(segs) {
        var text = '';
        for (var i = 0; i < segs.length; i++) text += segs[i].text;
        return text;
    }
    function csTrimEnd(text, max) {
        return text.length <= max ? text : text.slice(0, max - 1) + CS_ELLIPSIS;
    }

    // Chrome's formatAsJSLiteral: single quotes unless the text has one.
    function csJsLiteral(text) {
        var quote = "'";
        var pattern = /[\\\x00-\x1f\x7f-\x9f]|<(?:!--|\/?script)/gi;
        if (text.indexOf("'") !== -1) {
            if (text.indexOf('"') === -1) quote = '"';
            else if (text.indexOf('\x60') === -1 && text.indexOf('$' + '{') === -1) quote = '\x60';
            else pattern = /['\\\x00-\x1f\x7f-\x9f]|<(?:!--|\/?script)/gi;
        }
        return quote + text.replace(pattern, function (match) {
            if (match.charAt(0) === '<') return '\\x3C' + match.slice(1);
            if (CS_ESCAPES[match]) return CS_ESCAPES[match];
            var code = match.charCodeAt(0).toString(16);
            return '\\x' + (code.length < 2 ? '0' + code : code);
        }) + quote;
    }

    function csSymbolText(symbol) {
        try { return symbol.toString(); } catch (e) { return 'Symbol()'; }
    }

    function csPrimitiveSegs(value, style) {
        if (value === null) return [csSeg('null', 'null')];
        var type = typeof value;
        if (type === 'string') {
            if (style === 'top') return [csSeg('text', value)];
            if (style === 'tree') return [csSeg('string', JSON.stringify(csTrimEnd(value, CS_CONSOLE_LIMITS.treeString)))];
            return [csSeg('string', csJsLiteral(csTrimEnd(value, CS_CONSOLE_LIMITS.previewString)))];
        }
        if (type === 'number') return [csSeg('number', Object.is(value, -0) ? '-0' : String(value))];
        if (type === 'bigint') return [csSeg('bigint', String(value) + 'n')];
        if (type === 'boolean') return [csSeg('boolean', String(value))];
        if (type === 'undefined') return [csSeg('undefined', 'undefined')];
        if (type === 'symbol') return [csSeg('symbol', csSymbolText(value))];
        return null;
    }

    function csTag(value) {
        try { return Object.prototype.toString.call(value).slice(8, -1); } catch (e) { return 'Object'; }
    }

    function csClassName(value) {
        try {
            var proto = Object.getPrototypeOf(value);
            if (!proto) return 'Object';
            var ctor = Object.getOwnPropertyDescriptor(proto, 'constructor');
            var name = ctor && typeof ctor.value === 'function' ? ctor.value.name : '';
            return typeof name === 'string' && name ? name : 'Object';
        } catch (e) { return 'Object'; }
    }

    function csIsNode(value) {
        try {
            return typeof value.nodeType === 'number' && typeof value.nodeName === 'string'
                && typeof value.cloneNode === 'function';
        } catch (e) { return false; }
    }

    function csKindOf(value) {
        if (typeof value === 'function') return 'function';
        if (Array.isArray(value)) return 'array';
        var tag = csTag(value);
        if (tag === 'Error' || tag === 'DOMException' || value instanceof Error) return 'error';
        if (tag === 'Map') return 'map';
        if (tag === 'Set') return 'set';
        if (tag === 'Date') return 'date';
        if (tag === 'RegExp') return 'regexp';
        if (tag === 'Promise') return 'promise';
        if (csIsNode(value)) return 'node';
        if (tag === 'NodeList' || tag === 'HTMLCollection' || tag === 'Arguments' || /Array$/.test(tag)) {
            try { if (typeof value.length === 'number') return 'array'; } catch (e) {}
        }
        return 'object';
    }

    function csErrorText(error) {
        try { return String(error.name) + ': ' + String(error.message); } catch (e) { return 'Error'; }
    }

    // Chrome's function description: prefix ("ƒ", "async ƒ", "class"), the
    // source body, and an abbreviation like "ƒ greet(name)".
    function csFunctionInfo(fn, defaultName) {
        var text;
        try { text = Function.prototype.toString.call(fn); } catch (e) { text = 'function () { [native code] }'; }
        text = text.replace(/^function [gs]et /, 'function ').replace(/^function [gs]et\(/, 'function(').replace(/^[gs]et /, '');
        defaultName = defaultName || '';
        var nameAndArgs = function (body) {
            var start = body.indexOf('(');
            var end = body.match(/\)\s*{/);
            if (start !== -1 && end && end.index > start) {
                return (body.slice(0, start).trim() || defaultName) + body.slice(start, end.index + 1);
            }
            return defaultName + '()';
        };
        var asyncMatch = text.match(/^(async\s+function)/);
        if (text.indexOf('class ') === 0 || text.indexOf('class{') === 0) {
            var classBody = text.slice(5);
            var className = /^[^{\s]+/.exec(classBody.trim());
            return { prefix: 'class', body: classBody, abbreviation: className ? className[0] : defaultName };
        }
        if (asyncMatch) {
            var asyncBody = text.slice(asyncMatch[1].length);
            return { prefix: 'async ƒ', body: asyncBody, abbreviation: nameAndArgs(asyncBody) };
        }
        if (text.indexOf('function*') === 0) {
            var genBody = text.slice(9);
            return { prefix: 'ƒ*', body: genBody, abbreviation: nameAndArgs(genBody) };
        }
        if (text.indexOf('function') === 0) {
            var body = text.slice(8);
            return { prefix: 'ƒ', body: body, abbreviation: nameAndArgs(body) };
        }
        var arrow = text.indexOf('=>');
        if (arrow > 0) {
            var abbreviation = text;
            if (defaultName) abbreviation = defaultName + '()';
            else if (text.length > 60) abbreviation = text.slice(0, arrow + 2) + ' {' + CS_ELLIPSIS + '}';
            return { prefix: '', body: text, abbreviation: abbreviation };
        }
        return { prefix: 'ƒ', body: text, abbreviation: nameAndArgs(text) };
    }

    function csFunctionSegs(fn, full, defaultName) {
        var info = csFunctionInfo(fn, defaultName);
        var rest = full ? info.body.replace(/^\s+/, '') : info.abbreviation;
        if (!info.prefix) return [csSeg('function', rest)];
        return [csSeg('fnprefix', info.prefix), csSeg('function', ' ' + rest)];
    }

    function csNodeTitle(node) {
        try {
            if (node.nodeType === 9) return '#document';
            if (node.nodeType === 11) return '#document-fragment';
            if (node.nodeType === 3) return '"' + String(node.nodeValue) + '"';
            if (node.nodeType !== 1) return String(node.nodeName).toLowerCase();
            var title = String(node.localName || node.nodeName).toLowerCase();
            if (node.id) title += '#' + node.id;
            var classes = typeof node.getAttribute === 'function' ? node.getAttribute('class') : '';
            if (classes && classes.trim()) title += '.' + classes.trim().split(/\s+/).join('.');
            return title;
        } catch (e) { return 'node'; }
    }

    // Start and end tags taken from the element's own outerHTML.
    function csElementTags(element) {
        var outer = String(element.outerHTML);
        var inner = String(element.innerHTML);
        var name = String(element.localName || element.nodeName).toLowerCase();
        var end = '<' + '/' + name + '>';
        var hasEnd = outer.slice(-end.length).toLowerCase() === end;
        var startLength = outer.length - inner.length - (hasEnd ? end.length : 0);
        return {
            outer: outer,
            start: outer.slice(0, Math.max(startLength, 0)),
            end: hasEnd ? outer.slice(-end.length) : ''
        };
    }

    function csElementInline(element) {
        var children = element.childNodes;
        if (!children || children.length === 0) return true;
        return children.length === 1 && children[0].nodeType === 3
            && String(children[0].nodeValue).length <= CS_CONSOLE_LIMITS.inlineText;
    }

    // Short description of a value nested inside a preview: Array(2), {…}, 'Ash'.
    function csNestedSegs(value) {
        var primitive = csPrimitiveSegs(value, 'preview');
        if (primitive) return primitive;
        var kind = csKindOf(value);
        if (kind === 'function') return [csSeg('function', 'ƒ')];
        if (kind === 'array') {
            var name = Array.isArray(value) ? 'Array' : csClassName(value);
            return [csSeg('subtle', name + '(' + value.length + ')')];
        }
        if (kind === 'map' || kind === 'set') return [csSeg('subtle', (kind === 'map' ? 'Map' : 'Set') + '(' + value.size + ')')];
        if (kind === 'error') return [csSeg('text', csErrorText(value))];
        if (kind === 'node') return [csSeg('node', csNodeTitle(value))];
        if (kind === 'date') return [csSeg('text', String(value))];
        if (kind === 'regexp') return [csSeg('regexp', String(value))];
        if (kind === 'promise') return [csSeg('subtle', 'Promise')];
        var className = csClassName(value);
        return [csSeg('subtle', className === 'Object' ? '{' + CS_ELLIPSIS + '}' : className)];
    }

    function csKeyName(key) {
        if (typeof key === 'symbol') return '[' + csSymbolText(key) + ']';
        return /^\s|\s$|^$|\n/.test(key) ? '"' + key.replace(/\n/g, '↵') + '"' : key;
    }

    function csIsIndex(key, length) {
        if (typeof key !== 'string') return false;
        var index = Number(key) >>> 0;
        return String(index) === key && index < length;
    }

    function csDescriptor(value, key) {
        try { return Object.getOwnPropertyDescriptor(value, key); } catch (e) { return undefined; }
    }

    function csOwnKeys(value) {
        try { return Reflect.ownKeys(value); } catch (e) { return []; }
    }

    function csIsNativeFunction(fn) {
        try { return typeof fn === 'function' && /\{\s*\[native code\]\s*\}\s*$/.test(Function.prototype.toString.call(fn)); } catch (e) { return false; }
    }

    function csIsWindow(value) {
        try { return csTag(value) === 'Window' || (value.window === value && value.self === value); } catch (e) { return false; }
    }

    // A plain object's properties as Chrome lists them: own properties first,
    // then accessors from the prototype chain (nearest first, stopping before
    // Object.prototype). Native getters, like Response.status or
    // Event.isTrusted, are read; user-defined getters never run.
    // Each row: { key, enumerable, state: 'value' | 'getter', value }.
    function csObjectRows(value, withPrototypes) {
        var rows = [];
        var seen = new Set();
        var addAccessor = function (key, desc, enumerable) {
            if (csIsNativeFunction(desc.get)) {
                try {
                    rows.push({ key: key, enumerable: enumerable, state: 'value', value: desc.get.call(value) });
                    return;
                } catch (e) { /* a throwing getter shows (...) */ }
            }
            rows.push({ key: key, enumerable: enumerable, state: 'getter' });
        };
        var keys = csOwnKeys(value);
        for (var i = 0; i < keys.length; i++) {
            var desc = csDescriptor(value, keys[i]);
            if (!desc) continue;
            seen.add(keys[i]);
            if ('value' in desc) rows.push({ key: keys[i], enumerable: desc.enumerable, state: 'value', value: desc.value });
            else if (desc.get) addAccessor(keys[i], desc, desc.enumerable || csIsNativeFunction(desc.get));
            else rows.push({ key: keys[i], enumerable: desc.enumerable, state: 'getter' });
        }
        if (!withPrototypes) return rows;
        var proto;
        try { proto = Object.getPrototypeOf(value); } catch (e) { proto = null; }
        var read = 0;
        while (proto && proto !== Object.prototype && read < CS_CONSOLE_LIMITS.accessors) {
            var protoKeys = csOwnKeys(proto);
            for (var j = 0; j < protoKeys.length && read < CS_CONSOLE_LIMITS.accessors; j++) {
                var key = protoKeys[j];
                if (key === 'constructor' || typeof key === 'symbol' || seen.has(key)) continue;
                var protoDesc = csDescriptor(proto, key);
                if (!protoDesc || !protoDesc.get) continue;
                seen.add(key);
                read++;
                addAccessor(key, protoDesc, true);
            }
            try { proto = Object.getPrototypeOf(proto); } catch (e) { proto = null; }
        }
        return rows;
    }

    function csPushItem(segs, count) { if (count > 0) segs.push(csSeg('text', ', ')); }

    // Chrome's one-line preview of an object, array, Map, Set, or element.
    function csPreviewSegs(value) {
        var kind = csKindOf(value);
        var segs = [];
        var count = 0;
        var overflow = false;
        if (kind === 'function') return csFunctionSegs(value, true);
        if (kind === 'error' || kind === 'date' || kind === 'regexp') return csNestedSegs(value);
        if (kind === 'promise') {
            return [csSeg('text', 'Promise '), csSeg('text', '{'), csSeg('subtle', '<pending>'), csSeg('text', '}')];
        }
        if (kind === 'node') {
            if (value.nodeType !== 1) return [csSeg('node', csNodeTitle(value))];
            var tags = csElementTags(value);
            if (csElementInline(value)) return [csSeg('node', tags.outer)];
            return [csSeg('node', tags.start), csSeg('subtle', CS_ELLIPSIS), csSeg('node', tags.end)];
        }
        if (kind === 'array') {
            var length = value.length;
            var arrayName = Array.isArray(value) ? 'Array' : csClassName(value);
            var lengthText = length > 1 ? '(' + length + ')' : '';
            var description = arrayName === 'Array' ? lengthText : arrayName + lengthText;
            if (description) segs.push(csSeg('subtle', description + ' '));
            segs.push(csSeg('text', '['));
            var keys = csOwnKeys(value);
            var indexes = [];
            var others = [];
            for (var i = 0; i < keys.length; i++) {
                if (csIsIndex(keys[i], length)) indexes.push(Number(keys[i]));
                else if (keys[i] !== 'length') {
                    var otherDesc = csDescriptor(value, keys[i]);
                    if (otherDesc && otherDesc.enumerable) others.push(keys[i]);
                }
            }
            indexes.sort(function (a, b) { return a - b; });
            overflow = indexes.length > CS_CONSOLE_LIMITS.indexes || others.length > CS_CONSOLE_LIMITS.props;
            var shown = indexes.slice(0, CS_CONSOLE_LIMITS.indexes);
            var gap = function (n) { return csSeg('undefined', n === 1 ? 'empty' : 'empty × ' + n); };
            var previous = -1;
            for (var j = 0; j < shown.length; j++) {
                var index = shown[j];
                if (!overflow && index - previous > 1) { csPushItem(segs, count++); segs.push(gap(index - previous - 1)); }
                csPushItem(segs, count++);
                if (overflow && index !== j) segs.push(csSeg('subtle', index + ': '));
                var itemDesc = csDescriptor(value, String(index));
                if (itemDesc && !('value' in itemDesc)) segs.push(csSeg('subtle', '(...)'));
                else Array.prototype.push.apply(segs, csNestedSegs(itemDesc ? itemDesc.value : value[index]));
                previous = index;
            }
            if (!overflow && length - previous > 1 && length - previous - 1 > 0) { csPushItem(segs, count++); segs.push(gap(length - previous - 1)); }
            var otherShown = others.slice(0, CS_CONSOLE_LIMITS.props);
            for (var k = 0; k < otherShown.length; k++) {
                var od = csDescriptor(value, otherShown[k]);
                if (od && !('value' in od)) continue;
                csPushItem(segs, count++);
                segs.push(csSeg('subtle', csKeyName(otherShown[k])), csSeg('text', ': '));
                Array.prototype.push.apply(segs, csNestedSegs(od ? od.value : undefined));
            }
            if (overflow) segs.push(csSeg('text', count > 0 ? ', ' + CS_ELLIPSIS : CS_ELLIPSIS));
            segs.push(csSeg('text', ']'));
            return segs;
        }
        if (kind === 'map' || kind === 'set') {
            segs.push(csSeg('subtle', (kind === 'map' ? 'Map' : 'Set') + '(' + value.size + ') '), csSeg('text', '{'));
            var entries = kind === 'map' ? Map.prototype.entries.call(value) : Set.prototype.values.call(value);
            for (var step = entries.next(); !step.done; step = entries.next()) {
                if (count >= CS_CONSOLE_LIMITS.entries) { overflow = true; break; }
                csPushItem(segs, count++);
                if (kind === 'map') {
                    Array.prototype.push.apply(segs, csNestedSegs(step.value[0]));
                    segs.push(csSeg('text', ' => '));
                    Array.prototype.push.apply(segs, csNestedSegs(step.value[1]));
                } else {
                    Array.prototype.push.apply(segs, csNestedSegs(step.value));
                }
            }
            if (overflow) segs.push(csSeg('text', ', ' + CS_ELLIPSIS));
            segs.push(csSeg('text', '}'));
            return segs;
        }
        if (csIsWindow(value)) return [csSeg('subtle', 'Window')];
        var className = csClassName(value);
        if (className !== 'Object') segs.push(csSeg('subtle', className + ' '));
        segs.push(csSeg('text', '{'));
        var objectRows = csObjectRows(value, true);
        var picked = [];
        for (var m = 0; m < objectRows.length; m++) {
            var objectRow = objectRows[m];
            // Chrome leaves user getters out of the preview; the tree shows (...).
            if (!objectRow.enumerable || objectRow.state !== 'value') continue;
            if (picked.length >= CS_CONSOLE_LIMITS.props) { overflow = true; break; }
            picked.push({ key: objectRow.key, value: objectRow.value });
        }
        // Chrome lists functions after other properties.
        var ordered = picked.filter(function (p) { return typeof p.value !== 'function'; })
            .concat(picked.filter(function (p) { return typeof p.value === 'function'; }));
        for (var n = 0; n < ordered.length; n++) {
            csPushItem(segs, count++);
            segs.push(csSeg('subtle', csKeyName(ordered[n].key)), csSeg('text', ': '));
            Array.prototype.push.apply(segs, csNestedSegs(ordered[n].value));
        }
        if (overflow) segs.push(csSeg('text', count > 0 ? ', ' + CS_ELLIPSIS : CS_ELLIPSIS));
        segs.push(csSeg('text', '}'));
        return segs;
    }

    // Chrome's natural order, with names starting "_" last.
    function csCompareNames(a, b) {
        if (a.charAt(0) === '_' && b.charAt(0) !== '_') return 1;
        if (b.charAt(0) === '_' && a.charAt(0) !== '_') return -1;
        var chunk = /(\d+|\D+)/g;
        var ca = a.match(chunk) || [];
        var cb = b.match(chunk) || [];
        for (var i = 0; i < Math.min(ca.length, cb.length); i++) {
            if (ca[i] === cb[i]) continue;
            var na = /^\d/.test(ca[i]);
            var nb = /^\d/.test(cb[i]);
            if (na && nb && Number(ca[i]) !== Number(cb[i])) return Number(ca[i]) - Number(cb[i]);
            return ca[i] < cb[i] ? -1 : 1;
        }
        return ca.length - cb.length;
    }

    function csChildValue(value, ctx, depth, name) {
        var primitive = csPrimitiveSegs(value, 'tree');
        if (primitive) return { preview: primitive };
        var kind = csKindOf(value);
        if (kind === 'function') return { preview: csFunctionSegs(value, false, name) };
        // A node held in a property reads as Chrome's title (input#tickets).
        if (kind === 'node' && name !== undefined) return { preview: [csSeg('node', csNodeTitle(value))] };
        return csValueNode(value, ctx, depth);
    }

    // Reserve a tree node before building it, so the per-call budget counts
    // exactly what reaches the host.
    function csReserve(node, ctx) {
        if (ctx.nodes >= CS_CONSOLE_LIMITS.nodes) { node.truncated = true; return false; }
        ctx.nodes++;
        return true;
    }

    function csPropertyChildren(value, node, ctx, depth) {
        var isArray = csKindOf(value) === 'array';
        var rows = csObjectRows(value, !isArray);
        rows.sort(function (a, b) {
            if (a.enumerable !== b.enumerable) return a.enumerable ? -1 : 1;
            var sa = typeof a.key === 'symbol';
            var sb = typeof b.key === 'symbol';
            if (sa !== sb) return sa ? 1 : -1;
            if (sa) return 0;
            return csCompareNames(a.key, b.key);
        });
        for (var j = 0; j < rows.length; j++) {
            var row = rows[j];
            if (!csReserve(node, ctx)) return;
            var label = typeof row.key === 'symbol' ? '[' + csSymbolText(row.key) + ']' : csKeyName(row.key);
            var child = { name: label, value: null };
            if (!row.enumerable) child.subtle = true;
            if (row.state === 'value') {
                child.value = csChildValue(row.value, ctx, depth + 1, typeof row.key === 'string' && !isArray ? row.key : undefined);
            } else {
                child.value = { preview: [csSeg('subtle', '(...)')] };
            }
            node.children.push(child);
        }
    }

    function csEntriesChild(value, kind, ctx, depth) {
        var entriesNode = { preview: [], children: [] };
        var iterator = kind === 'map' ? Map.prototype.entries.call(value) : Set.prototype.values.call(value);
        var index = 0;
        for (var step = iterator.next(); !step.done; step = iterator.next()) {
            if (!csReserve(entriesNode, ctx)) break;
            var entryValue;
            if (kind === 'map') {
                var key = step.value[0];
                var mapped = step.value[1];
                entryValue = {
                    preview: [csSeg('text', '{')].concat(csNestedSegs(key), [csSeg('text', ' => ')], csNestedSegs(mapped), [csSeg('text', '}')]),
                    children: []
                };
                if (csReserve(entryValue, ctx)) entryValue.children.push({ name: 'key', value: csChildValue(key, ctx, depth + 3) });
                if (csReserve(entryValue, ctx)) entryValue.children.push({ name: 'value', value: csChildValue(mapped, ctx, depth + 3) });
            } else {
                entryValue = csChildValue(step.value, ctx, depth + 2);
            }
            entriesNode.children.push({ name: String(index++), value: entryValue });
        }
        return entriesNode;
    }

    function csNodeChildren(value, node, ctx, depth) {
        var children = value.childNodes || [];
        for (var i = 0; i < children.length; i++) {
            var childNode = children[i];
            if (childNode.nodeType === 3 && !String(childNode.nodeValue).trim()) continue;
            if (!csReserve(node, ctx)) return;
            var child;
            if (childNode.nodeType === 3) {
                var text = String(childNode.nodeValue);
                child = { value: { preview: [csSeg('text', '"' + text.trim().replace(/\s+/g, ' ') + '"')] } };
            } else if (childNode.nodeType === 8) {
                child = { value: { preview: [csSeg('subtle', '<' + '!--' + String(childNode.nodeValue) + '--' + '>')] } };
            } else if (childNode.nodeType === 10) {
                child = { value: { preview: [csSeg('node', '<' + '!DOCTYPE ' + String(childNode.nodeName) + '>')] } };
            } else {
                child = { value: csValueNode(childNode, ctx, depth + 1) };
            }
            node.children.push(child);
        }
    }

    function csExpandable(value, kind) {
        if (kind === 'object') return !csIsWindow(value);
        if (kind === 'array' || kind === 'map' || kind === 'set') return true;
        if (kind === 'node') {
            try {
                if (value.nodeType === 1) return !csElementInline(value);
                return !!(value.childNodes && value.childNodes.length);
            } catch (e) { return false; }
        }
        return false;
    }

    // One object in the tree: its preview plus one child row per property.
    function csValueNode(value, ctx, depth) {
        var kind = csKindOf(value);
        var node = { preview: csPreviewSegs(value) };
        if (!csExpandable(value, kind)) return node;
        if (ctx.stack.indexOf(value) !== -1) {
            node.preview = node.preview.concat([csSeg('subtle', ' [circular]')]);
            return node;
        }
        node.children = [];
        if (kind === 'node' && value.nodeType === 1) {
            var tags = csElementTags(value);
            node.open = [csSeg('node', tags.start)];
            if (tags.end) node.close = [csSeg('node', tags.end)];
        }
        if (depth >= CS_CONSOLE_LIMITS.depth) { node.truncated = true; return node; }
        ctx.stack.push(value);
        try {
            if (kind === 'node') csNodeChildren(value, node, ctx, depth);
            else if (kind === 'map' || kind === 'set') {
                if (csReserve(node, ctx)) node.children.push({ name: '[[Entries]]', subtle: true, value: csEntriesChild(value, kind, ctx, depth) });
                if (csReserve(node, ctx)) node.children.push({ name: 'size', subtle: true, value: { preview: [csSeg('number', String(value.size))] } });
            } else csPropertyChildren(value, node, ctx, depth);
        } finally {
            ctx.stack.pop();
        }
        if (!node.children.length && !node.truncated) delete node.children;
        return node;
    }

    function csSafeString(value) {
        try { return String(value); } catch (e) { return Object.prototype.toString.call(value); }
    }

    // One part per console argument: { kind, text, value? } (issue #29 follow-up).
    function describeRuntimeValue(value, ctx) {
        if (!ctx || typeof ctx !== 'object') ctx = { nodes: 0, stack: [] };
        try {
            var primitive = csPrimitiveSegs(value, 'top');
            if (primitive) {
                var primitiveKind = value === null ? 'null' : typeof value;
                return { kind: primitiveKind, text: csSegText(primitive) };
            }
            var kind = csKindOf(value);
            if (kind === 'error') return { kind: 'error', text: csErrorText(value) };
            if (kind === 'function') {
                var fnSegs = csFunctionSegs(value, true);
                return { kind: 'function', text: csSegText(fnSegs), value: { preview: fnSegs } };
            }
            var node = csValueNode(value, ctx, 0);
            return { kind: 'object', text: csSegText(node.preview), value: node };
        } catch (e) {
            return { kind: 'object', text: csSafeString(value) };
        }
    }

    // The console hook's message body: Chrome's one-line text and the parts.
    function describeConsoleArgs(args) {
        var ctx = { nodes: 0, stack: [] };
        var parts = [];
        for (var i = 0; i < args.length; i++) parts.push(describeRuntimeValue(args[i], ctx));
        return { payload: parts.map(function (part) { return part.text; }).join(' '), parts: parts };
    }
`;

// runtime/templates/common.ts
var BASE_STYLES = `
    html, body {
        height: 100%;
        margin: 0;
        padding: 0;
        overflow: hidden;
    }

    body { 
        font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, Helvetica, Arial, sans-serif;
        color: #333;
        background: #fff;
        transition: background-color 0.3s, color 0.3s;
        display: flex;
        flex-direction: column;
    }
    
    body.dark { background: #1a1a1a; color: #ddd; }
    
    #root {
        flex: 1;
        overflow: auto;
        padding: 1rem;
        position: relative;
        width: 100%;
        box-sizing: border-box;
        display: flex;
        flex-direction: column;
        align-items: center;
    }
    
    #root > * {
        max-width: 100%;
        flex-shrink: 0;
    }

    canvas {
        display: block;
        margin-bottom: 1rem;
        box-shadow: 0 4px 6px -1px rgba(0, 0, 0, 0.1);
        border-radius: 4px;
    }
`;
var FORMAT_RUNTIME_VALUE_SOURCE = `
    function formatRuntimeValue(value) {
        if (
            value !== null
            && typeof value === 'object'
            && typeof value.name === 'string'
            && typeof value.message === 'string'
        ) {
            return value.name + ': ' + value.message;
        }
        if (typeof value === 'object' && value !== null) {
            try { return JSON.stringify(value, null, 2); } catch (e) { return String(value); }
        }
        return String(value);
    }
${CONSOLE_VALUE_SOURCE}
`;
var KERNEL_SCRIPTS = `
    // --- Console & Module System ---
    window.messagePort = null;
    window.__MODULE_REGISTRY__ = {};

    window.require = function(module) {
        if (window.__MODULE_REGISTRY__[module]) return window.__MODULE_REGISTRY__[module];
        if (module === 'react') return window.React;
        if (module === 'react-dom' || module === 'react-dom/client') return window.ReactDOM;
        throw new Error('Module not found: ' + module);
    };

    function sendPayload(type, payload, parts) {
        const message = { type, payload };
        if (Array.isArray(parts)) message.parts = parts;
        if (window.messagePort) window.messagePort.postMessage(message);
        else window.parent.postMessage(message, '*');
    }

    ${FORMAT_RUNTIME_VALUE_SOURCE}
    // Intercept standard logs
    ['log', 'error', 'warn', 'info'].forEach(method => {
        const original = console[method];
        console[method] = function(...args) {
            original.apply(console, args);
            const described = describeConsoleArgs(args);
            sendPayload(
                method === 'error' ? 'RUNTIME_ERROR' : (method === 'warn' ? 'CONSOLE_WARN' : 'CONSOLE_LOG'),
                described.payload,
                described.parts
            );
        };
    });

    console.log("[Kernel] Sandbox started. Initializing environment...");

    window.onerror = (msg, src, line, column, error) => {
        const content = error
            ? formatRuntimeValue(error)
            : 'Error: ' + String(msg) + ' (Line ' + line + ', Column ' + column + ')';
        sendPayload('RUNTIME_ERROR', content);
    };

    window.addEventListener('unhandledrejection', (event) => {
        sendPayload('RUNTIME_ERROR', formatRuntimeValue(event.reason));
    });

    window.addEventListener('message', (event) => {
        if (event.source !== window.parent) return;
        const { type, code, mode, payload, executionId } = event.data;
        if (type === 'INIT_PORT' && event.ports[0]) {
            console.log("[Kernel] Received INIT_PORT. Establishing MessageChannel.");
            window.messagePort = event.ports[0];
            window.messagePort.postMessage({ type: 'READY_SIGNAL' });
            if (typeof window.__ON_PORT_READY__ === 'function') window.__ON_PORT_READY__();
            if (window.__SERVER_READY__) {
                console.log("[Kernel] Server already ready, resending SERVER_READY signal via Port.");
                window.messagePort.postMessage({ type: 'SERVER_READY' });
            }
        }
        if (type === 'THEME') document.body.className = mode === 'dark' ? 'dark' : '';
        // Optional per-mode control hooks (only python defines them today).
        if (type === 'STOP' && typeof window.__STOP_MODE__ === 'function') window.__STOP_MODE__();
        if (type === 'RETRY' && typeof window.__RETRY_MODE__ === 'function') window.__RETRY_MODE__();
        if (type === 'ASSETS' && typeof window.__ASSETS_MODE__ === 'function') window.__ASSETS_MODE__(payload);
        if (type === 'EXECUTE' && window.__RUN_MODE__) {
            const root = document.getElementById('root');
            const placeholder = document.getElementById('placeholder');
            if (placeholder) placeholder.style.display = 'none';
            let execution;
            try {
                execution = window.__RUN_MODE__(code, root, payload || {});
            } catch (error) {
                console.error(error);
                sendPayload('EXECUTION_COMPLETE', { executionId });
                return;
            }
            Promise.resolve(execution)
                .catch((error) => console.error(error))
                .then(() => sendPayload('EXECUTION_COMPLETE', { executionId }));
        }
    });
`;
var BASE_HTML_WRAPPER = (recipe) => `
<!DOCTYPE html>
<html>
<head>
    <meta charset="UTF-8">
    ${recipe.contentSecurityPolicy ? `<meta http-equiv="Content-Security-Policy" content="${recipe.contentSecurityPolicy}">` : ""}
    <style>${BASE_STYLES} ${recipe.styles || ""}</style>
    ${(recipe.cdns || []).join("\n")}
</head>
<body>
    <div id="root">
        ${recipe.showPlaceholder !== false ? '<p id="placeholder" style="color: #888; font-style: italic;">Output will appear here...</p>' : ""}
    </div>
    <script>
        ${KERNEL_SCRIPTS}
        ${recipe.mocks || ""}
        ${recipe.logic}
    </script>
</body>
</html>
`;

// runtime/templates/express.ts
var EXPRESS_MOCK_SETUP = `
    // --- Mock Express & Response Objects ---

    class MockResponse {
        constructor(resolve) {
            this.resolve = resolve;
            this.statusCode = 200;
        }

        status(code) {
            this.statusCode = code;
            return this;
        }

        json(data) {
            this.resolve({
                status: this.statusCode,
                data: data,
                headers: { 'Content-Type': 'application/json' }
            });
        }

        send(data) {
             this.resolve({
                status: this.statusCode,
                data: data,
                headers: { 'Content-Type': 'text/html' }
            });
        }
    }

    class MockApp {
        constructor() {
            this.routes = { GET: {} };
        }

        get(path, handler) {
            const regexPath = path.replace(/:[^/]+/g, '([^/]+)');
            this.routes.GET[regexPath] = { originalPath: path, handler };
        }

        listen(port, cb) {
            if (cb) cb();
            
            // Signal ready via port if available, else global window.parent fallback
            const readyMsg = { type: 'SERVER_READY' };
            if (window.messagePort) {
                window.messagePort.postMessage(readyMsg);
            } else {
                window.parent.postMessage(readyMsg, '*');
                // Flag for async port initialization in common.ts interceptor
                window.serverReadySignal = true;
            }
        }

        async _handleRequest(method, url) {
            // Parse URL to separate path and query
            // We use a dummy base because 'url' is just the path+query like '/users?id=1'
            const urlObj = new URL(url, "http://localhost");
            const pathname = urlObj.pathname;
            const searchParams = urlObj.searchParams;
            
            // Convert searchParams to a plain object
            const query = {};
            for (const [key, value] of searchParams) {
                query[key] = value;
            }

            console.log(\`Incoming Request: \${method} \${url}\`);
            
            const methodRoutes = this.routes[method] || {};
            
            for (const routeRegex in methodRoutes) {
                // Match against pathname, NOT full url (which might contain query strings)
                const match = new RegExp(\`^\${routeRegex}$\`).exec(pathname);
                if (match) {
                    const { handler } = methodRoutes[routeRegex];
                    
                    const params = {};
                    const originalPath = methodRoutes[routeRegex].originalPath;
                    const paramKeys = (originalPath.match(/:([^/]+)/g) || []).map(k => k.substring(1));
                    
                    if (paramKeys.length && match.length > 1) {
                       paramKeys.forEach((key, index) => {
                           params[key] = match[index + 1];
                       });
                    }

                    const req = { 
                        method, 
                        url, 
                        path: pathname,
                        params, 
                        query 
                    };

                    return new Promise(resolve => {
                        const res = new MockResponse(resolve);
                        try {
                            const out = handler(req, res);
                            if (out && typeof out.catch === 'function') {
                                out.catch(e => {
                                    const message = e && e.message ? e.message : String(e);
                                    console.warn(message);
                                    resolve({ status: 500, data: { error: message } });
                                });
                            }
                        } catch (e) {
                            const message = e && e.message ? e.message : String(e);
                            console.warn(message);
                            resolve({ status: 500, data: { error: message } });
                        }
                    });
                }
            }

            return { status: 404, data: { error: \`Cannot \${method} \${pathname}\` } };
        }
    }

    const appInstance = new MockApp();
    window.express = function() { return appInstance; };
    window.appInstance = appInstance;

    // Logic to handle requests coming from the parent
    const requestHandler = async (event) => {
        if (event.data && event.data.type === 'SIMULATE_REQUEST') {
            const { method, url } = event.data.payload;
            try {
                const response = await appInstance._handleRequest(method, url);
                const completeMsg = { type: 'REQUEST_COMPLETE', payload: response };
                
                if (window.messagePort) {
                    window.messagePort.postMessage(completeMsg);
                } else {
                    window.parent.postMessage(completeMsg, '*');
                }
            } catch (err) {
                console.error("[Express Mock] Simulation error:", err);
                sendPayload('RUNTIME_ERROR', err.message);
            }
        }
    };

    // Listen on the main window for initial requests (fallback)
    window.addEventListener('message', (event) => {
        if (event.source !== window.parent) return;
        requestHandler(event);
    });
    
    // Also attach to the message port once it arrives for high-performance communication
    const checkPortInterval = setInterval(() => {
        if (window.messagePort) {
            window.messagePort.addEventListener('message', requestHandler);
            window.messagePort.start();
            clearInterval(checkPortInterval);
        }
    }, 50);
`;

// runtime/templates/hono.ts
var HONO_MOCK_SETUP = `
    // 1. Define Server Starter globally so it is always available
    window.__startHonoServer = function(app) {
        // Debounce: if this exact instance is already running, skip
        if (window.appInstance === app && window.__SERVER_READY__) {
            return;
        }

        window.appInstance = app;
        window.__SERVER_READY__ = true;

        const readyMsg = { type: 'SERVER_READY' };
        if (window.messagePort) {
            window.messagePort.postMessage(readyMsg);
        } else {
            window.parent.postMessage(readyMsg, '*');
        }
    };

    // 2. Setup function called by Runner
    window.__setupHonoMock = function(HonoClass) {
        if (!HonoClass) {
            console.error("[Hono Mock] HonoClass is undefined");
            return;
        }

        // Always patch/re-patch to ensure fresh closure context if needed
        HonoClass.prototype.fire = function() {
            window.__startHonoServer(this);
        };
        
        // Also patch .listen() for Express-style compatibility
        HonoClass.prototype.listen = function() {
            window.__startHonoServer(this);
        };

        // Bridge for require('hono') logic in the runner
        window.__MODULE_REGISTRY__['hono'] = { 
            get Hono() { return window.Hono; } 
        };
    };

    const requestHandler = async (event) => {
        if (event.data && event.data.type === 'SIMULATE_REQUEST') {
            const { method, url } = event.data.payload;
            
            if (!window.appInstance) {
                const errorMsg = "Server not started. Ensure you 'export default app', 'app.fire()', or 'app.listen()'.";
                console.error("[Hono Mock] Error:", errorMsg);
                sendPayload('RUNTIME_ERROR', errorMsg);
                return;
            }

            console.log(\`[Hono] Incoming Request: \${method} \${url}\`);

            try {
                // Mock the request object
                // Note: 'url' includes query params (e.g. /path?q=1), which Request/URL handles automatically
                const req = new Request('http://localhost' + url, { method });
                
                // app.fetch is the standard entry point for Hono
                const res = await window.appInstance.fetch(req);
                
                const status = res.status;
                const contentType = res.headers.get('content-type') || '';
                
                let data;
                if (contentType.includes('application/json')) {
                    try { data = await res.json(); } catch (e) { data = await res.text(); }
                } else {
                    data = await res.text();
                }

                const completeMsg = { type: 'REQUEST_COMPLETE', payload: { status, data } };
                if (window.messagePort) window.messagePort.postMessage(completeMsg);
                else window.parent.postMessage(completeMsg, '*');

            } catch (err) {
                console.error("[Hono Mock] Simulation error:", err);
                sendPayload('RUNTIME_ERROR', err.message);
            }
        }
    };

    window.addEventListener('message', (event) => {
        if (event.source !== window.parent) return;
        requestHandler(event);
    });

    // Attach to messagePort if available
    const checkPortInterval = setInterval(() => {
        if (window.messagePort) {
            window.messagePort.addEventListener('message', requestHandler);
            window.messagePort.start();
            clearInterval(checkPortInterval);
        }
    }, 100);
`;

// runtime/templates/fetch.ts
var FETCH_MOCK_SETUP = `
    (() => {
        const DEFAULT_DELAY_MS = 1000;
        const ABSOLUTE_URL = /^[a-zA-Z][a-zA-Z\\d+.-]*:/;

        const safeDelay = (value, fallback) => {
            const number = Number(value);
            return Number.isFinite(number) && number >= 0 ? number : fallback;
        };

        const abortError = () => {
            try { return new DOMException('The operation was aborted.', 'AbortError'); }
            catch (e) {
                const error = new Error('The operation was aborted.');
                error.name = 'AbortError';
                return error;
            }
        };

        const delay = (milliseconds, signals) => new Promise((resolve, reject) => {
            let timer;
            const activeSignals = signals.filter(Boolean);
            const cleanup = () => activeSignals.forEach((signal) => signal.removeEventListener('abort', onAbort));
            const onAbort = () => {
                clearTimeout(timer);
                cleanup();
                reject(abortError());
            };

            if (activeSignals.some((signal) => signal.aborted)) {
                onAbort();
                return;
            }

            activeSignals.forEach((signal) => signal.addEventListener('abort', onAbort, { once: true }));
            timer = setTimeout(() => {
                cleanup();
                resolve();
            }, milliseconds);
        });

        const queryMatches = (searchParams, expected) => {
            const expectedEntries = Object.entries(expected || {});
            const actualEntries = Array.from(searchParams.entries());
            if (actualEntries.length !== expectedEntries.length) return false;
            return expectedEntries.every(([key, value]) => (
                searchParams.getAll(key).length === 1 && searchParams.get(key) === String(value)
            ));
        };

        const jsonEquals = (actual, expected) => {
            if (actual === expected) return true;
            if (Array.isArray(actual) || Array.isArray(expected)) {
                return Array.isArray(actual)
                    && Array.isArray(expected)
                    && actual.length === expected.length
                    && actual.every((value, index) => jsonEquals(value, expected[index]));
            }
            if (!actual || !expected || typeof actual !== 'object' || typeof expected !== 'object') {
                return false;
            }
            const actualKeys = Object.keys(actual);
            const expectedKeys = Object.keys(expected);
            return actualKeys.length === expectedKeys.length
                && expectedKeys.every((key) => (
                    Object.prototype.hasOwnProperty.call(actual, key)
                    && jsonEquals(actual[key], expected[key])
                ));
        };

        const headersMatch = (headers, expected) => {
            const expectedHeaders = new Headers(expected || {});
            return Array.from(expectedHeaders.entries()).every(([name, value]) => headers.get(name) === value);
        };

        const routeSpecificity = (route) => {
            const queryScore = route.query === undefined ? 0 : Math.max(1, Object.keys(route.query || {}).length);
            const headerScore = route.requestHeaders === undefined
                ? 0
                : Math.max(1, Object.keys(route.requestHeaders || {}).length);
            const bodyScore = route.requestBody === undefined ? 0 : 1;
            return queryScore + headerScore + bodyScore;
        };

        const parseInput = (input, init) => {
            const isRequest = typeof Request !== 'undefined' && input instanceof Request;
            const isUrl = typeof URL !== 'undefined' && input instanceof URL;
            const rawUrl = isRequest ? input.url : isUrl ? input.href : String(input);
            const baseUrl = new URL(document.baseURI);

            let url;
            if (isRequest || isUrl) {
                url = new URL(rawUrl);
                if (url.origin !== baseUrl.origin) {
                    throw new TypeError('Network access is disabled in Fetch tutorial mode. Use a relative /api/... route.');
                }
            } else {
                if (ABSOLUTE_URL.test(rawUrl) || rawUrl.startsWith('//')) {
                    throw new TypeError('Network access is disabled in Fetch tutorial mode. Use a relative /api/... route.');
                }
                url = new URL(rawUrl, baseUrl);
            }

            const hasInitHeaders = init && init.headers !== undefined;
            const headers = new Headers(hasInitHeaders ? init.headers : isRequest ? input.headers : undefined);
            const hasInitBody = !!init && Object.prototype.hasOwnProperty.call(init, 'body');
            let bodyPromise;
            const readJsonBody = () => {
                if (bodyPromise) return bodyPromise;
                bodyPromise = (async () => {
                    let text;
                    if (hasInitBody) {
                        if (init.body === undefined || init.body === null) return { hasJson: false };
                        text = await new Response(init.body).text();
                    } else if (isRequest) {
                        text = await input.clone().text();
                    } else {
                        return { hasJson: false };
                    }
                    if (!text) return { hasJson: false };
                    try { return { hasJson: true, value: JSON.parse(text) }; }
                    catch (e) { return { hasJson: false }; }
                })();
                return bodyPromise;
            };

            return {
                url,
                method: String((init && init.method) || (isRequest && input.method) || 'GET').toUpperCase(),
                signal: (init && init.signal) || (isRequest && input.signal) || null,
                headers,
                readJsonBody
            };
        };

        const jsonResponse = (route, fallbackBody) => {
            const status = route.status === undefined ? 200 : Number(route.status);
            const headers = new Headers(route.headers || {});
            if (!headers.has('content-type')) headers.set('content-type', 'application/json');
            const body = status === 204 || status === 205 || status === 304
                ? null
                : JSON.stringify(route.body === undefined ? fallbackBody : route.body);
            return new Response(body, { status, headers });
        };

        window.__installFetchMock = (rawConfig, runSignal) => {
            const config = rawConfig && typeof rawConfig === 'object' ? rawConfig : {};
            const routes = Array.isArray(config.routes) ? config.routes : [];
            const defaultDelayMs = safeDelay(config.defaultDelayMs, DEFAULT_DELAY_MS);

            window.fetch = async (input, init) => {
                const request = parseInput(input, init);
                const candidates = routes.filter((route) => (
                    route
                    && String(route.method || 'GET').toUpperCase() === request.method
                    && route.path === request.url.pathname
                ));
                const requestBody = candidates.some((candidate) => candidate.requestBody !== undefined)
                    ? await request.readJsonBody()
                    : { hasJson: false };
                const route = candidates
                    .map((candidate, index) => ({ candidate, index }))
                    .filter(({ candidate }) => (
                        (candidate.query === undefined || queryMatches(request.url.searchParams, candidate.query))
                        && (candidate.requestHeaders === undefined || headersMatch(request.headers, candidate.requestHeaders))
                        && (candidate.requestBody === undefined || (
                            requestBody.hasJson && jsonEquals(requestBody.value, candidate.requestBody)
                        ))
                    ))
                    .sort((left, right) => (
                        routeSpecificity(right.candidate) - routeSpecificity(left.candidate)
                        || left.index - right.index
                    ))[0]?.candidate;

                if (!route) {
                    await delay(defaultDelayMs, [runSignal, request.signal]);
                    return jsonResponse(
                        { status: 404, body: { error: 'No mock route for ' + request.method + ' ' + request.url.pathname } },
                        null
                    );
                }

                await delay(safeDelay(route.delayMs, defaultDelayMs), [runSignal, request.signal]);
                if (route.networkError === true) {
                    throw new TypeError(route.errorMessage || 'Simulated network error');
                }
                return jsonResponse(route, null);
            };
        };
    })();
`;

// runtime/templates/python.ts
var PYODIDE_VERSION = "314.0.8";
var PYODIDE_INDEX_URL = `https://cdn.jsdelivr.net/pyodide/v${PYODIDE_VERSION}/full/`;
var PYTHON_CONTENT_SECURITY_POLICY = "connect-src 'none'";
var PYTHON_BOOT_TIMEOUT_MS = 9e4;
var PYTHON_SNAPSHOT_RESTORE_TIMEOUT_MS = 1e4;
var PYTHON_RUN_TIME_LIMIT_MS = 1e4;
var PYTHON_OUTPUT_LINE_LIMIT = 5e3;
var LINE_SEPARATOR = String.fromCharCode(8232);
var PARAGRAPH_SEPARATOR = String.fromCharCode(8233);
var toScriptLiteral = (value) => JSON.stringify(value).replace(/</g, "\\u003c").split(LINE_SEPARATOR).join("\\u2028").split(PARAGRAPH_SEPARATOR).join("\\u2029");
var PYTHON_SETUP_SOURCE = String.raw`
import builtins, linecache, sys, traceback

def _cs_input(prompt=""):
    line = sys.stdin.readline()
    if line == "":
        raise EOFError("input() ran out of lines. Add more to the Program input box.")
    if line.endswith("\n"):
        line = line[:-1]
    print(f"{prompt}{line}")
    return line

builtins.input = _cs_input

def _cs_format_error(exc):
    report = traceback.TracebackException.from_exception(exc)
    report.stack = traceback.StackSummary.from_list(
        [frame for frame in report.stack if frame.filename == "main.py"]
    )
    report.__cause__ = None
    report.__context__ = None
    report.__suppress_context__ = True
    lines = list(report.format())
    if not report.stack:
        lines = [line for line in lines if not line.startswith("Traceback")]
    return "".join(lines).rstrip("\n")

def _cs_run(source):
    linecache.cache["main.py"] = (len(source), None, source.splitlines(True), "main.py")
    try:
        code = compile(source, "main.py", "exec")
    except SyntaxError as exc:
        return "".join(traceback.format_exception_only(type(exc), exc)).rstrip("\n")
    namespace = {"__name__": "__main__", "__builtins__": builtins}
    try:
        exec(code, namespace)
    except SystemExit:
        pass
    except BaseException as exc:
        return _cs_format_error(exc)
    finally:
        sys.stdout.flush()
        sys.stderr.flush()
    return None
`;
var PYTHON_WORKER_SOURCE = String.raw`
// Never fetched: names the files for Pyodide; serveFile answers for them.
const INDEX_URL = 'https://pyodide.invalid/';
const SETUP = ${toScriptLiteral(PYTHON_SETUP_SOURCE)};
const LINE_LIMIT = ${PYTHON_OUTPUT_LINE_LIMIT};
let pyodide = null;
let lineCount = 0;
let limitHit = false;

// Python blocks this worker while it runs, so a buffered line could wait
// forever behind a long loop. Post every line as soon as it is printed.
function emit(stream, text) {
  if (limitHit) return;
  lineCount += 1;
  if (lineCount > LINE_LIMIT) {
    limitHit = true;
    postMessage({ type: 'output-limit' });
    return;
  }
  postMessage({ type: 'output', lines: [[stream, text]] });
}

const importSource = (source) => import('data:text/javascript;charset=utf-8,' + encodeURIComponent(source));

async function boot(snapshot, files) {
  const started = Date.now();
  const serveFile = async (url) => {
    const name = String((url && url.url) || url).split('/').pop();
    if (!files[name]) return new Response('', { status: 404 });
    return new Response(files[name], { headers: { 'Content-Type': name.endsWith('.wasm') ? 'application/wasm' : 'application/octet-stream' } });
  };
  const { loadPyodide } = await importSource(files['pyodide.mjs']);
  const { default: createPyodideModule } = await importSource(files['pyodide.asm.mjs']);
  const options = {
    indexURL: INDEX_URL,
    jsglobals: {},
    createPyodideModule,
    lockFileContents: JSON.parse(files['pyodide-lock.json']),
  };
  if (snapshot) options._loadSnapshot = snapshot;
  else options._makeSnapshot = true;
  const realFetch = self.fetch;
  self.fetch = serveFile;
  try { pyodide = await loadPyodide(options); }
  finally { self.fetch = realFetch; }
  pyodide.setStdout({ batched: (text) => emit('out', text) });
  pyodide.setStderr({ batched: (text) => emit('err', text) });
  if (!pyodide.globals.has('_cs_run')) pyodide.runPython(SETUP);
  let madeSnapshot;
  let snapshotError;
  if (!snapshot) {
    try { madeSnapshot = pyodide.makeMemorySnapshot(); }
    catch (error) { snapshotError = String((error && error.message) || error); }
  }
  const message = { type: 'ready', restored: !!snapshot, bootMs: Date.now() - started, snapshotError, snapshot: madeSnapshot };
  postMessage(message, madeSnapshot ? [madeSnapshot.buffer] : []);
}

function run(id, code, stdin) {
  lineCount = 0;
  limitHit = false;
  const text = String(stdin || '').replace(/\r\n?/g, '\n');
  const lines = text === '' ? [] : text.split('\n');
  if (text.endsWith('\n')) lines.pop();
  // Return the newline ourselves so a blank answer is not read as EOF.
  pyodide.setStdin({ stdin: () => (lines.length ? lines.shift() + '\n' : undefined) });
  let error = null;
  let fatal = false;
  const runner = pyodide.globals.get('_cs_run');
  try {
    const result = runner(String(code));
    if (typeof result === 'string') error = result;
  } catch (failure) {
    fatal = true;
    error = 'Python stopped unexpectedly: ' + String((failure && failure.message) || failure);
  } finally {
    if (runner && runner.destroy) runner.destroy();
  }
  postMessage({ type: 'done', id, error, fatal });
}

self.onmessage = (event) => {
  const data = event.data || {};
  if (data.type === 'boot') {
    boot(data.snapshot, data.files).catch((error) => {
      postMessage({ type: 'boot-error', fromSnapshot: !!data.snapshot, message: String((error && error.message) || error) });
    });
  } else if (data.type === 'run' && pyodide) {
    run(data.id, data.code, data.stdin);
  }
};
`;
var PYTHON_RECIPE_LOGIC = String.raw`
(function () {
  const WORKER_URL = 'data:text/javascript;charset=utf-8,' + encodeURIComponent(${toScriptLiteral(PYTHON_WORKER_SOURCE)});
  const BOOT_TIMEOUT_MS = ${PYTHON_BOOT_TIMEOUT_MS};
  const SNAPSHOT_RESTORE_TIMEOUT_MS = ${PYTHON_SNAPSHOT_RESTORE_TIMEOUT_MS};
  const RUN_TIME_LIMIT_MS = ${PYTHON_RUN_TIME_LIMIT_MS};
  const START_FAILED = 'Python downloaded but could not start. Click RETRY LOADING, or reload the page.';
  const START_TIMED_OUT = 'Python downloaded but is taking too long to start on this computer. Close other tabs or programs, then click RETRY LOADING.';
  let files = null;
  let worker = null;
  let snapshot = null;
  let snapshotBroken = false;
  let status = { state: 'loading' };
  let bootTimer = null;
  let current = null;
  let runCount = 0;

  function setStatus(state, message, detail) {
    status = { state: state };
    if (message) status.message = message;
    if (detail) status.detail = detail;
    sendPayload('RUNTIME_STATUS', status);
  }

  function fail(detail, message) {
    clearTimeout(bootTimer);
    if (worker) worker.terminate();
    worker = null;
    setStatus('failed', message || START_FAILED, detail);
    sendPayload('RUNTIME_ERROR', status.message);
    finishRun();
  }

  function finishRun() {
    if (!current) return;
    clearTimeout(current.timer);
    const resolve = current.resolve;
    current = null;
    resolve();
  }

  function stopRun(message) {
    if (!current) return;
    if (worker) worker.terminate();
    worker = null;
    sendPayload('CONSOLE_WARN', message);
    finishRun();
    startWorker(true);
  }

  function handle(data) {
    if (!data) return;
    if (data.type === 'ready') {
      clearTimeout(bootTimer);
      if (data.snapshot) snapshot = data.snapshot;
      setStatus('ready', null, data.snapshotError ? 'snapshot-unavailable: ' + data.snapshotError : null);
    } else if (data.type === 'output') {
      for (const entry of data.lines) {
        sendPayload(entry[0] === 'err' ? 'RUNTIME_ERROR' : 'CONSOLE_LOG', entry[1]);
      }
    } else if (data.type === 'output-limit') {
      stopRun('Output limit reached: the program printed more than ${PYTHON_OUTPUT_LINE_LIMIT} lines.');
    } else if (data.type === 'done') {
      if (!current || data.id !== current.id) return;
      if (data.error) sendPayload('RUNTIME_ERROR', data.error);
      finishRun();
      if (data.fatal) startWorker(true);
    } else if (data.type === 'boot-error') {
      if (data.fromSnapshot && !snapshotBroken) abandonSnapshot();
      else fail(data.message);
    }
  }

  // A restore that errors, crashes, or hangs must not leave Python unusable:
  // stop using the snapshot and do a full boot instead.
  function abandonSnapshot() {
    snapshotBroken = true;
    snapshot = null;
    startWorker(false);
  }

  function startWorker(fromSnapshot) {
    if (worker) worker.terminate();
    clearTimeout(bootTimer);
    setStatus('loading');
    let created;
    try {
      created = new Worker(WORKER_URL, { type: 'module' });
    } catch (error) {
      fail(String((error && error.message) || error));
      return;
    }
    worker = created;
    const restoring = !!(fromSnapshot && snapshot && !snapshotBroken);
    const timeoutMs = restoring ? SNAPSHOT_RESTORE_TIMEOUT_MS : BOOT_TIMEOUT_MS;
    bootTimer = setTimeout(function () {
      if (worker !== created || status.state !== 'loading') return;
      if (restoring) abandonSnapshot();
      else fail('Timed out after ' + timeoutMs + ' ms.', START_TIMED_OUT);
    }, timeoutMs);
    created.onmessage = function (event) { if (worker === created) handle(event.data); };
    created.onerror = function (event) {
      if (worker !== created) return;
      if (event && event.preventDefault) event.preventDefault();
      const message = (event && event.message) || 'Worker error';
      if (status.state === 'loading') {
        if (restoring) abandonSnapshot();
        else fail(message);
      } else { sendPayload('RUNTIME_ERROR', 'Python stopped unexpectedly: ' + message); finishRun(); startWorker(true); }
    };
    if (restoring) {
      const copy = snapshot.slice();
      created.postMessage({ type: 'boot', snapshot: copy, files: files }, [copy.buffer]);
    } else {
      created.postMessage({ type: 'boot', files: files });
    }
  }

  window.__RUN_MODE__ = function (code, root, payload) {
    return new Promise(function (resolve) {
      if (status.state !== 'ready' || !worker) {
        sendPayload('RUNTIME_ERROR', status.state === 'failed' ? status.message : 'Python is still loading. Try again in a moment.');
        resolve();
        return;
      }
      if (current) finishRun();
      runCount += 1;
      const id = runCount;
      current = {
        id: id,
        resolve: resolve,
        timer: setTimeout(function () {
          stopRun('Stopped after ' + (RUN_TIME_LIMIT_MS / 1000) + ' seconds. Is there a loop that never ends?');
        }, RUN_TIME_LIMIT_MS),
      };
      const stdin = payload && typeof payload.stdin === 'string' ? payload.stdin : '';
      worker.postMessage({ type: 'run', id: id, code: String(code), stdin: stdin });
    });
  };

  window.__STOP_MODE__ = function () { stopRun('Program stopped.'); };
  window.__RETRY_MODE__ = function () { if (status.state === 'failed' && files) startWorker(true); };
  // The host sends the downloaded Pyodide files once; every worker reuses them.
  window.__ASSETS_MODE__ = function (assets) {
    if (files) return;
    files = assets;
    startWorker(false);
  };
  // Status sent before the host's port existed was lost; send it again.
  window.__ON_PORT_READY__ = function () { sendPayload('RUNTIME_STATUS', status); };
})();
`;

// runtime/runner.ts
var SANDBOX_ATTRIBUTES = "allow-scripts allow-modals allow-forms";
var BABEL_CDN = '<script src="https://unpkg.com/@babel/standalone@7.26.4/babel.min.js"></script>';
var REACT_CDNS = [
  '<script crossorigin src="https://unpkg.com/react@18.3.1/umd/react.development.js"></script>',
  '<script crossorigin src="https://unpkg.com/react-dom@18.3.1/umd/react-dom.development.js"></script>',
  BABEL_CDN
];
var P5_CDN = '<script src="https://cdnjs.cloudflare.com/ajax/libs/p5.js/1.9.0/p5.min.js"></script>';
var P5PLAY_CDNS = [
  P5_CDN,
  '<script src="https://cdn.jsdelivr.net/gh/rmccrear/p5.play@v2.0.0-codex.1/lib/p5.play.js"></script>'
];
var P5_RUNTIME_STYLES = `
  #root {
    padding: 0;
    overflow: hidden;
  }

  canvas.p5Canvas {
    position: absolute !important;
    top: 0 !important;
    left: 0 !important;
    margin: 0 !important;
    border: 2px solid rgba(37, 99, 235, 0.85);
    border-radius: 6px;
    box-sizing: border-box;
  }

  body.dark canvas.p5Canvas {
    border-color: rgba(96, 165, 250, 0.95);
  }
`;
var HONO_CDN = '<script type="module">import { Hono } from "https://esm.sh/hono@4.1.0"; window.Hono = Hono;</script>';
var HTML_RUNTIME_STYLES = `
  #root {
    display: flex;
    flex-direction: column;
    align-items: stretch;
    padding: 0;
  }

  .cs-script-banner,
  .cs-hint-banner {
    flex-shrink: 0;
    padding: 6px 12px;
    font-size: 12px;
    font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif;
  }

  .cs-script-banner {
    background: #fef3c7;
    color: #92400e;
    border-bottom: 1px solid #fcd34d;
  }

  .cs-hint-banner {
    background: #dbeafe;
    color: #1e40af;
    border-bottom: 1px solid #93c5fd;
  }

  .cs-html-frame {
    flex: 1;
    width: 100%;
    border: none;
    display: block;
    background: #fff;
  }
`;
var PAGE_BRIDGE_SOURCE = `
  (() => {
    const post = (type, payload, parts) => {
      const message = { type: type, payload: payload };
      if (parts) message.parts = parts;
      window.parent.postMessage(message, '*');
    };
    ['log', 'error', 'warn', 'info'].forEach((method) => {
      const original = console[method];
      console[method] = function (...args) {
        original.apply(console, args);
        const described = describeConsoleArgs(args);
        post(
          method === 'error' ? 'RUNTIME_ERROR' : (method === 'warn' ? 'CONSOLE_WARN' : 'CONSOLE_LOG'),
          described.payload,
          described.parts
        );
      };
    });
    window.onerror = (msg, src, line, column, error) => {
      post('RUNTIME_ERROR', error
        ? formatRuntimeValue(error)
        : 'Error: ' + String(msg) + ' (Line ' + line + ', Column ' + column + ')');
    };
    window.addEventListener('unhandledrejection', (event) => {
      post('RUNTIME_ERROR', formatRuntimeValue(event.reason));
    });

    const PageAsyncFunction = Object.getPrototypeOf(async function () {}).constructor;
    let started = false;
    window.addEventListener('message', (event) => {
      if (event.source !== window.parent) return;
      const data = event.data;
      if (started || !data || data.type !== 'CS_PAGE_RUN') return;
      started = true;
      const finish = () => post('CS_PAGE_DONE');
      if (typeof data.js !== 'string') { finish(); return; }
      if (typeof window.__installFetchMock === 'function') {
        window.__installFetchMock(data.mockApi);
        Promise.resolve()
          .then(() => new PageAsyncFunction('root', data.js)(document.body))
          .catch((error) => console.error(error))
          .then(finish);
        return;
      }
      try { new Function('root', data.js)(document.body); } catch (error) { console.error(error); }
      finish();
    });

    const ready = () => post('CS_PAGE_READY');
    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', ready, { once: true });
    else ready();
  })();
`;
var toScriptLiteral2 = (value) => JSON.stringify(value).replace(/</g, "\\u003c");
var buildHtmlPageLogic = ({ cssTab, mockFetch }) => `
  const PAGE_HAS_CSS_TAB = ${cssTab};
  const PAGE_FRAME_SANDBOX = ${toScriptLiteral2(SANDBOX_ATTRIBUTES)};
  const PAGE_BRIDGE = ${toScriptLiteral2((mockFetch ? FETCH_MOCK_SETUP : "") + FORMAT_RUNTIME_VALUE_SOURCE + PAGE_BRIDGE_SOURCE)};
  let activePage = null;

  window.addEventListener('message', (event) => {
    const page = activePage;
    if (!page || event.source !== page.frame.contentWindow) return;
    const data = event.data;
    if (!data || typeof data !== 'object') return;
    if (data.type === 'CS_PAGE_READY') {
      if (page.sent) return;
      page.sent = true;
      page.frame.contentWindow.postMessage({ type: 'CS_PAGE_RUN', js: page.js, mockApi: page.mockApi }, '*');
    } else if (data.type === 'CS_PAGE_DONE') {
      page.resolve();
    } else if (data.type === 'CONSOLE_LOG' || data.type === 'CONSOLE_WARN' || data.type === 'RUNTIME_ERROR') {
      sendPayload(data.type, String(data.payload), Array.isArray(data.parts) ? data.parts : undefined);
    }
  });

  window.__RUN_MODE__ = (code, root, options = {}) => {
    // Dropping the old frame ends its timers, listeners, and pending fetches.
    if (activePage) activePage.resolve();
    activePage = null;
    root.replaceChildren();

    // Inline copy of the bounded bundle parser from runtime/fileBundle.ts.
    // The iframe kernel cannot import modules; keep both copies in sync.
    let files;
    try {
      const parsed = JSON.parse(code);
      files = (parsed && parsed.__csFiles__ === 1 && parsed.files)
        ? {
            html: String(parsed.files['index.html'] ?? ''),
            css: PAGE_HAS_CSS_TAB ? String(parsed.files['style.css'] ?? '') : '',
            js: String(parsed.files['script.js'] ?? '')
          }
        : { html: code, css: '', js: '' };
    } catch (e) { files = { html: code, css: '', js: '' }; }

    const doc = new DOMParser().parseFromString(files.html, 'text/html');
    const linkedStyles = PAGE_HAS_CSS_TAB ? doc.querySelectorAll('link[rel="stylesheet"][href="style.css"]') : [];
    const linkedScript = doc.querySelector('script[src="script.js"]');

    // Bundled script.js is the only learner JavaScript that runs. <noscript>
    // goes too: it parses differently once the page frame runs scripts.
    doc.querySelectorAll('script, noscript').forEach((node) => node.remove());
    // Exact style.css links become inline styles. Other stylesheet links stay
    // browser resources inside the page frame.
    linkedStyles.forEach((link) => {
      const style = doc.createElement('style');
      style.textContent = files.css.replace(/<\\/style/gi, '<\\\\/style');
      link.replaceWith(style);
    });

    if (PAGE_HAS_CSS_TAB && linkedStyles.length === 0 && files.css.trim()) {
      const hint = document.createElement('div');
      hint.className = 'cs-hint-banner';
      hint.textContent = 'style.css is not linked \\u2014 add <link rel="stylesheet" href="style.css"> inside <head>.';
      root.appendChild(hint);
    }

    if (!linkedScript && files.js.trim()) {
      const hint = document.createElement('div');
      hint.className = 'cs-hint-banner';
      hint.textContent = 'script.js is not linked \\u2014 add <script src="script.js"><\\/script> before </body>.';
      root.appendChild(hint);
    }

    // The bridge runs before any learner markup; the kernel's CSP (if any)
    // goes first of all so it covers everything after it.
    const bridge = doc.createElement('script');
    bridge.textContent = PAGE_BRIDGE;
    doc.head.prepend(bridge);
    const policy = document.querySelector('meta[http-equiv="Content-Security-Policy"]');
    if (policy) doc.head.prepend(doc.importNode(policy, true));

    const frame = document.createElement('iframe');
    frame.setAttribute('sandbox', PAGE_FRAME_SANDBOX);
    frame.className = 'cs-html-frame';
    frame.title = 'Page preview';
    return new Promise((resolve) => {
      activePage = { frame, js: linkedScript ? files.js : null, mockApi: options.mockApi, sent: false, resolve };
      frame.srcdoc = '<!DOCTYPE html>' + doc.documentElement.outerHTML;
      root.appendChild(frame);
    });
  };
`;
var ENV_RECIPES = {
  html: {
    name: "HTML (single file)",
    showPlaceholder: false,
    styles: HTML_RUNTIME_STYLES,
    logic: `
      window.__RUN_MODE__ = (code, root) => {
        root.innerHTML = '';
        // The buffer renders verbatim as the srcdoc of a nested iframe with
        // sandbox="" \u2014 script execution is blocked by the browser sandbox
        // itself (nested sandbox flags intersect, so the outer frame's
        // allow-scripts does not leak in). The DOMParser pass below only
        // DETECTS script tags to show the learner a banner; it must not be
        // "upgraded" to stripping, and sandbox="" must stay empty.
        const probe = new DOMParser().parseFromString(code, 'text/html');
        if (probe.querySelector('script')) {
          const banner = document.createElement('div');
          banner.className = 'cs-script-banner';
          banner.textContent = '\\u26a0 <script> is ignored in HTML & CSS mode \\u2014 switch to DOM JavaScript mode to write JavaScript.';
          root.appendChild(banner);
        }
        const frame = document.createElement('iframe');
        frame.setAttribute('sandbox', '');
        frame.className = 'cs-html-frame';
        frame.srcdoc = code;
        root.appendChild(frame);
      };
    `
  },
  "html-css": {
    name: "HTML & CSS (style.css)",
    showPlaceholder: false,
    styles: HTML_RUNTIME_STYLES,
    logic: `
      window.__RUN_MODE__ = (code, root) => {
        root.innerHTML = '';
        // Inline copy of parseFileBundle from runtime/fileBundle.ts \u2014 the
        // iframe kernel cannot import modules. Keep the two in sync.
        let files;
        try {
          const parsed = JSON.parse(code);
          files = (parsed && parsed.__csFiles__ === 1 && parsed.files)
            ? { html: String(parsed.files['index.html'] ?? ''), css: String(parsed.files['style.css'] ?? '') }
            : { html: code, css: '' };
        } catch (e) { files = { html: code, css: '' }; }

        const doc = new DOMParser().parseFromString(files.html, 'text/html');

        if (doc.querySelector('script')) {
          const banner = document.createElement('div');
          banner.className = 'cs-script-banner';
          banner.textContent = '\\u26a0 <script> is ignored in HTML & CSS mode \\u2014 switch to DOM JavaScript mode to write JavaScript.';
          root.appendChild(banner);
        }

        // Strict link semantics: only a literal style.css href resolves to
        // the css tab. Scripts are still blocked by the inner sandbox=""
        // attribute below, not by stripping \u2014 do not change either rule.
        const links = doc.querySelectorAll('link[rel="stylesheet"][href="style.css"]');
        links.forEach((link) => {
          const style = doc.createElement('style');
          style.textContent = files.css;
          link.replaceWith(style);
        });
        if (links.length === 0 && files.css.trim()) {
          const hint = document.createElement('div');
          hint.className = 'cs-hint-banner';
          hint.textContent = 'style.css is not linked \\u2014 add <link rel="stylesheet" href="style.css"> inside <head>.';
          root.appendChild(hint);
        }

        const frame = document.createElement('iframe');
        frame.setAttribute('sandbox', '');
        frame.className = 'cs-html-frame';
        frame.srcdoc = '<!DOCTYPE html>' + doc.documentElement.outerHTML;
        root.appendChild(frame);
      };
    `
  },
  "html-js": {
    name: "HTML & JavaScript (script.js)",
    showPlaceholder: false,
    styles: HTML_RUNTIME_STYLES,
    logic: buildHtmlPageLogic({ cssTab: false, mockFetch: false })
  },
  "html-js-fetch": {
    name: "HTML, JavaScript & Fetch (Mock API)",
    showPlaceholder: false,
    styles: HTML_RUNTIME_STYLES,
    contentSecurityPolicy: "connect-src 'none'",
    logic: buildHtmlPageLogic({ cssTab: false, mockFetch: true })
  },
  "html-css-js": {
    name: "HTML, CSS & JavaScript (3 files)",
    showPlaceholder: false,
    styles: HTML_RUNTIME_STYLES,
    logic: buildHtmlPageLogic({ cssTab: true, mockFetch: false })
  },
  dom: {
    name: "DOM JavaScript",
    logic: `
      window.__RUN_MODE__ = (code, root, options = {}) => {
        root.replaceChildren();
        document.querySelectorAll('style[data-code-shoebox-fixture]').forEach((style) => style.remove());

        if (options.fixtureCss !== undefined) {
          const fixtureStyle = document.createElement('style');
          fixtureStyle.setAttribute('data-code-shoebox-fixture', '');
          fixtureStyle.textContent = options.fixtureCss;
          document.head.appendChild(fixtureStyle);
        }

        if (options.fixtureHtml !== undefined) {
          const fixtureDocument = new DOMParser().parseFromString(options.fixtureHtml, 'text/html');
          const fixtureFragment = document.createDocumentFragment();
          fixtureDocument.body.childNodes.forEach((node) => {
            fixtureFragment.appendChild(document.importNode(node, true));
          });
          root.appendChild(fixtureFragment);
        }

        try { new Function('root', code)(root); } catch (e) { console.error(e); }
      };
    `
  },
  fetch: {
    name: "Fetch API",
    mocks: FETCH_MOCK_SETUP,
    showPlaceholder: false,
    contentSecurityPolicy: "connect-src 'none'",
    logic: `
      let activeRunController = null;
      let runGeneration = 0;
      const AsyncFunction = Object.getPrototypeOf(async function () {}).constructor;

      window.__RUN_MODE__ = async (code, root, options = {}) => {
        const generation = ++runGeneration;
        if (activeRunController) activeRunController.abort();
        activeRunController = new AbortController();

        const runRoot = document.createElement('div');
        runRoot.style.width = '100%';
        root.replaceChildren(runRoot);
        window.__installFetchMock(options.mockApi, activeRunController.signal);

        try {
          await new AsyncFunction('root', code)(runRoot);
        } catch (error) {
          if (generation !== runGeneration || (error && error.name === 'AbortError')) return;
          throw error;
        }
      };
    `
  },
  typescript: {
    name: "TypeScript",
    cdns: [BABEL_CDN],
    babelPresets: ["typescript", "env"],
    logic: `
      window.__RUN_MODE__ = (code, root) => {
        root.innerHTML = '';
        try {
          const transpiled = Babel.transform(code, { presets: ['env', 'typescript'], filename: 'script.ts' }).code;
          new Function('root', transpiled)(root);
        } catch (e) { console.error(e); }
      };
    `
  },
  p5play: {
    name: "p5.js + p5.play",
    cdns: P5PLAY_CDNS,
    styles: P5_RUNTIME_STYLES,
    logic: `
      let instance = null;
      window.__RUN_MODE__ = (code, root) => {
        if (instance) instance.remove();
        root.innerHTML = '';
        window.setup = window.draw = null;
        const observer = new MutationObserver(m => {
          m.forEach(mutation => mutation.addedNodes.forEach(node => {
            if (node.tagName === 'CANVAS' && node.classList.contains('p5Canvas')) root.appendChild(node);
          }));
        });
        observer.observe(document.body, { childList: true });
        try {
          // Game Lab semantics: the canvas and p5 globals exist BEFORE student
          // code runs, so top-level statements like createSprite() work.
          // p5's redraw() looks up window.draw each frame, so a draw() defined
          // by the eval below is picked up even though the instance already exists.
          instance = new p5();
          window.createCanvas(400, 400);
          window.eval(code);
          if (typeof window.setup === 'function') window.setup();
        } catch (e) { console.error(e); }
      };
    `
  },
  p5: {
    name: "p5.js",
    cdns: [P5_CDN],
    styles: P5_RUNTIME_STYLES,
    logic: `
      let instance = null;
      window.__RUN_MODE__ = (code, root) => {
        if (instance) instance.remove();
        root.innerHTML = '';
        window.setup = window.draw = null;
        const observer = new MutationObserver(m => {
          m.forEach(mutation => mutation.addedNodes.forEach(node => {
            if (node.tagName === 'CANVAS' && node.classList.contains('p5Canvas')) root.appendChild(node);
          }));
        });
        observer.observe(document.body, { childList: true });
        try { window.eval(code); instance = new p5(); } catch (e) { console.error(e); }
      };
    `
  },
  "p5-ts": {
    name: "p5.js TS",
    cdns: [P5_CDN, BABEL_CDN],
    babelPresets: ["typescript", "env"],
    styles: P5_RUNTIME_STYLES,
    logic: `
      let instance = null;
      window.__RUN_MODE__ = (code, root) => {
        if (instance) instance.remove();
        root.innerHTML = '';
        window.setup = window.draw = null;
        const observer = new MutationObserver(m => {
          m.forEach(mutation => mutation.addedNodes.forEach(node => {
            if (node.tagName === 'CANVAS' && node.classList.contains('p5Canvas')) root.appendChild(node);
          }));
        });
        observer.observe(document.body, { childList: true });
        try {
          const transpiled = Babel.transform(code, { 
            presets: ['env', 'typescript'], 
            filename: 'sketch.ts' 
          }).code;
          window.eval(transpiled); 
          instance = new p5(); 
        } catch (e) { console.error(e); }
      };
    `
  },
  react: {
    name: "React",
    cdns: REACT_CDNS,
    babelPresets: ["react", "env"],
    logic: `
      let rootInstance = null;
      const originalCreateRoot = window.ReactDOM.createRoot;
      window.ReactDOM.createRoot = (c, o) => {
        const r = originalCreateRoot.call(window.ReactDOM, c, o);
        if (c.id === 'root') rootInstance = r;
        return r;
      };
      window.__RUN_MODE__ = (code, root) => {
        if (rootInstance) { try { rootInstance.unmount(); } catch(e){} rootInstance = null; }
        root.innerHTML = '';
        try {
          const compiled = Babel.transform(code, { presets: ['react', 'env'], filename: 'App.js' }).code;
          eval(compiled);
        } catch (e) { console.error(e); }
      };
    `
  },
  "react-app": {
    name: "React App (Vite-style)",
    cdns: REACT_CDNS,
    babelPresets: ["react", "env"],
    logic: `
      let rootInstance = null;
      let activeReactAppRunController = null;
      let learnerStyle = null;
      let libraryLinks = [];
      const reactComponentFileName = /^[A-Z][A-Za-z0-9_-]*\\.jsx$/;

      const parseReactAppFiles = (code) => {
        let sourceFiles = { 'App.jsx': code, 'App.css': '' };
        try {
          const parsed = JSON.parse(code);
          if (parsed && parsed.__csFiles__ === 1) {
            if (!parsed.files || typeof parsed.files !== 'object' || Array.isArray(parsed.files)) {
              throw new Error('React App bundle files must be an object.');
            }
            sourceFiles = parsed.files;
          }
        } catch (error) {
          if (!(error instanceof SyntaxError)) throw error;
        }

        if (!Object.prototype.hasOwnProperty.call(sourceFiles, 'App.jsx')) {
          throw new Error('React App bundle requires an App.jsx entry file.');
        }

        const jsxNames = [];
        for (const fileName of Object.keys(sourceFiles)) {
          if (fileName === 'App.css' || fileName === 'index.html') continue;
          if (fileName !== 'App.jsx' && !reactComponentFileName.test(fileName)) {
            throw new Error('Unsupported React App file "' + fileName + '". Component files must be top-level, begin with an uppercase letter, and end in .jsx.');
          }
          if (fileName.endsWith('.jsx')) jsxNames.push(fileName);
        }
        if (jsxNames.length > 3) {
          throw new Error('React App mode supports App.jsx plus at most two component JSX files.');
        }

        const files = { 'App.css': String(sourceFiles['App.css'] ?? ''), 'index.html': String(sourceFiles['index.html'] ?? '') };
        for (const fileName of jsxNames) files[fileName] = String(sourceFiles[fileName] ?? '');
        return files;
      };

      window.addEventListener?.('pagehide', () => {
        if (activeReactAppRunController) activeReactAppRunController.abort();
      });

      window.__RUN_MODE__ = (code, root, options = {}) => {
        if (rootInstance) {
          try { rootInstance.unmount(); } catch (e) {}
          rootInstance = null;
        }
        // Effect cleanup runs before the old backend is aborted or replaced.
        if (activeReactAppRunController) activeReactAppRunController.abort();
        activeReactAppRunController = null;
        if (learnerStyle) {
          learnerStyle.remove();
          learnerStyle = null;
        }
        libraryLinks.forEach(link => link.remove());
        libraryLinks = [];
        root.replaceChildren();
        try {
          if (typeof window.__installFetchMock === 'function') {
            activeReactAppRunController = new AbortController();
            window.__installFetchMock(options.mockApi, activeReactAppRunController.signal);
          }
          const files = parseReactAppFiles(code);
          const html = new DOMParser().parseFromString(files['index.html'], 'text/html');
          html.head.querySelectorAll('link[rel~="stylesheet"][href]').forEach(source => {
            const href = source.getAttribute('href');
            if (!/^https?:\\/\\//i.test(href)) return;
            const link = document.createElement('link');
            for (const name of ['href', 'rel', 'integrity', 'crossorigin', 'media', 'referrerpolicy']) {
              if (source.hasAttribute(name)) link.setAttribute(name, source.getAttribute(name));
            }
            link.addEventListener('error', () => console.error('Could not load stylesheet: ' + href));
            libraryLinks.push(link);
            document.head.appendChild(link);
          });
          const moduleCache = Object.create(null);
          let shouldInstallCss = false;

          const executeModule = (fileName) => {
            if (moduleCache[fileName]) return moduleCache[fileName].exports;
            const module = { exports: {} };
            moduleCache[fileName] = module;

            try {
              const compiled = Babel.transform(files[fileName], {
                presets: ['react', ['env', { modules: 'commonjs' }]],
                filename: fileName,
                sourceType: 'module'
              }).code;

              const localRequire = (specifier) => {
                if (specifier === 'react' || specifier === 'react-dom/client') {
                  return window.require(specifier);
                }
                if (specifier === './App.css') {
                  shouldInstallCss = true;
                  return {};
                }

                const localMatch = /^\\.\\/([A-Z][A-Za-z0-9_-]*)(?:\\.jsx)?$/.exec(specifier);
                if (localMatch) {
                  const resolvedName = localMatch[1] + '.jsx';
                  if (Object.prototype.hasOwnProperty.call(files, resolvedName)) {
                    return executeModule(resolvedName);
                  }
                }
                throw new Error('Cannot resolve "' + specifier + '" imported from "' + fileName + '".');
              };

              new Function('module', 'exports', 'require', compiled)(module, module.exports, localRequire);
              return module.exports;
            } catch (error) {
              delete moduleCache[fileName];
              if (error && error.__codeShoeboxReactFile) throw error;
              const described = new Error('Error in "' + fileName + '": ' + (error && error.message ? error.message : String(error)));
              described.__codeShoeboxReactFile = true;
              throw described;
            }
          };

          const App = executeModule('App.jsx').default;
          if (!App) {
            throw new Error('React App mode requires a default export. Add \`export default App\`.');
          }
          if (shouldInstallCss) {
            learnerStyle = document.createElement('style');
            learnerStyle.setAttribute('data-code-shoebox-react-app', '');
            learnerStyle.textContent = files['App.css'];
            document.head.appendChild(learnerStyle);
          }
          rootInstance = window.ReactDOM.createRoot(root);
          rootInstance.render(window.React.createElement(App));
        } catch (e) {
          if (activeReactAppRunController) activeReactAppRunController.abort();
          if (learnerStyle) {
            learnerStyle.remove();
            learnerStyle = null;
          }
          console.error(e);
        }
      };
    `
  },
  "react-ts": {
    name: "React TS",
    cdns: REACT_CDNS,
    babelPresets: ["react", "typescript", "env"],
    logic: `
      let rootInstance = null;
      const originalCreateRoot = window.ReactDOM.createRoot;
      window.ReactDOM.createRoot = (c, o) => {
        const r = originalCreateRoot.call(window.ReactDOM, c, o);
        if (c.id === 'root') rootInstance = r;
        return r;
      };
      window.__RUN_MODE__ = (code, root) => {
        if (rootInstance) { try { rootInstance.unmount(); } catch(e){} rootInstance = null; }
        root.innerHTML = '';
        try {
          const compiled = Babel.transform(code, { presets: ['react', 'typescript', 'env'], filename: 'App.tsx' }).code;
          eval(compiled);
        } catch (e) { console.error(e); }
      };
    `
  },
  express: {
    name: "Express",
    mocks: EXPRESS_MOCK_SETUP,
    showPlaceholder: false,
    logic: `
      window.__MODULE_REGISTRY__['express'] = window.express;
      window.__RUN_MODE__ = (code, root) => {
        root.innerHTML = '';
        if (window.appInstance) window.appInstance.routes = { GET: {} };
        try { eval(code); } catch (e) { console.error(e); }
      };
    `
  },
  "express-ts": {
    name: "Express TS",
    cdns: [BABEL_CDN],
    mocks: EXPRESS_MOCK_SETUP,
    showPlaceholder: false,
    logic: `
      window.__MODULE_REGISTRY__['express'] = window.express;
      window.__RUN_MODE__ = (code, root) => {
        root.innerHTML = '';
        if (window.appInstance) window.appInstance.routes = { GET: {} };
        try {
          var exports = {};
          var module = { exports: exports };
          const transpiled = Babel.transform(code, {
            presets: [['env', { modules: 'commonjs' }], 'typescript'],
            filename: 'server.ts',
            sourceType: 'module'
          }).code;
          new Function('module', 'exports', transpiled)(module, exports);
        } catch (e) { console.error(e); }
      };
    `
  },
  hono: {
    name: "Hono",
    // Added BABEL_CDN to JS mode to support 'export default' transpilation
    cdns: [HONO_CDN, BABEL_CDN],
    mocks: HONO_MOCK_SETUP,
    showPlaceholder: false,
    logic: `
      window.__RUN_MODE__ = (code, root) => {
        root.innerHTML = '';
        const run = () => {
          if (!window.Hono || !window.Babel) {
            setTimeout(run, 50);
            return;
          }
          
          if (window.__setupHonoMock) window.__setupHonoMock(window.Hono);
          
          // Reset previous instance
          window.appInstance = null;

          try {
            // Setup CommonJS shim to capture exports
            var exports = {};
            var module = { exports: exports };
            
            // Transpile to handle 'export default'
            const transpiled = Babel.transform(code, {
                presets: [['env', { modules: 'commonjs' }]],
                filename: 'index.js',
                sourceType: 'module'
            }).code;

            // Execute code
            // We use 'call' to provide the 'this' context if needed, but mostly rely on scope
            new Function('module', 'exports', transpiled)(module, exports);

            // Check for exports
            const exportedApp = module.exports.default || module.exports;
            
            // If the user exported a Hono app, start it automatically
            if (exportedApp && typeof exportedApp.fetch === 'function') {
                window.__startHonoServer(exportedApp);
            }

          } catch (e) { console.error(e); }
        };
        run();
      };
    `
  },
  "hono-ts": {
    name: "Hono TS",
    cdns: [HONO_CDN, BABEL_CDN],
    mocks: HONO_MOCK_SETUP,
    showPlaceholder: false,
    logic: `
      window.__RUN_MODE__ = (code, root) => {
        root.innerHTML = '';
        const run = () => {
          if (!window.Hono || !window.Babel) {
            setTimeout(run, 50);
            return;
          }
          
          if (window.__setupHonoMock) window.__setupHonoMock(window.Hono);

          // Reset previous instance
          window.appInstance = null;

          try {
            // Setup CommonJS shim to capture exports
            var exports = {};
            var module = { exports: exports };

            const transpiled = Babel.transform(code, {
              presets: [['env', { modules: 'commonjs' }], 'typescript'],
              filename: 'server.ts',
              sourceType: 'module'
            }).code;
            
            new Function('module', 'exports', transpiled)(module, exports);

            // Check for exports
            const exportedApp = module.exports.default || module.exports;
            
            // If the user exported a Hono app, start it automatically
            if (exportedApp && typeof exportedApp.fetch === 'function') {
                window.__startHonoServer(exportedApp);
            }

          } catch (e) { console.error(e); }
        };
        run();
      };
    `
  },
  "node-js": {
    name: "Node JS",
    showPlaceholder: false,
    headless: true,
    logic: `
      window.__RUN_MODE__ = (code, root) => {
        root.innerHTML = '<div style="display:flex; flex-direction:column; align-items:center; justify-content:center; height:100%; opacity:0.3;">\u{1F4BB} Console Environment</div>';
        try { new Function('document', 'window', 'root', code)(null, null, null); } catch (e) { console.error(e); }
      };
    `
  },
  "node-ts": {
    name: "Node TS",
    cdns: [BABEL_CDN],
    showPlaceholder: false,
    headless: true,
    logic: `
      window.__RUN_MODE__ = (code, root) => {
        root.innerHTML = '<div style="display:flex; flex-direction:column; align-items:center; justify-content:center; height:100%; opacity:0.3;">\u{1F4BB} TS Console Environment</div>';
        try {
          const transpiled = Babel.transform(code, { presets: ['env', 'typescript'], filename: 'index.ts' }).code;
          new Function('document', 'window', 'root', transpiled)(null, null, null);
        } catch (e) { console.error(e); }
      };
    `
  }
};
ENV_RECIPES.python = {
  name: "Python (Console)",
  showPlaceholder: false,
  headless: true,
  contentSecurityPolicy: PYTHON_CONTENT_SECURITY_POLICY,
  logic: PYTHON_RECIPE_LOGIC
};
ENV_RECIPES["html-js-css-media"] = {
  ...ENV_RECIPES["html-css-js"],
  name: "HTML, CSS, JavaScript & Media (4 tabs)"
};
var getSandboxHtml = (mode = "dom", isPredictionMode = false, options = {}) => {
  const recipe = ENV_RECIPES[mode] || ENV_RECIPES.dom;
  const reactAppMockEnabled = mode === "react-app" && options.mockApiEnabled === true;
  return BASE_HTML_WRAPPER({
    cdns: recipe.cdns,
    mocks: reactAppMockEnabled ? FETCH_MOCK_SETUP : recipe.mocks,
    styles: recipe.styles,
    logic: recipe.logic || "",
    showPlaceholder: isPredictionMode ? false : recipe.showPlaceholder,
    contentSecurityPolicy: reactAppMockEnabled ? "connect-src 'none'" : recipe.contentSecurityPolicy
  });
};
var executeCodeInSandbox = (iframeContentWindow, code, options, executionId) => {
  const message = {
    type: "EXECUTE",
    code,
    ...options === void 0 ? {} : { payload: options },
    ...executionId === void 0 ? {} : { executionId }
  };
  iframeContentWindow.postMessage(message, "*");
};
var postSandboxAssets = (iframeContentWindow, assets) => {
  iframeContentWindow.postMessage({ type: "ASSETS", payload: assets }, "*");
};
var postSandboxControl = (iframeContentWindow, type) => {
  iframeContentWindow.postMessage({ type }, "*");
};

// runtime/pythonAssets.ts
var PYTHON_DOWNLOAD_IDLE_TIMEOUT_MS = 1e4;
var PYTHON_DOWNLOAD_FAILED = "Python could not be downloaded. Check the internet connection and whether this network blocks cdn.jsdelivr.net, then click RETRY LOADING.";
var TEXT_FILES = ["pyodide.mjs", "pyodide.asm.mjs", "pyodide-lock.json"];
var BINARY_FILES = {
  "pyodide.asm.wasm": [0, 97, 115, 109],
  "python_stdlib.zip": [80, 75]
};
var withTrailingSlash = (url) => url.endsWith("/") ? url : `${url}/`;
var download = async (url, controller) => {
  let timer;
  const touch = () => {
    clearTimeout(timer);
    timer = setTimeout(
      () => controller.abort(new Error(`${url} sent nothing for ${PYTHON_DOWNLOAD_IDLE_TIMEOUT_MS} ms`)),
      PYTHON_DOWNLOAD_IDLE_TIMEOUT_MS
    );
  };
  try {
    touch();
    const response = await fetch(url, { signal: controller.signal });
    if (!response.ok || !response.body) throw new Error(`${url} answered ${response.status}`);
    const reader = response.body.getReader();
    const chunks = [];
    let length = 0;
    for (; ; ) {
      touch();
      const { done, value } = await reader.read();
      if (done) break;
      chunks.push(value);
      length += value.length;
    }
    const bytes = new Uint8Array(length);
    let offset = 0;
    for (const chunk of chunks) {
      bytes.set(chunk, offset);
      offset += chunk.length;
    }
    return bytes;
  } finally {
    clearTimeout(timer);
  }
};
var loadFromSource = async (baseUrl) => {
  const controller = new AbortController();
  const base = withTrailingSlash(baseUrl);
  const text = async (name) => {
    const content = new TextDecoder().decode(await download(base + name, controller));
    if (!content || content.trimStart().startsWith("<")) throw new Error(`${base}${name} is not a Pyodide file`);
    return content;
  };
  const binary = async (name) => {
    const bytes = await download(base + name, controller);
    if (!BINARY_FILES[name].every((byte, index) => bytes[index] === byte)) {
      throw new Error(`${base}${name} is not a Pyodide file`);
    }
    return bytes.buffer;
  };
  try {
    const [loader, module2, lock, wasm, stdlib] = await Promise.all([
      ...TEXT_FILES.map(text),
      binary("pyodide.asm.wasm"),
      binary("python_stdlib.zip")
    ]);
    if (!loader.includes(PYODIDE_VERSION)) throw new Error(`${base} is not Pyodide ${PYODIDE_VERSION}`);
    return {
      "pyodide.mjs": loader,
      "pyodide.asm.mjs": module2,
      "pyodide-lock.json": lock,
      "pyodide.asm.wasm": wasm,
      "python_stdlib.zip": stdlib
    };
  } catch (error) {
    controller.abort();
    throw error;
  }
};
var loadFromSources = async (sources) => {
  const problems = [];
  for (const source of sources) {
    try {
      return await loadFromSource(source);
    } catch (error) {
      const problem = error instanceof Error ? error.message : String(error);
      problems.push(problem);
      console.warn(`[CodeShoebox] Python download failed from ${source}: ${problem}`);
    }
  }
  throw new Error(problems.join("; "));
};
var pending = /* @__PURE__ */ new Map();
var loadPythonAssets = (fallbackUrl) => {
  const key = fallbackUrl ?? "";
  let assets = pending.get(key);
  if (!assets) {
    assets = loadFromSources([PYODIDE_INDEX_URL, ...fallbackUrl ? [fallbackUrl] : []]);
    pending.set(key, assets);
    assets.catch(() => pending.delete(key));
  }
  return assets;
};

// components/PreviewContainer.tsx
var import_jsx_runtime4 = require("react/jsx-runtime");
var PreviewContainer = ({
  themeMode,
  isReady,
  children,
  overlayMessage
}) => {
  return /* @__PURE__ */ (0, import_jsx_runtime4.jsxs)("div", { className: `w-full h-full rounded-md overflow-hidden shadow-inner relative border transition-colors duration-300 ${themeMode === "dark" ? "bg-[#1a1a1a] border-gray-700" : "bg-white border-gray-200"}`, children: [
    children,
    !isReady && /* @__PURE__ */ (0, import_jsx_runtime4.jsx)("div", { className: "absolute inset-0 flex items-center justify-center pointer-events-none bg-black/5", children: /* @__PURE__ */ (0, import_jsx_runtime4.jsx)("p", { className: "text-gray-400 font-medium", children: overlayMessage || "Click 'Run Code' to execute" }) })
  ] });
};

// components/Console.tsx
var import_react2 = __toESM(require("react"), 1);
var import_lucide_react3 = require("lucide-react");

// components/Button.tsx
var import_jsx_runtime5 = require("react/jsx-runtime");
var Button = ({
  children,
  variant = "primary",
  icon,
  className = "",
  ...props
}) => {
  const baseStyles = "flex items-center justify-center gap-2 px-4 py-2 rounded-md font-medium transition-all focus:outline-none focus:ring-2 focus:ring-offset-2";
  const variants = {
    primary: "bg-[hsl(var(--primary))] hover:opacity-90 text-[hsl(var(--primary-foreground))] focus:ring-[hsl(var(--ring))]",
    secondary: "bg-gray-700 hover:bg-gray-600 text-white focus:ring-gray-500",
    ghost: "bg-transparent hover:bg-black/10 dark:hover:bg-white/10 text-inherit focus:ring-gray-500"
  };
  return /* @__PURE__ */ (0, import_jsx_runtime5.jsxs)(
    "button",
    {
      className: `${baseStyles} ${variants[variant]} ${className}`,
      ...props,
      children: [
        icon && /* @__PURE__ */ (0, import_jsx_runtime5.jsx)("span", { className: "w-4 h-4", children: icon }),
        children
      ]
    }
  );
};

// components/Console.tsx
var import_jsx_runtime6 = require("react/jsx-runtime");
var LOG_PART_KINDS = /* @__PURE__ */ new Set([
  "string",
  "number",
  "bigint",
  "boolean",
  "null",
  "undefined",
  "symbol",
  "function",
  "object",
  "error"
]);
var LOG_SEGMENT_KINDS = /* @__PURE__ */ new Set([
  "text",
  "string",
  "number",
  "bigint",
  "boolean",
  "null",
  "undefined",
  "symbol",
  "regexp",
  "function",
  "fnprefix",
  "subtle",
  "node"
]);
var MAX_VALUE_DEPTH = 12;
var MAX_VALUE_NODES = 5e3;
var MAX_SEGMENTS = 1e5;
var toSegments = (raw, budget) => {
  if (!Array.isArray(raw)) return void 0;
  const segments = [];
  for (const item of raw) {
    if (!item || typeof item !== "object" || typeof item.text !== "string" || !LOG_SEGMENT_KINDS.has(item.kind) || ++budget.segments > MAX_SEGMENTS) {
      return void 0;
    }
    segments.push({ kind: item.kind, text: item.text });
  }
  return segments;
};
var toLogValue = (raw, depth, budget) => {
  if (!raw || typeof raw !== "object" || depth > MAX_VALUE_DEPTH || ++budget.nodes > MAX_VALUE_NODES) {
    return void 0;
  }
  const source = raw;
  const preview = toSegments(source.preview, budget);
  if (!preview) return void 0;
  const value = { preview };
  if (source.open !== void 0) {
    const open = toSegments(source.open, budget);
    if (!open) return void 0;
    value.open = open;
  }
  if (source.close !== void 0) {
    const close = toSegments(source.close, budget);
    if (!close) return void 0;
    value.close = close;
  }
  if (source.children !== void 0) {
    if (!Array.isArray(source.children)) return void 0;
    const children = [];
    for (const item of source.children) {
      if (!item || typeof item !== "object") return void 0;
      const { name, subtle } = item;
      if (name !== void 0 && typeof name !== "string") return void 0;
      const childValue = toLogValue(item.value, depth + 1, budget);
      if (!childValue) return void 0;
      const child = { value: childValue };
      if (name !== void 0) child.name = name;
      if (subtle === true) child.subtle = true;
      children.push(child);
    }
    value.children = children;
  }
  if (source.truncated === true) value.truncated = true;
  return value;
};
var toLogParts = (raw) => {
  if (!Array.isArray(raw)) return void 0;
  const parts = [];
  const budget = { nodes: 0, segments: 0 };
  for (const item of raw) {
    if (!item || typeof item !== "object" || typeof item.text !== "string" || !LOG_PART_KINDS.has(item.kind)) {
      return void 0;
    }
    const part = { kind: item.kind, text: item.text };
    const value = item.value === void 0 ? void 0 : toLogValue(item.value, 0, budget);
    if (value) part.value = value;
    parts.push(part);
  }
  return parts;
};
var CHROME_PALETTES = {
  light: {
    base: "#1f1f1f",
    text: void 0,
    number: "rgb(8, 66, 160)",
    boolean: "rgb(8, 66, 160)",
    fnprefix: "rgb(8, 66, 160)",
    bigint: "rgb(20, 108, 46)",
    null: "rgba(31, 31, 31, 0.38)",
    undefined: "rgba(31, 31, 31, 0.38)",
    string: "rgb(220, 54, 46)",
    symbol: "rgb(220, 54, 46)",
    regexp: "rgb(220, 54, 46)",
    function: void 0,
    subtle: "rgb(117, 117, 117)",
    node: void 0,
    name: "rgb(142, 0, 75)",
    toggle: "rgb(117, 117, 117)"
  },
  dark: {
    base: "#e3e3e3",
    text: void 0,
    number: "rgb(153, 128, 255)",
    boolean: "rgb(153, 128, 255)",
    fnprefix: "rgb(153, 128, 255)",
    bigint: "rgb(171, 171, 171)",
    null: "rgba(227, 227, 227, 0.38)",
    undefined: "rgba(227, 227, 227, 0.38)",
    string: "rgb(92, 213, 251)",
    symbol: "rgb(92, 213, 251)",
    regexp: "rgb(92, 213, 251)",
    function: void 0,
    subtle: "rgb(143, 143, 143)",
    node: "rgb(199, 199, 199)",
    name: "rgb(124, 172, 248)",
    toggle: "rgb(143, 143, 143)"
  }
};
var PART_COLOR_KIND = {
  number: "number",
  bigint: "bigint",
  boolean: "boolean",
  null: "null",
  undefined: "undefined",
  symbol: "symbol"
};
var colorStyle = (color) => color ? { color } : void 0;
var Segments = ({ segments, palette }) => /* @__PURE__ */ (0, import_jsx_runtime6.jsx)(import_jsx_runtime6.Fragment, { children: segments.map((segment, index) => /* @__PURE__ */ (0, import_jsx_runtime6.jsx)("span", { "data-seg-kind": segment.kind, style: colorStyle(palette[segment.kind]), children: segment.text }, index)) });
var ARROW_WIDTH = "1.1em";
var toggleStyle = {
  appearance: "none",
  background: "transparent",
  border: 0,
  paddingTop: 0,
  paddingRight: 0,
  paddingBottom: 0,
  margin: 0,
  font: "inherit",
  color: "inherit",
  textAlign: "left",
  cursor: "pointer",
  // A wrapped preview hangs after the ▶, which sits in the left padding.
  position: "relative",
  display: "inline-block",
  maxWidth: "100%",
  verticalAlign: "top",
  paddingLeft: ARROW_WIDTH,
  whiteSpace: "pre-wrap",
  overflowWrap: "break-word"
};
var ROW_WRAP_STYLE = { whiteSpace: "pre-wrap", overflowWrap: "break-word" };
var Arrow = ({ open, palette }) => /* @__PURE__ */ (0, import_jsx_runtime6.jsx)(
  "span",
  {
    "aria-hidden": "true",
    style: { position: "absolute", left: 0, top: 0, width: ARROW_WIDTH, fontSize: "0.75em", color: palette.toggle },
    children: open ? "\u25BC" : "\u25B6"
  }
);
var isExpandable = (value) => !!value.children && (value.children.length > 0 || !!value.truncated);
var ConsoleValue = ({ value, palette, label }) => {
  const [open, setOpen] = import_react2.default.useState(false);
  if (!isExpandable(value)) {
    return /* @__PURE__ */ (0, import_jsx_runtime6.jsxs)(import_jsx_runtime6.Fragment, { children: [
      label,
      /* @__PURE__ */ (0, import_jsx_runtime6.jsx)(Segments, { segments: value.preview, palette })
    ] });
  }
  const header = open && value.open ? value.open : value.preview;
  return /* @__PURE__ */ (0, import_jsx_runtime6.jsxs)(
    "span",
    {
      "data-console-tree": "",
      style: open ? { display: "inline-block", maxWidth: "100%", verticalAlign: "top" } : void 0,
      children: [
        /* @__PURE__ */ (0, import_jsx_runtime6.jsxs)("button", { type: "button", "aria-expanded": open, onClick: () => setOpen((current) => !current), style: toggleStyle, children: [
          /* @__PURE__ */ (0, import_jsx_runtime6.jsx)(Arrow, { open, palette }),
          label,
          /* @__PURE__ */ (0, import_jsx_runtime6.jsx)(Segments, { segments: header, palette })
        ] }),
        open && /* @__PURE__ */ (0, import_jsx_runtime6.jsxs)("span", { role: "group", style: { display: "block", paddingLeft: ARROW_WIDTH }, children: [
          value.children?.map((child, index) => /* @__PURE__ */ (0, import_jsx_runtime6.jsx)(
            "span",
            {
              style: { display: "block", paddingLeft: isExpandable(child.value) ? 0 : ARROW_WIDTH },
              "data-console-row": "",
              children: /* @__PURE__ */ (0, import_jsx_runtime6.jsx)(
                ConsoleValue,
                {
                  value: child.value,
                  palette,
                  label: child.name === void 0 ? void 0 : /* @__PURE__ */ (0, import_jsx_runtime6.jsxs)(import_jsx_runtime6.Fragment, { children: [
                    /* @__PURE__ */ (0, import_jsx_runtime6.jsx)("span", { "data-seg-kind": "name", style: colorStyle(child.subtle ? palette.subtle : palette.name), children: child.name }),
                    ": "
                  ] })
                }
              )
            },
            index
          )),
          value.truncated && /* @__PURE__ */ (0, import_jsx_runtime6.jsx)("span", { style: { display: "block", paddingLeft: ARROW_WIDTH, color: palette.subtle }, "data-console-row": "", children: "\u2026" })
        ] }),
        open && value.close && /* @__PURE__ */ (0, import_jsx_runtime6.jsx)("span", { style: { display: "block", paddingLeft: ARROW_WIDTH }, "data-console-row": "", children: /* @__PURE__ */ (0, import_jsx_runtime6.jsx)(Segments, { segments: value.close, palette }) })
      ]
    }
  );
};
var renderLogText = (log, themeMode) => {
  if (log.type !== "log" || !log.parts || log.parts.length === 0) return log.content;
  const palette = CHROME_PALETTES[themeMode === "dark" ? "dark" : "light"];
  return log.parts.map((part, index) => {
    const colorKind = PART_COLOR_KIND[part.kind];
    return /* @__PURE__ */ (0, import_jsx_runtime6.jsxs)(import_react2.default.Fragment, { children: [
      index > 0 && " ",
      /* @__PURE__ */ (0, import_jsx_runtime6.jsx)("span", { "data-log-kind": part.kind, style: colorStyle(colorKind && palette[colorKind]), children: part.value ? /* @__PURE__ */ (0, import_jsx_runtime6.jsx)(ConsoleValue, { value: part.value, palette }) : part.text })
    ] }, index);
  });
};
var Console = import_react2.default.memo(function Console2({
  logs,
  onClear,
  themeMode,
  className = ""
}) {
  return /* @__PURE__ */ (0, import_jsx_runtime6.jsxs)("div", { className: `flex flex-col h-full w-full overflow-hidden ${className} ${themeMode === "dark" ? "bg-[#1e1e1e]" : "bg-gray-50"}`, children: [
    /* @__PURE__ */ (0, import_jsx_runtime6.jsxs)("div", { className: `flex items-center justify-between px-3 py-1 shrink-0 border-b ${themeMode === "dark" ? "border-white/10 bg-[#252526]" : "border-gray-200 bg-gray-100"}`, children: [
      /* @__PURE__ */ (0, import_jsx_runtime6.jsxs)("div", { className: "flex items-center gap-2 text-xs font-semibold opacity-70", children: [
        /* @__PURE__ */ (0, import_jsx_runtime6.jsx)(import_lucide_react3.Terminal, { className: "w-3 h-3" }),
        /* @__PURE__ */ (0, import_jsx_runtime6.jsxs)("span", { children: [
          "Console (",
          logs.length,
          ")"
        ] })
      ] }),
      /* @__PURE__ */ (0, import_jsx_runtime6.jsx)(Button, { variant: "ghost", onClick: onClear, className: "!p-1 h-6 w-6", title: "Clear Console", children: /* @__PURE__ */ (0, import_jsx_runtime6.jsx)(import_lucide_react3.Ban, { className: "w-3 h-3" }) })
    ] }),
    /* @__PURE__ */ (0, import_jsx_runtime6.jsxs)(
      "div",
      {
        className: `flex-1 overflow-y-auto p-2 font-mono text-xs space-y-1 ${themeMode === "dark" ? "text-gray-300" : "text-gray-700"}`,
        children: [
          logs.length === 0 && /* @__PURE__ */ (0, import_jsx_runtime6.jsx)("div", { className: "h-full flex flex-col items-center justify-center opacity-30 select-none", children: /* @__PURE__ */ (0, import_jsx_runtime6.jsx)("span", { className: "italic", children: "No output" }) }),
          logs.map((log, i) => /* @__PURE__ */ (0, import_jsx_runtime6.jsxs)("div", { "data-console-message": "", style: log.type === "log" ? { ...ROW_WRAP_STYLE, color: CHROME_PALETTES[themeMode === "dark" ? "dark" : "light"].base } : ROW_WRAP_STYLE, className: `
            border-b border-transparent hover:bg-black/5 dark:hover:bg-white/5 px-1 py-0.5
            ${log.type === "error" ? "text-red-500 bg-red-500/5" : ""}
            ${log.type === "warn" ? "text-yellow-500 bg-yellow-500/5" : ""}
          `, children: [
            /* @__PURE__ */ (0, import_jsx_runtime6.jsx)("span", { className: "opacity-50 mr-2 select-none", children: ">" }),
            renderLogText(log, themeMode)
          ] }, i))
        ]
      }
    )
  ] });
});

// components/OutputFrame.tsx
var import_lucide_react4 = require("lucide-react");
var import_jsx_runtime7 = require("react/jsx-runtime");
var MAX_CONSOLE_LOGS = 500;
var appendLog = (prev, entry) => prev.length >= MAX_CONSOLE_LOGS ? [...prev.slice(-(MAX_CONSOLE_LOGS - 1)), entry] : [...prev, entry];
var OutputFrame = ({
  runTrigger,
  code,
  themeMode,
  environmentMode,
  fixtureHtml,
  fixtureCss,
  mockApi,
  isBlurred = false,
  isPredictionMode = false,
  debugMode = false,
  onExecutionComplete,
  onRuntimeStatus,
  stopTrigger = 0,
  retryTrigger = 0,
  pythonInput = "",
  pythonFallbackUrl
}) => {
  const iframeRef = (0, import_react3.useRef)(null);
  const programInputId = (0, import_react3.useId)();
  const containerRef = (0, import_react3.useRef)(null);
  const channelRef = (0, import_react3.useRef)(null);
  const executionRef = (0, import_react3.useRef)({ code, environmentMode, fixtureHtml, fixtureCss, mockApi, debugMode });
  const latestExecutionIdRef = (0, import_react3.useRef)(null);
  const [logs, setLogs] = (0, import_react3.useState)([]);
  const [consoleHeight, setConsoleHeight] = (0, import_react3.useState)(150);
  const [isDragging, setIsDragging] = (0, import_react3.useState)(false);
  const isPython = environmentMode === "python";
  const isHeadless = environmentMode === "node-js" || environmentMode === "node-ts" || isPython;
  const [programInput, setProgramInput] = (0, import_react3.useState)(pythonInput);
  const programInputRef = (0, import_react3.useRef)(programInput);
  const mockApiEnabled = isMockApiEnabled(environmentMode, mockApi);
  const iframeReadyRef = (0, import_react3.useRef)(false);
  const pendingReactRunRef = (0, import_react3.useRef)(null);
  const isStaticHtmlMode = environmentMode === "html" || environmentMode === "html-css";
  const addSystemLog = (0, import_react3.useCallback)((msg, type = "log") => {
    setLogs((prev) => appendLog(prev, {
      type,
      content: `[System] ${msg}`,
      timestamp: Date.now()
    }));
  }, []);
  const sandboxHtml = (0, import_react3.useMemo)(
    () => getSandboxHtml(environmentMode, isPredictionMode, { mockApiEnabled }),
    [environmentMode, isPredictionMode, mockApiEnabled]
  );
  (0, import_react3.useEffect)(() => {
    executionRef.current = { code, environmentMode, fixtureHtml, fixtureCss, mockApi, debugMode };
  }, [code, environmentMode, fixtureHtml, fixtureCss, mockApi, debugMode]);
  const handleKernelMessage = (0, import_react3.useCallback)((data) => {
    if (!data || typeof data !== "object") return;
    const { type, payload } = data;
    if (type === "CONSOLE_LOG" || type === "RUNTIME_ERROR" || type === "CONSOLE_WARN") {
      setLogs((prev) => appendLog(prev, {
        type: type === "RUNTIME_ERROR" ? "error" : type === "CONSOLE_WARN" ? "warn" : "log",
        content: payload,
        parts: toLogParts(data.parts),
        timestamp: Date.now()
      }));
    } else if (type === "READY_SIGNAL" && debugMode) {
      addSystemLog("Sandbox Iframe Ready Signal Received via MessageChannel.");
    } else if (type === "RUNTIME_STATUS" && isPython && payload && typeof payload.state === "string") {
      if (debugMode && payload.detail) addSystemLog(`Python runtime: ${payload.detail}`, "warn");
      onRuntimeStatus?.(payload);
    } else if (type === "EXECUTION_COMPLETE" && (mockApiEnabled || isPython) && payload?.executionId === latestExecutionIdRef.current) {
      onExecutionComplete?.();
    }
  }, [debugMode, addSystemLog, mockApiEnabled, isPython, onExecutionComplete, onRuntimeStatus]);
  const kernelMessageRef = (0, import_react3.useRef)(handleKernelMessage);
  (0, import_react3.useEffect)(() => {
    kernelMessageRef.current = handleKernelMessage;
  }, [handleKernelMessage]);
  const pythonAssetsSentRef = (0, import_react3.useRef)(false);
  const sendPythonAssets = (0, import_react3.useCallback)(() => {
    const target = iframeRef.current?.contentWindow;
    if (!target) return;
    const isCurrent = () => iframeRef.current?.contentWindow === target;
    loadPythonAssets(pythonFallbackUrl).then((assets) => {
      if (!isCurrent()) return;
      pythonAssetsSentRef.current = true;
      postSandboxAssets(target, assets);
    }, (error) => {
      if (!isCurrent()) return;
      const status = { state: "failed", message: PYTHON_DOWNLOAD_FAILED, detail: error.message };
      kernelMessageRef.current({ type: "RUNTIME_STATUS", payload: status });
      kernelMessageRef.current({ type: "RUNTIME_ERROR", payload: PYTHON_DOWNLOAD_FAILED });
    });
  }, [pythonFallbackUrl]);
  const runtimeStatusRef = (0, import_react3.useRef)(onRuntimeStatus);
  (0, import_react3.useEffect)(() => {
    runtimeStatusRef.current = onRuntimeStatus;
  }, [onRuntimeStatus]);
  (0, import_react3.useEffect)(() => {
    iframeReadyRef.current = false;
    latestExecutionIdRef.current = null;
    pendingReactRunRef.current = null;
    if (environmentMode === "python") runtimeStatusRef.current?.({ state: "loading" });
    return () => {
      channelRef.current?.port1.close();
      channelRef.current = null;
      iframeReadyRef.current = false;
      latestExecutionIdRef.current = null;
      pendingReactRunRef.current = null;
    };
  }, [environmentMode, isPredictionMode, mockApiEnabled]);
  (0, import_react3.useEffect)(() => {
    if (runTrigger > 0) {
      const execution = executionRef.current;
      setLogs([]);
      if (execution.debugMode) addSystemLog("Attempting to execute code...");
      if (iframeRef.current?.contentWindow) {
        const executionUsesFetch = isMockApiEnabled(execution.environmentMode, execution.mockApi);
        if (execution.environmentMode === "react-app" && !iframeReadyRef.current) {
          pendingReactRunRef.current = { execution, id: runTrigger };
          return;
        }
        if (execution.environmentMode === "python") {
          latestExecutionIdRef.current = runTrigger;
          executeCodeInSandbox(iframeRef.current.contentWindow, execution.code, {
            stdin: programInputRef.current
          }, runTrigger);
          if (execution.debugMode) addSystemLog("EXECUTE message dispatched.");
          return;
        }
        if (executionUsesFetch) latestExecutionIdRef.current = runTrigger;
        const hasDomFixture = execution.environmentMode === "dom" && (execution.fixtureHtml !== void 0 || execution.fixtureCss !== void 0);
        if (hasDomFixture) {
          executeCodeInSandbox(iframeRef.current.contentWindow, execution.code, {
            fixtureHtml: execution.fixtureHtml,
            fixtureCss: execution.fixtureCss
          });
        } else if (executionUsesFetch) {
          executeCodeInSandbox(iframeRef.current.contentWindow, execution.code, {
            mockApi: execution.mockApi
          }, runTrigger);
        } else {
          executeCodeInSandbox(iframeRef.current.contentWindow, execution.code);
        }
        if (execution.debugMode) addSystemLog("EXECUTE message dispatched.");
      } else if (execution.debugMode) {
        addSystemLog("FAILED: iframe.contentWindow is null.", "error");
      }
    }
  }, [runTrigger, addSystemLog]);
  (0, import_react3.useEffect)(() => {
    if (stopTrigger > 0 && isPython && iframeRef.current?.contentWindow) {
      postSandboxControl(iframeRef.current.contentWindow, "STOP");
    }
  }, [stopTrigger, isPython]);
  (0, import_react3.useEffect)(() => {
    if (retryTrigger > 0 && isPython && iframeRef.current?.contentWindow) {
      if (pythonAssetsSentRef.current) postSandboxControl(iframeRef.current.contentWindow, "RETRY");
      else sendPythonAssets();
    }
  }, [retryTrigger, isPython, sendPythonAssets]);
  (0, import_react3.useEffect)(() => {
    if (iframeRef.current?.contentWindow) {
      iframeRef.current.contentWindow.postMessage({ type: "THEME", mode: themeMode }, "*");
    }
  }, [themeMode]);
  (0, import_react3.useEffect)(() => {
    if (!isStaticHtmlMode) return;
    const timer = setTimeout(() => {
      if (iframeRef.current?.contentWindow) {
        executeCodeInSandbox(iframeRef.current.contentWindow, code);
      }
    }, 500);
    return () => clearTimeout(timer);
  }, [code, isStaticHtmlMode]);
  const handleIframeLoad = () => {
    if (debugMode) addSystemLog('Iframe "onLoad" event fired.');
    if (!iframeRef.current?.contentWindow) return;
    channelRef.current?.port1.close();
    const channel = new MessageChannel();
    channelRef.current = channel;
    channel.port1.onmessage = (event) => kernelMessageRef.current(event.data);
    iframeRef.current.contentWindow.postMessage({ type: "INIT_PORT" }, "*", [channel.port2]);
    iframeRef.current.contentWindow.postMessage({ type: "THEME", mode: themeMode }, "*");
    iframeReadyRef.current = true;
    if (isPython) {
      pythonAssetsSentRef.current = false;
      sendPythonAssets();
    }
    const pendingRun = pendingReactRunRef.current;
    if (pendingRun) {
      pendingReactRunRef.current = null;
      if (isMockApiEnabled(pendingRun.execution.environmentMode, pendingRun.execution.mockApi)) {
        latestExecutionIdRef.current = pendingRun.id;
        executeCodeInSandbox(iframeRef.current.contentWindow, pendingRun.execution.code, {
          mockApi: pendingRun.execution.mockApi
        }, pendingRun.id);
      } else {
        executeCodeInSandbox(iframeRef.current.contentWindow, pendingRun.execution.code);
      }
    }
    if (isStaticHtmlMode) executeCodeInSandbox(iframeRef.current.contentWindow, code);
    if (debugMode) addSystemLog("Channel Ports initialized.");
  };
  const handlePointerDown = (e) => {
    e.preventDefault();
    setIsDragging(true);
  };
  const handlePointerMove = (0, import_react3.useCallback)((e) => {
    if (!isDragging || !containerRef.current) return;
    const containerRect = containerRef.current.getBoundingClientRect();
    const relativeY = e.clientY - containerRect.top;
    const newHeight = containerRect.height - relativeY;
    setConsoleHeight(Math.max(30, Math.min(containerRect.height * 0.8, newHeight)));
  }, [isDragging]);
  const handlePointerUp = (0, import_react3.useCallback)(() => setIsDragging(false), []);
  (0, import_react3.useEffect)(() => {
    if (isDragging) {
      window.addEventListener("pointermove", handlePointerMove);
      window.addEventListener("pointerup", handlePointerUp);
      window.addEventListener("pointercancel", handlePointerUp);
      document.body.style.cursor = "row-resize";
    } else {
      window.removeEventListener("pointermove", handlePointerMove);
      window.removeEventListener("pointerup", handlePointerUp);
      window.removeEventListener("pointercancel", handlePointerUp);
      document.body.style.cursor = "";
    }
    return () => {
      window.removeEventListener("pointermove", handlePointerMove);
      window.removeEventListener("pointerup", handlePointerUp);
      window.removeEventListener("pointercancel", handlePointerUp);
    };
  }, [isDragging, handlePointerMove, handlePointerUp]);
  return /* @__PURE__ */ (0, import_jsx_runtime7.jsx)(
    PreviewContainer,
    {
      themeMode,
      isReady: isStaticHtmlMode || runTrigger > 0,
      overlayMessage: isBlurred ? "Make your Prediction" : void 0,
      children: /* @__PURE__ */ (0, import_jsx_runtime7.jsxs)("div", { ref: containerRef, className: "w-full h-full flex flex-col relative", children: [
        !isHeadless && /* @__PURE__ */ (0, import_jsx_runtime7.jsx)("div", { className: "flex-1 min-h-0 relative", children: /* @__PURE__ */ (0, import_jsx_runtime7.jsx)(
          "iframe",
          {
            ref: iframeRef,
            srcDoc: sandboxHtml,
            title: "Code Output",
            sandbox: SANDBOX_ATTRIBUTES,
            className: `w-full h-full border-none ${isDragging ? "pointer-events-none" : ""}`,
            onLoad: handleIframeLoad
          },
          `${environmentMode}-${isPredictionMode}-${mockApiEnabled}`
        ) }),
        !isHeadless && !isStaticHtmlMode && /* @__PURE__ */ (0, import_jsx_runtime7.jsx)(
          "div",
          {
            onPointerDown: handlePointerDown,
            className: `h-3 touch-none shrink-0 flex items-center justify-center cursor-row-resize z-10 hover:bg-blue-500 hover:text-white transition-colors ${themeMode === "dark" ? "bg-[#252526] text-gray-600 border-t border-b border-black/20" : "bg-gray-100 text-gray-400 border-t border-b border-gray-200"}`,
            children: /* @__PURE__ */ (0, import_jsx_runtime7.jsx)(import_lucide_react4.GripHorizontal, { className: "w-3 h-3" })
          }
        ),
        isPython && /* @__PURE__ */ (0, import_jsx_runtime7.jsxs)("div", { className: `shrink-0 px-3 py-2 border-b ${themeMode === "dark" ? "bg-[#1e1e1e] border-white/10" : "bg-white border-gray-200"}`, children: [
          /* @__PURE__ */ (0, import_jsx_runtime7.jsx)("label", { htmlFor: programInputId, className: "block text-[10px] font-bold uppercase tracking-wider opacity-60 mb-1", children: "Program input \u2014 one line per input()" }),
          /* @__PURE__ */ (0, import_jsx_runtime7.jsx)(
            "textarea",
            {
              id: programInputId,
              value: programInput,
              onChange: (event) => {
                programInputRef.current = event.target.value;
                setProgramInput(event.target.value);
              },
              rows: 3,
              spellCheck: false,
              placeholder: "Type the answers your program will read, one per line",
              className: `w-full resize-y p-2 rounded border font-mono text-xs outline-none focus:ring-1 focus:ring-blue-500 ${themeMode === "dark" ? "bg-black/20 border-white/10 text-white" : "bg-white border-gray-200 text-gray-900"}`
            }
          )
        ] }),
        !isStaticHtmlMode && /* @__PURE__ */ (0, import_jsx_runtime7.jsx)("div", { style: isPython ? void 0 : { height: isHeadless ? "100%" : consoleHeight }, className: isPython ? "flex-1 min-h-0" : "shrink-0 min-h-0", children: /* @__PURE__ */ (0, import_jsx_runtime7.jsx)(Console, { logs, onClear: () => setLogs([]), themeMode }) }),
        isHeadless && /* @__PURE__ */ (0, import_jsx_runtime7.jsx)(
          "iframe",
          {
            ref: iframeRef,
            srcDoc: sandboxHtml,
            title: "Headless Execution",
            sandbox: SANDBOX_ATTRIBUTES,
            className: "hidden",
            onLoad: handleIframeLoad
          },
          `headless-${environmentMode}-${isPredictionMode}-${mockApiEnabled}`
        )
      ] })
    }
  );
};

// components/ServerOutput.tsx
var import_react4 = require("react");
var import_lucide_react5 = require("lucide-react");
var import_jsx_runtime8 = require("react/jsx-runtime");
var MAX_CONSOLE_LOGS2 = 500;
var appendLog2 = (prev, entry) => prev.length >= MAX_CONSOLE_LOGS2 ? [...prev.slice(-(MAX_CONSOLE_LOGS2 - 1)), entry] : [...prev, entry];
var ServerOutput = ({
  runTrigger,
  code,
  themeMode,
  environmentMode,
  isBlurred = false,
  debugMode = false,
  onTriggerRun,
  sendTrigger = 0
}) => {
  const iframeRef = (0, import_react4.useRef)(null);
  const containerRef = (0, import_react4.useRef)(null);
  const channelRef = (0, import_react4.useRef)(null);
  const [logs, setLogs] = (0, import_react4.useState)([]);
  const [route, setRoute] = (0, import_react4.useState)("/");
  const [method] = (0, import_react4.useState)("GET");
  const [response, setResponse] = (0, import_react4.useState)(null);
  const [pendingRequest, setPendingRequest] = (0, import_react4.useState)(null);
  const [isLoading, setIsLoading] = (0, import_react4.useState)(false);
  const [serverReady, setServerReady] = (0, import_react4.useState)(false);
  const [runtimeError, setRuntimeError] = (0, import_react4.useState)(null);
  const startupTimeoutRef = (0, import_react4.useRef)(null);
  const requestTimeoutRef = (0, import_react4.useRef)(null);
  const [consoleHeight, setConsoleHeight] = (0, import_react4.useState)(150);
  const [isDragging, setIsDragging] = (0, import_react4.useState)(false);
  const addSystemLog = (0, import_react4.useCallback)((msg) => {
    setLogs((prev) => appendLog2(prev, { type: "log", content: `[System] ${msg}`, timestamp: Date.now() }));
  }, []);
  const clearConsole = (0, import_react4.useCallback)(() => setLogs([]), []);
  const sendSimulatedRequest = (0, import_react4.useCallback)((reqMethod, reqUrl) => {
    if (!channelRef.current) return;
    const requestPayload = {
      type: "SIMULATE_REQUEST",
      payload: { method: reqMethod, url: reqUrl }
    };
    if (debugMode) addSystemLog(`Sending Request: ${reqMethod} ${reqUrl}`);
    channelRef.current.port1.postMessage(requestPayload);
  }, [debugMode, addSystemLog]);
  const handleSandboxMessage = (0, import_react4.useCallback)((data) => {
    if (!data || typeof data !== "object") return;
    const { type, payload } = data;
    switch (type) {
      case "SERVER_READY":
        setServerReady(true);
        setRuntimeError(null);
        addSystemLog("Server signaled ready.");
        setPendingRequest((prev) => {
          if (prev) {
            sendSimulatedRequest(prev.method, prev.url);
            return null;
          }
          return null;
        });
        break;
      case "REQUEST_COMPLETE":
        setResponse(payload);
        setIsLoading(false);
        if (debugMode) addSystemLog(`Request Success: Status ${payload.status}`);
        break;
      case "RUNTIME_ERROR":
        setRuntimeError(payload);
        setIsLoading(false);
        setPendingRequest(null);
        setLogs((prev) => appendLog2(prev, {
          type: "error",
          content: payload,
          parts: toLogParts(data.parts),
          timestamp: Date.now()
        }));
        setServerReady(false);
        break;
      case "CONSOLE_LOG":
      case "CONSOLE_WARN":
        setLogs((prev) => appendLog2(prev, {
          type: type === "CONSOLE_WARN" ? "warn" : "log",
          content: payload,
          parts: toLogParts(data.parts),
          timestamp: Date.now()
        }));
        break;
      case "CONSOLE_CLEAR":
        clearConsole();
        break;
      case "READY_SIGNAL":
        if (debugMode) addSystemLog("Sandbox established MessageChannel port.");
        break;
    }
  }, [debugMode, addSystemLog, clearConsole, sendSimulatedRequest]);
  const sandboxMessageRef = (0, import_react4.useRef)(handleSandboxMessage);
  (0, import_react4.useEffect)(() => {
    sandboxMessageRef.current = handleSandboxMessage;
  }, [handleSandboxMessage]);
  (0, import_react4.useEffect)(() => () => {
    channelRef.current?.port1.close();
    channelRef.current = null;
  }, []);
  (0, import_react4.useEffect)(() => {
    const globalListener = (event) => {
      if (event.source !== iframeRef.current?.contentWindow) return;
      if (event.data && typeof event.data === "object" && event.data.type) {
        sandboxMessageRef.current(event.data);
      }
    };
    window.addEventListener("message", globalListener);
    return () => window.removeEventListener("message", globalListener);
  }, []);
  const sandboxHtml = (0, import_react4.useMemo)(() => {
    return getSandboxHtml(environmentMode);
  }, [environmentMode]);
  (0, import_react4.useEffect)(() => {
    if (runTrigger > 0 && iframeRef.current?.contentWindow) {
      setServerReady(false);
      setResponse(null);
      setRuntimeError(null);
      setLogs([]);
      setPendingRequest((prev) => {
        if (!prev) {
          setIsLoading(true);
          return { method, url: route };
        }
        return prev;
      });
      if (debugMode) addSystemLog("Executing server code...");
      executeCodeInSandbox(iframeRef.current.contentWindow, code);
    }
  }, [runTrigger, code, debugMode, addSystemLog, method, route]);
  (0, import_react4.useEffect)(() => {
    if (iframeRef.current?.contentWindow) {
      iframeRef.current.contentWindow.postMessage({ type: "THEME", mode: themeMode }, "*");
    }
  }, [themeMode]);
  const handleIframeLoad = () => {
    if (debugMode) addSystemLog("Server Iframe loaded.");
    if (!iframeRef.current?.contentWindow) return;
    channelRef.current?.port1.close();
    const channel = new MessageChannel();
    channelRef.current = channel;
    channel.port1.onmessage = (event) => sandboxMessageRef.current(event.data);
    iframeRef.current.contentWindow.postMessage({ type: "INIT_PORT" }, "*", [channel.port2]);
    iframeRef.current.contentWindow.postMessage({ type: "THEME", mode: themeMode }, "*");
  };
  const handleSendClick = () => {
    setIsLoading(true);
    setResponse(null);
    setRuntimeError(null);
    setPendingRequest({ method, url: route });
    if (onTriggerRun) {
      onTriggerRun();
    } else {
      console.warn("ServerOutput: onTriggerRun prop missing");
    }
  };
  const sendClickRef = (0, import_react4.useRef)(handleSendClick);
  const canSendRef = (0, import_react4.useRef)(false);
  (0, import_react4.useEffect)(() => {
    sendClickRef.current = handleSendClick;
    canSendRef.current = !isLoading && !isBlurred;
  });
  const lastSendTriggerRef = (0, import_react4.useRef)(sendTrigger);
  (0, import_react4.useEffect)(() => {
    if (sendTrigger === lastSendTriggerRef.current) return;
    lastSendTriggerRef.current = sendTrigger;
    if (sendTrigger > 0 && canSendRef.current) sendClickRef.current();
  }, [sendTrigger]);
  (0, import_react4.useEffect)(() => {
    if (!isLoading || !pendingRequest || serverReady || runtimeError) {
      if (startupTimeoutRef.current) {
        window.clearTimeout(startupTimeoutRef.current);
        startupTimeoutRef.current = null;
      }
      return;
    }
    startupTimeoutRef.current = window.setTimeout(() => {
      setIsLoading(false);
      setPendingRequest(null);
      setServerReady(false);
      setRuntimeError("Server startup timed out. For Express, ensure your code calls app.listen(...). For Hono, export default app (or call app.fire/app.listen).");
      addSystemLog("Server startup timed out while waiting for SERVER_READY.");
    }, 5e3);
    return () => {
      if (startupTimeoutRef.current) {
        window.clearTimeout(startupTimeoutRef.current);
        startupTimeoutRef.current = null;
      }
    };
  }, [isLoading, pendingRequest, serverReady, runtimeError, addSystemLog]);
  (0, import_react4.useEffect)(() => {
    if (!isLoading || pendingRequest || runtimeError) {
      if (requestTimeoutRef.current) {
        window.clearTimeout(requestTimeoutRef.current);
        requestTimeoutRef.current = null;
      }
      return;
    }
    requestTimeoutRef.current = window.setTimeout(() => {
      setIsLoading(false);
      setRuntimeError("Request timed out. Check that your route handler sends a response: res.send()/res.json() for Express, or return a Response for Hono.");
      addSystemLog("Request timed out while waiting for REQUEST_COMPLETE.");
    }, 1e4);
    return () => {
      if (requestTimeoutRef.current) {
        window.clearTimeout(requestTimeoutRef.current);
        requestTimeoutRef.current = null;
      }
    };
  }, [isLoading, pendingRequest, runtimeError, addSystemLog]);
  const handlePointerDown = (e) => {
    e.preventDefault();
    setIsDragging(true);
  };
  const handlePointerMove = (0, import_react4.useCallback)((e) => {
    if (!isDragging || !containerRef.current) return;
    const containerRect = containerRef.current.getBoundingClientRect();
    const relativeY = e.clientY - containerRect.top;
    const newHeight = containerRect.height - relativeY;
    setConsoleHeight(Math.max(30, Math.min(containerRect.height * 0.8, newHeight)));
  }, [isDragging]);
  const handlePointerUp = (0, import_react4.useCallback)(() => setIsDragging(false), []);
  (0, import_react4.useEffect)(() => {
    if (isDragging) {
      window.addEventListener("pointermove", handlePointerMove);
      window.addEventListener("pointerup", handlePointerUp);
      window.addEventListener("pointercancel", handlePointerUp);
    } else {
      window.removeEventListener("pointermove", handlePointerMove);
      window.removeEventListener("pointerup", handlePointerUp);
      window.removeEventListener("pointercancel", handlePointerUp);
    }
    return () => {
      window.removeEventListener("pointermove", handlePointerMove);
      window.removeEventListener("pointerup", handlePointerUp);
      window.removeEventListener("pointercancel", handlePointerUp);
    };
  }, [isDragging, handlePointerMove, handlePointerUp]);
  const isReady = runTrigger > 0;
  return /* @__PURE__ */ (0, import_jsx_runtime8.jsxs)("div", { className: "flex flex-col h-full w-full gap-2", children: [
    /* @__PURE__ */ (0, import_jsx_runtime8.jsxs)("div", { className: `flex items-center gap-2 p-2 rounded-md border transition-colors ${themeMode === "dark" ? "bg-[#252526] border-white/10" : "bg-white border-gray-200"}`, children: [
      /* @__PURE__ */ (0, import_jsx_runtime8.jsx)("div", { className: `px-3 py-1.5 rounded text-xs font-bold tracking-wider ${themeMode === "dark" ? "bg-blue-900/50 text-blue-400" : "bg-blue-100 text-blue-700"}`, children: method }),
      /* @__PURE__ */ (0, import_jsx_runtime8.jsx)(
        "input",
        {
          type: "text",
          value: route,
          onChange: (e) => setRoute(e.target.value),
          placeholder: "/api/inventory",
          className: `flex-1 bg-transparent border-none outline-none text-sm font-mono ${themeMode === "dark" ? "text-white placeholder-gray-600" : "text-gray-800 placeholder-gray-400"}`,
          onKeyDown: (e) => e.key === "Enter" && handleSendClick()
        }
      ),
      /* @__PURE__ */ (0, import_jsx_runtime8.jsx)(
        Button,
        {
          onClick: handleSendClick,
          disabled: isLoading || isBlurred,
          className: "!py-1 !px-3 h-8 text-xs",
          title: "Restart Server & Send Request",
          children: isLoading ? pendingRequest ? "Starting..." : "Sending..." : "Send"
        }
      )
    ] }),
    /* @__PURE__ */ (0, import_jsx_runtime8.jsx)(PreviewContainer, { themeMode, isReady, overlayMessage: isBlurred ? "Make your Prediction" : void 0, children: /* @__PURE__ */ (0, import_jsx_runtime8.jsxs)("div", { ref: containerRef, className: "flex flex-col h-full relative", children: [
      isLoading && /* @__PURE__ */ (0, import_jsx_runtime8.jsxs)("div", { className: "absolute top-2 right-2 z-10 flex items-center gap-2 px-3 py-1 rounded-full bg-blue-500/10 border border-blue-500/20 text-blue-500 text-xs shadow-lg backdrop-blur-md", children: [
        /* @__PURE__ */ (0, import_jsx_runtime8.jsx)(import_lucide_react5.Clock, { className: "w-3 h-3 animate-pulse" }),
        /* @__PURE__ */ (0, import_jsx_runtime8.jsx)("span", { children: pendingRequest ? "Starting Server..." : "Processing..." })
      ] }),
      /* @__PURE__ */ (0, import_jsx_runtime8.jsx)("div", { className: `flex-1 overflow-auto p-4 font-mono text-sm ${themeMode === "dark" ? "bg-[#1e1e1e]" : "bg-gray-50"}`, children: runtimeError ? /* @__PURE__ */ (0, import_jsx_runtime8.jsxs)("div", { className: "p-4 border border-red-500/20 rounded bg-red-500/5 text-red-400", children: [
        /* @__PURE__ */ (0, import_jsx_runtime8.jsxs)("div", { className: "flex items-center gap-2 text-red-500 font-bold mb-2", children: [
          /* @__PURE__ */ (0, import_jsx_runtime8.jsx)(import_lucide_react5.AlertCircle, { className: "w-4 h-4" }),
          /* @__PURE__ */ (0, import_jsx_runtime8.jsx)("span", { children: "Runtime Error" })
        ] }),
        /* @__PURE__ */ (0, import_jsx_runtime8.jsx)("pre", { className: "whitespace-pre-wrap break-all", children: runtimeError })
      ] }) : response ? /* @__PURE__ */ (0, import_jsx_runtime8.jsxs)("div", { className: "animate-in fade-in slide-in-from-top-2 duration-300", children: [
        /* @__PURE__ */ (0, import_jsx_runtime8.jsx)("div", { className: "flex items-center justify-between mb-4 pb-2 border-b border-dashed border-gray-500/20", children: /* @__PURE__ */ (0, import_jsx_runtime8.jsxs)("span", { className: `font-bold ${response.status < 300 ? "text-green-500" : "text-red-500"}`, children: [
          response.status,
          " ",
          response.status === 200 ? "OK" : ""
        ] }) }),
        /* @__PURE__ */ (0, import_jsx_runtime8.jsx)("pre", { className: `${themeMode === "dark" ? "text-blue-300" : "text-blue-700"}`, children: JSON.stringify(response.data, null, 2) })
      ] }) : /* @__PURE__ */ (0, import_jsx_runtime8.jsxs)("div", { className: "h-full flex flex-col items-center justify-center opacity-20", children: [
        /* @__PURE__ */ (0, import_jsx_runtime8.jsx)(import_lucide_react5.Server, { className: "w-12 h-12 mb-2" }),
        /* @__PURE__ */ (0, import_jsx_runtime8.jsx)("p", { children: "Server Standby" })
      ] }) }),
      /* @__PURE__ */ (0, import_jsx_runtime8.jsx)("div", { onPointerDown: handlePointerDown, className: `h-3 touch-none shrink-0 flex items-center justify-center cursor-row-resize ${themeMode === "dark" ? "bg-[#252526] text-gray-600 border-t border-b border-black/20" : "bg-gray-100 text-gray-400 border-t border-b border-gray-200"}`, children: /* @__PURE__ */ (0, import_jsx_runtime8.jsx)(import_lucide_react5.GripHorizontal, { className: "w-3 h-3" }) }),
      /* @__PURE__ */ (0, import_jsx_runtime8.jsx)("div", { style: { height: consoleHeight }, className: "shrink-0 min-h-0", children: /* @__PURE__ */ (0, import_jsx_runtime8.jsx)(Console, { logs, onClear: clearConsole, themeMode }) }),
      /* @__PURE__ */ (0, import_jsx_runtime8.jsx)(
        "iframe",
        {
          ref: iframeRef,
          srcDoc: sandboxHtml,
          title: "Server Execution",
          sandbox: SANDBOX_ATTRIBUTES,
          className: "hidden",
          onLoad: handleIframeLoad
        },
        `server-${environmentMode}`
      )
    ] }) })
  ] });
};

// components/runHotkeys.ts
var isRunHotkey = (event) => {
  if (!(event.metaKey || event.ctrlKey) || event.altKey || event.shiftKey) return false;
  const key = event.key.toLowerCase();
  return key === "s" || key === "r";
};
var isApplePlatform = () => typeof navigator !== "undefined" && /Mac|iPhone|iPad/.test(navigator.platform);
var getRunHotkeyHint = () => isApplePlatform() ? "\u2318S or \u2318R" : "Ctrl+S or Ctrl+R";

// components/useTouchWorkspace.ts
var import_react6 = require("react");

// components/touchPreference.ts
var import_react5 = require("react");
var STORAGE_KEY = "cs_touch_layout";
var listeners = /* @__PURE__ */ new Set();
var memoryChoice = null;
var matches = (query) => typeof window.matchMedia === "function" && window.matchMedia(query).matches;
var isTouchFirst = () => matches("(pointer: coarse)");
var hasTouch = () => matches("(any-pointer: coarse)");
var readChoice = () => {
  try {
    const saved = window.localStorage.getItem(STORAGE_KEY);
    if (saved === "touch" || saved === "desktop") return saved;
  } catch {
  }
  return memoryChoice;
};
function chooseTouchLayout(choice) {
  memoryChoice = choice;
  try {
    window.localStorage.setItem(STORAGE_KEY, choice);
  } catch {
  }
  listeners.forEach((listener) => listener());
}
function subscribe(listener) {
  listeners.add(listener);
  window.addEventListener("storage", listener);
  const query = typeof window.matchMedia === "function" ? window.matchMedia("(pointer: coarse)") : null;
  query?.addEventListener?.("change", listener);
  return () => {
    listeners.delete(listener);
    window.removeEventListener("storage", listener);
    query?.removeEventListener?.("change", listener);
  };
}
function resolveTouch(touchUi) {
  if (touchUi !== "auto") return touchUi === "always";
  const choice = hasTouch() ? readChoice() : null;
  return choice ? choice === "touch" : isTouchFirst();
}
function useTouchPreference(touchUi) {
  const isTouch = (0, import_react5.useSyncExternalStore)(subscribe, () => resolveTouch(touchUi), () => false);
  const canSwitch = (0, import_react5.useSyncExternalStore)(subscribe, () => touchUi === "auto" && hasTouch(), () => false);
  return { isTouch, canSwitch };
}

// components/useTouchWorkspace.ts
var PHONE_WIDTH = 640;
var MIN_KEYBOARD_HEIGHT = 150;
function useTouchWorkspace(ref, touchUi) {
  const { isTouch, canSwitch } = useTouchPreference(touchUi);
  const [isPhone, setIsPhone] = (0, import_react6.useState)(() => isTouch && window.innerWidth < PHONE_WIDTH);
  const [aboveKeyboard, setAboveKeyboard] = (0, import_react6.useState)(null);
  (0, import_react6.useEffect)(() => {
    const element = ref.current;
    if (!isTouch || !element || typeof ResizeObserver !== "function") return;
    const observer = new ResizeObserver(([entry]) => {
      if (entry.contentRect.width > 0) setIsPhone(entry.contentRect.width < PHONE_WIDTH);
    });
    observer.observe(element);
    return () => observer.disconnect();
  }, [ref, isTouch]);
  (0, import_react6.useEffect)(() => {
    const viewport = window.visualViewport;
    if (!isTouch || !viewport) return;
    const update = () => {
      const open = viewport.scale < 1.05 && window.innerHeight - viewport.height > MIN_KEYBOARD_HEIGHT;
      setAboveKeyboard((previous) => {
        if (!open) return null;
        return previous?.top === viewport.offsetTop && previous.height === viewport.height ? previous : { top: viewport.offsetTop, height: viewport.height };
      });
    };
    update();
    viewport.addEventListener("resize", update);
    viewport.addEventListener("scroll", update);
    return () => {
      viewport.removeEventListener("resize", update);
      viewport.removeEventListener("scroll", update);
    };
  }, [isTouch]);
  return { isTouch, canSwitch, isPhone: isTouch && isPhone, aboveKeyboard: isTouch ? aboveKeyboard : null };
}

// runtime/fileBundle.ts
var HTML_CSS_FILE_NAMES = ["index.html", "style.css"];
var HTML_JS_FILE_NAMES = ["index.html", "script.js"];
var HTML_CSS_JS_FILE_NAMES = ["index.html", "style.css", "script.js"];
var REACT_APP_FILE_NAMES = ["App.jsx", "App.css"];
var REACT_COMPONENT_FILE_NAME = /^[A-Z][A-Za-z0-9_-]*\.jsx$/;
var REACT_APP_MAX_JSX_FILES = 3;
var serializeFileBundle = (files) => JSON.stringify({ __csFiles__: 1, files });
var validateReactAppFiles = (candidate) => {
  if (!candidate || typeof candidate !== "object" || Array.isArray(candidate)) {
    throw new Error("React App bundle files must be an object.");
  }
  const source = candidate;
  if (!Object.prototype.hasOwnProperty.call(source, "App.jsx")) {
    throw new Error("React App bundle requires an App.jsx entry file.");
  }
  const componentNames = [];
  for (const fileName of Object.keys(source)) {
    if (fileName === "App.jsx" || fileName === "App.css" || fileName === "index.html") continue;
    if (!REACT_COMPONENT_FILE_NAME.test(fileName)) {
      throw new Error(
        `Unsupported React App file "${fileName}". Component files must be top-level, begin with an uppercase letter, and end in .jsx.`
      );
    }
    componentNames.push(fileName);
  }
  if (componentNames.length + 1 > REACT_APP_MAX_JSX_FILES) {
    throw new Error("React App mode supports App.jsx plus at most two component JSX files.");
  }
  componentNames.sort((left, right) => left.localeCompare(right));
  const fileNames = [
    "App.jsx",
    ...componentNames,
    ...["App.css", "index.html"].filter((name) => Object.prototype.hasOwnProperty.call(source, name))
  ];
  const files = Object.fromEntries(
    fileNames.map((fileName) => [fileName, String(source[fileName] ?? "")])
  );
  return { files, fileNames };
};
var serializeReactAppBundle = (files) => {
  const validated = validateReactAppFiles(files);
  return JSON.stringify({ __csFiles__: 1, files: validated.files });
};
var parseReactAppBundle = (code) => {
  try {
    const parsed = JSON.parse(code);
    if (parsed && parsed.__csFiles__ === 1) {
      return validateReactAppFiles(parsed.files);
    }
  } catch (error) {
    if (error instanceof SyntaxError) {
    } else {
      throw error;
    }
  }
  return validateReactAppFiles({ "App.jsx": code });
};
function parseFileBundle(code, fileNames = HTML_CSS_FILE_NAMES) {
  try {
    const parsed = JSON.parse(code);
    if (parsed && parsed.__csFiles__ === 1 && parsed.files) {
      return Object.fromEntries(
        fileNames.map((fileName) => [fileName, String(parsed.files[fileName] ?? "")])
      );
    }
  } catch {
  }
  const fallbackFileName = fileNames[0];
  return Object.fromEntries(
    fileNames.map((fileName) => [fileName, fileName === fallbackFileName ? code : ""])
  );
}

// components/CodingEnvironment.tsx
var import_jsx_runtime13 = require("react/jsx-runtime");
var BUNDLE_MODE_CONFIG = {
  "html-css": { files: HTML_CSS_FILE_NAMES, hasMediaTab: false },
  "html-js": { files: HTML_JS_FILE_NAMES, hasMediaTab: false },
  "html-js-fetch": { files: HTML_JS_FILE_NAMES, hasMediaTab: false },
  "html-css-js": { files: HTML_CSS_JS_FILE_NAMES, hasMediaTab: false },
  "html-js-css-media": { files: HTML_CSS_JS_FILE_NAMES, hasMediaTab: true }
};
var getDisplayFilename = (mode) => mode === "html" ? "index.html" : mode === "react-app" ? "App.jsx" : mode === "python" ? "main.py" : `${mode}.script`;
var getCodeLanguage = (mode, filename) => {
  if (filename?.endsWith(".html")) return "html";
  if (filename?.endsWith(".css")) return "css";
  if (filename?.endsWith(".js")) return "javascript";
  if (mode === "html") return "html";
  if (mode === "python") return "python";
  if (["typescript", "react-ts", "express-ts", "hono-ts", "node-ts", "p5-ts"].includes(mode)) {
    return "typescript";
  }
  return "javascript";
};
var READY_STATUS = { state: "ready" };
var CodeEditor2 = import_react12.default.lazy(() => Promise.resolve().then(() => (init_CodeEditor(), CodeEditor_exports)).then((module2) => ({
  default: module2.CodeEditor
})));
var CodingEnvironment = ({
  code,
  onChange,
  onRun,
  isRunning,
  runTrigger,
  themeMode,
  environmentMode,
  fixtureHtml,
  fixtureCss,
  mediaAssets,
  enableEmmet = false,
  createTypeScriptWorker,
  mockApi,
  sessionId,
  predictionPrompt,
  debugMode = false,
  onExecutionComplete,
  runtimeStatus = READY_STATUS,
  onRuntimeStatus,
  onStop,
  onRetry,
  stopTrigger = 0,
  retryTrigger = 0,
  pythonInput,
  pythonFallbackUrl,
  runHotkeys = true,
  touchUi = "off"
}) => {
  const [predictionAnswer, setPredictionAnswer] = (0, import_react12.useState)("");
  const [isPredictionLocked, setIsPredictionLocked] = (0, import_react12.useState)(false);
  const [layout, setLayout] = (0, import_react12.useState)("horizontal");
  const [editorRatio, setEditorRatio] = (0, import_react12.useState)(0.5);
  const [isDragging, setIsDragging] = (0, import_react12.useState)(false);
  const [sendTrigger, setSendTrigger] = (0, import_react12.useState)(0);
  const containerRef = (0, import_react12.useRef)(null);
  const rootRef = (0, import_react12.useRef)(null);
  const { isTouch, canSwitch, isPhone, aboveKeyboard } = useTouchWorkspace(rootRef, touchUi);
  const [phonePane, setPhonePane] = (0, import_react12.useState)("code");
  const [isTyping, setIsTyping] = (0, import_react12.useState)(false);
  const isTypingAboveKeyboard = isTouch && isTyping && aboveKeyboard !== null;
  const [isFullScreen, setIsFullScreen] = (0, import_react12.useState)(false);
  (0, import_react12.useEffect)(() => {
    if (!isPhone) setIsFullScreen(false);
    else if (isTypingAboveKeyboard) setIsFullScreen(true);
  }, [isPhone, isTypingAboveKeyboard]);
  const isDocked = isTypingAboveKeyboard || isPhone && isFullScreen;
  const showKeys = isTouch && isTyping && (isPhone || aboveKeyboard !== null || window.self !== window.top);
  const isPredictionFulfilled = !predictionPrompt || predictionAnswer.trim().length > 0;
  const isPredictionSourceMode = !!predictionPrompt || isPredictionLocked;
  const mockApiEnabled = isMockApiEnabled(environmentMode, mockApi);
  const bundleModeConfig = environmentMode in BUNDLE_MODE_CONFIG ? BUNDLE_MODE_CONFIG[environmentMode] : null;
  const reactAppParse = (0, import_react12.useMemo)(
    () => {
      if (environmentMode !== "react-app") return { bundle: null, error: null };
      try {
        return { bundle: parseReactAppBundle(code), error: null };
      } catch (error) {
        return {
          bundle: null,
          error: error instanceof Error ? error.message : String(error)
        };
      }
    },
    [environmentMode, code]
  );
  const reactAppBundle = reactAppParse.bundle;
  const reactAppBundleError = reactAppParse.error;
  const editableBundleFileNames = environmentMode === "react-app" ? reactAppBundle?.fileNames ?? REACT_APP_FILE_NAMES : bundleModeConfig?.files ?? null;
  const isEditableBundleMode = editableBundleFileNames !== null;
  const hasDomFixtures = environmentMode === "dom" && (fixtureHtml !== void 0 || fixtureCss !== void 0);
  const visibleTabs = (0, import_react12.useMemo)(() => {
    if (editableBundleFileNames) {
      return [
        ...editableBundleFileNames,
        ...bundleModeConfig?.hasMediaTab ? ["media"] : [],
        ...mockApiEnabled ? ["api-server"] : []
      ];
    }
    if (environmentMode === "fetch") return ["script.js", "api-server"];
    if (!hasDomFixtures) return ["script.js"];
    return [
      "script.js",
      ...fixtureHtml !== void 0 ? ["index.html"] : [],
      ...fixtureCss !== void 0 ? ["style.css"] : []
    ];
  }, [editableBundleFileNames, bundleModeConfig, environmentMode, mockApiEnabled, hasDomFixtures, fixtureHtml, fixtureCss]);
  const isTabbedMode = visibleTabs.length > 1;
  const [activeTab, setActiveTab] = (0, import_react12.useState)(
    editableBundleFileNames?.[0] ?? "script.js"
  );
  const selectedTab = visibleTabs.includes(activeTab) ? activeTab : visibleTabs[0];
  const selectedFile = selectedTab === "media" || selectedTab === "api-server" ? null : selectedTab;
  const files = (0, import_react12.useMemo)(() => {
    if (reactAppBundle) return reactAppBundle.files;
    if (environmentMode === "react-app") return null;
    return bundleModeConfig ? parseFileBundle(code, bundleModeConfig.files) : null;
  }, [reactAppBundle, environmentMode, bundleModeConfig, code]);
  (0, import_react12.useEffect)(() => {
    if (!visibleTabs.includes(activeTab)) setActiveTab(visibleTabs[0]);
  }, [activeTab, visibleTabs]);
  const editorCode = isEditableBundleMode && files && selectedFile ? files[selectedFile] : hasDomFixtures && selectedFile === "index.html" ? fixtureHtml ?? "" : hasDomFixtures && selectedFile === "style.css" ? fixtureCss ?? "" : code;
  const displayedFilename = isTabbedMode && selectedFile ? selectedFile : getDisplayFilename(environmentMode);
  const displayedLanguage = getCodeLanguage(
    environmentMode,
    isTabbedMode ? selectedFile ?? void 0 : void 0
  );
  const handleEditorChange = (value) => {
    const next = value || "";
    if (isEditableBundleMode && files && selectedFile) {
      const nextFiles = { ...files, [selectedFile]: next };
      onChange(environmentMode === "react-app" ? serializeReactAppBundle(nextFiles) : serializeFileBundle(nextFiles));
    } else if (!hasDomFixtures || selectedFile === "script.js") {
      onChange(next);
    }
  };
  const closeKeyboard = () => {
    if (document.activeElement instanceof HTMLElement) document.activeElement.blur();
  };
  const showPhonePane = (pane) => {
    if (pane === "output") closeKeyboard();
    setPhonePane(pane);
  };
  const handleRunClick = () => {
    if (predictionPrompt) setIsPredictionLocked(true);
    if (isPhone) showPhonePane("output");
    onRun();
  };
  const closeFullScreen = () => {
    closeKeyboard();
    setIsFullScreen(false);
    requestAnimationFrame(() => rootRef.current?.scrollIntoView({ block: "nearest" }));
  };
  const handlePointerDown = (e) => {
    e.preventDefault();
    setIsDragging(true);
  };
  const handlePointerMove = (0, import_react12.useCallback)((e) => {
    if (!isDragging || !containerRef.current) return;
    const rect = containerRef.current.getBoundingClientRect();
    const newRatio = layout === "horizontal" ? (e.clientX - rect.left) / rect.width : (e.clientY - rect.top) / rect.height;
    setEditorRatio(Math.max(0.2, Math.min(0.8, newRatio)));
  }, [isDragging, layout]);
  const handlePointerUp = (0, import_react12.useCallback)(() => setIsDragging(false), []);
  (0, import_react12.useEffect)(() => {
    if (isDragging) {
      window.addEventListener("pointermove", handlePointerMove);
      window.addEventListener("pointerup", handlePointerUp);
      window.addEventListener("pointercancel", handlePointerUp);
    } else {
      window.removeEventListener("pointermove", handlePointerMove);
      window.removeEventListener("pointerup", handlePointerUp);
      window.removeEventListener("pointercancel", handlePointerUp);
    }
    return () => {
      window.removeEventListener("pointermove", handlePointerMove);
      window.removeEventListener("pointerup", handlePointerUp);
      window.removeEventListener("pointercancel", handlePointerUp);
    };
  }, [isDragging, handlePointerMove, handlePointerUp]);
  const isServerMode = environmentMode.startsWith("express") || environmentMode.startsWith("hono");
  const isPython = environmentMode === "python";
  const handleRunHotkey = (event) => {
    if (!isRunHotkey(event)) return;
    event.preventDefault();
    if (event.repeat) return;
    if (isServerMode) {
      setSendTrigger((n) => n + 1);
      return;
    }
    if (isPython && (runtimeStatus.state !== "ready" || isRunning)) return;
    if (isRunning && !mockApiEnabled || !isPredictionFulfilled) return;
    handleRunClick();
  };
  const paneSwitch = /* @__PURE__ */ (0, import_jsx_runtime13.jsx)("div", { className: `flex p-0.5 rounded-lg ${themeMode === "dark" ? "bg-white/10" : "bg-gray-100"}`, children: ["code", "output"].map((pane) => /* @__PURE__ */ (0, import_jsx_runtime13.jsx)(
    "button",
    {
      type: "button",
      "aria-pressed": phonePane === pane,
      onClick: () => showPhonePane(pane),
      className: `h-9 px-4 rounded-md text-sm font-medium ${phonePane === pane ? themeMode === "dark" ? "bg-gray-600 text-white" : "bg-white shadow-sm text-blue-600" : "opacity-60"}`,
      children: pane === "code" ? "Code" : "Output"
    },
    pane
  )) });
  const fileTabs = /* @__PURE__ */ (0, import_jsx_runtime13.jsx)("div", { className: "flex min-w-0 items-center gap-1 overflow-x-auto whitespace-nowrap", children: visibleTabs.map((tab) => {
    const isMediaTab = tab === "media";
    const isApiServerTab = tab === "api-server";
    const isFixtureFile = hasDomFixtures && tab !== "script.js";
    const isReadOnlyTab = isMediaTab || isApiServerTab || isFixtureFile;
    const tabLabel = isMediaTab ? "Media" : isApiServerTab ? "API Server" : tab;
    return /* @__PURE__ */ (0, import_jsx_runtime13.jsxs)(
      "button",
      {
        type: "button",
        onClick: () => setActiveTab(tab),
        title: isMediaTab ? "Read-only media" : isApiServerTab ? "Read-only mock API" : isFixtureFile ? "Fixed fixture" : void 0,
        "aria-pressed": selectedTab === tab,
        className: `${isTouch ? "px-3 h-9 text-sm" : "px-2 py-1 text-xs"} rounded font-mono font-medium transition-colors ${selectedTab === tab ? themeMode === "dark" ? "bg-white/10 text-blue-400" : "bg-blue-50 text-blue-600" : "opacity-50 hover:opacity-80"}`,
        children: [
          tabLabel,
          isReadOnlyTab && /* @__PURE__ */ (0, import_jsx_runtime13.jsx)(import_lucide_react7.Lock, { "aria-hidden": "true", className: "ml-1 inline h-3 w-3" })
        ]
      },
      tab
    );
  }) });
  return /* @__PURE__ */ (0, import_jsx_runtime13.jsxs)(
    "div",
    {
      ref: rootRef,
      "data-touch": isTouch ? isPhone ? "phone" : "tablet" : void 0,
      "data-docked": isDocked || void 0,
      style: isDocked ? {
        position: "fixed",
        left: 0,
        right: 0,
        zIndex: 2e3,
        ...aboveKeyboard ?? { top: 0, bottom: 0 }
      } : void 0,
      onKeyDownCapture: runHotkeys ? handleRunHotkey : void 0,
      className: `flex-1 flex flex-col overflow-hidden ${themeMode === "dark" ? "bg-[#1e1e1e]" : "bg-white"}`,
      children: [
        predictionPrompt && !isDocked && /* @__PURE__ */ (0, import_jsx_runtime13.jsx)("div", { className: `p-4 border-b flex gap-4 ${themeMode === "dark" ? "bg-[#252526] border-white/10" : "bg-blue-50 border-blue-100"}`, children: /* @__PURE__ */ (0, import_jsx_runtime13.jsxs)("div", { className: "flex-1", children: [
          /* @__PURE__ */ (0, import_jsx_runtime13.jsx)("h3", { className: "text-xs font-bold uppercase tracking-wider text-purple-500 mb-2", children: "Knowledge Check" }),
          /* @__PURE__ */ (0, import_jsx_runtime13.jsx)("div", { className: "text-sm opacity-80 mb-3", children: predictionPrompt }),
          /* @__PURE__ */ (0, import_jsx_runtime13.jsx)(
            "textarea",
            {
              value: predictionAnswer,
              onChange: (e) => setPredictionAnswer(e.target.value),
              disabled: isPredictionLocked,
              placeholder: "What will happen when the code runs?",
              className: `w-full p-2 text-sm rounded border focus:ring-1 focus:ring-purple-500 outline-none transition-all ${themeMode === "dark" ? "bg-black/20 border-white/10 text-white" : "bg-white border-gray-200"}`
            }
          )
        ] }) }),
        /* @__PURE__ */ (0, import_jsx_runtime13.jsxs)(
          "div",
          {
            onMouseDown: isDocked ? (event) => event.preventDefault() : void 0,
            className: `h-12 ${isPhone ? "px-2" : "px-4"} border-b flex items-center justify-between ${themeMode === "dark" ? "bg-[#1e1e1e] border-white/10 text-gray-400" : "bg-white border-gray-100"}`,
            children: [
              /* @__PURE__ */ (0, import_jsx_runtime13.jsxs)("div", { className: "flex min-w-0 items-center gap-2 overflow-hidden", children: [
                !isPhone && /* @__PURE__ */ (0, import_jsx_runtime13.jsx)(import_lucide_react7.FileCode, { className: "h-4 w-4 shrink-0 text-blue-500" }),
                isPhone ? paneSwitch : isTabbedMode ? fileTabs : /* @__PURE__ */ (0, import_jsx_runtime13.jsx)("span", { className: "text-xs font-mono font-medium hidden sm:inline", children: getDisplayFilename(environmentMode) })
              ] }),
              /* @__PURE__ */ (0, import_jsx_runtime13.jsxs)("div", { className: `flex items-center ${isPhone ? "gap-2" : "gap-4"}`, children: [
                isPhone && isDocked ? /* @__PURE__ */ (0, import_jsx_runtime13.jsx)(
                  "button",
                  {
                    type: "button",
                    onClick: closeFullScreen,
                    "aria-label": "Close full screen",
                    title: "Close full screen",
                    className: "h-10 w-10 shrink-0 flex items-center justify-center rounded-md opacity-60 hover:opacity-100",
                    children: /* @__PURE__ */ (0, import_jsx_runtime13.jsx)(import_lucide_react7.X, { size: 20 })
                  }
                ) : canSwitch && /* @__PURE__ */ (0, import_jsx_runtime13.jsx)(
                  "button",
                  {
                    type: "button",
                    onClick: () => chooseTouchLayout(isTouch ? "desktop" : "touch"),
                    "aria-label": isTouch ? "Use desktop layout" : "Use touch layout",
                    title: isTouch ? "Use desktop layout" : "Use touch layout",
                    className: "h-10 w-10 shrink-0 flex items-center justify-center rounded-md opacity-60 hover:opacity-100",
                    children: isTouch ? /* @__PURE__ */ (0, import_jsx_runtime13.jsx)(import_lucide_react7.Monitor, { size: 18 }) : /* @__PURE__ */ (0, import_jsx_runtime13.jsx)(import_lucide_react7.Smartphone, { size: 18 })
                  }
                ),
                !isPhone && /* @__PURE__ */ (0, import_jsx_runtime13.jsxs)("div", { className: "flex bg-black/5 dark:bg-white/5 p-0.5 rounded-lg border border-black/5 dark:border-white/5", children: [
                  /* @__PURE__ */ (0, import_jsx_runtime13.jsxs)(
                    "button",
                    {
                      onClick: () => setLayout("horizontal"),
                      title: "Split View (Side by Side)",
                      className: `flex items-center gap-1.5 px-3 py-1 rounded-md text-[10px] font-bold uppercase tracking-tight transition-all ${layout === "horizontal" ? "bg-white dark:bg-gray-700 shadow-sm text-blue-500" : "opacity-40 hover:opacity-60"}`,
                      children: [
                        /* @__PURE__ */ (0, import_jsx_runtime13.jsx)(import_lucide_react7.Columns, { size: 12 }),
                        /* @__PURE__ */ (0, import_jsx_runtime13.jsx)("span", { className: "hidden md:inline", children: "Split" })
                      ]
                    }
                  ),
                  /* @__PURE__ */ (0, import_jsx_runtime13.jsxs)(
                    "button",
                    {
                      onClick: () => setLayout("vertical"),
                      title: "Vertical View (Stacked)",
                      className: `flex items-center gap-1.5 px-3 py-1 rounded-md text-[10px] font-bold uppercase tracking-tight transition-all ${layout === "vertical" ? "bg-white dark:bg-gray-700 shadow-sm text-blue-500" : "opacity-40 hover:opacity-60"}`,
                      children: [
                        /* @__PURE__ */ (0, import_jsx_runtime13.jsx)(import_lucide_react7.Rows, { size: 12 }),
                        /* @__PURE__ */ (0, import_jsx_runtime13.jsx)("span", { className: "hidden md:inline", children: "Stacked" })
                      ]
                    }
                  )
                ] }),
                isPython && runtimeStatus.state !== "ready" ? /* @__PURE__ */ (0, import_jsx_runtime13.jsx)(
                  Button,
                  {
                    onClick: runtimeStatus.state === "failed" ? onRetry : void 0,
                    disabled: runtimeStatus.state === "loading",
                    variant: "primary",
                    className: `${isTouch ? "h-10" : "h-8"} ${isPhone ? "!px-3" : "!px-5"} whitespace-nowrap text-xs font-bold shadow-lg shadow-blue-500/20`,
                    icon: runtimeStatus.state === "loading" ? /* @__PURE__ */ (0, import_jsx_runtime13.jsx)(import_lucide_react7.LoaderCircle, { className: "animate-spin", size: 14 }) : /* @__PURE__ */ (0, import_jsx_runtime13.jsx)(import_lucide_react7.RotateCcw, { size: 14 }),
                    children: runtimeStatus.state === "loading" ? "LOADING PYTHON\u2026" : "RETRY LOADING"
                  }
                ) : isPython && isRunning ? /* @__PURE__ */ (0, import_jsx_runtime13.jsx)(
                  Button,
                  {
                    onClick: onStop,
                    variant: "primary",
                    className: `${isTouch ? "h-10" : "h-8"} ${isPhone ? "!px-3" : "!px-5"} whitespace-nowrap text-xs font-bold shadow-lg shadow-blue-500/20`,
                    icon: /* @__PURE__ */ (0, import_jsx_runtime13.jsx)(import_lucide_react7.Square, { size: 14 }),
                    children: "STOP"
                  }
                ) : !isServerMode && /* @__PURE__ */ (0, import_jsx_runtime13.jsx)(
                  Button,
                  {
                    onClick: handleRunClick,
                    disabled: isRunning && !mockApiEnabled || !isPredictionFulfilled,
                    title: runHotkeys ? `Run code (${getRunHotkeyHint()})` : void 0,
                    variant: "primary",
                    className: `${isTouch ? "h-10" : "h-8"} ${isPhone ? "!px-3" : "!px-5"} whitespace-nowrap text-xs font-bold shadow-lg shadow-blue-500/20`,
                    icon: isRunning ? /* @__PURE__ */ (0, import_jsx_runtime13.jsx)(import_lucide_react7.CheckCircle2, { className: "animate-pulse", size: 14 }) : /* @__PURE__ */ (0, import_jsx_runtime13.jsx)(import_lucide_react7.Play, { size: 14 }),
                    children: isRunning ? mockApiEnabled ? "RUN AGAIN" : "RUNNING..." : "RUN CODE"
                  }
                )
              ] })
            ]
          }
        ),
        isPhone && isTabbedMode && phonePane === "code" && /* @__PURE__ */ (0, import_jsx_runtime13.jsx)(
          "div",
          {
            onMouseDown: isDocked ? (event) => event.preventDefault() : void 0,
            className: `shrink-0 px-2 py-1 border-b ${themeMode === "dark" ? "border-white/10 text-gray-400" : "border-gray-100"}`,
            children: fileTabs
          }
        ),
        /* @__PURE__ */ (0, import_jsx_runtime13.jsxs)("div", { ref: containerRef, className: `relative flex-1 min-h-0 flex overflow-hidden ${layout === "horizontal" ? "flex-row" : "flex-col"}`, children: [
          /* @__PURE__ */ (0, import_jsx_runtime13.jsx)(
            "div",
            {
              onFocus: () => setIsTyping(true),
              onBlur: (event) => {
                if (!event.currentTarget.contains(event.relatedTarget)) setIsTyping(false);
              },
              style: isPhone ? void 0 : { [layout === "horizontal" ? "width" : "height"]: `${editorRatio * 100}%` },
              className: isPhone ? `absolute inset-0 flex flex-col ${phonePane === "code" ? "" : "invisible"}` : "relative flex flex-col min-w-0 min-h-0",
              children: reactAppBundleError ? /* @__PURE__ */ (0, import_jsx_runtime13.jsxs)(
                "div",
                {
                  role: "alert",
                  className: `m-4 rounded border p-4 text-sm ${themeMode === "dark" ? "border-red-400/30 bg-red-950/30 text-red-200" : "border-red-200 bg-red-50 text-red-800"}`,
                  children: [
                    /* @__PURE__ */ (0, import_jsx_runtime13.jsx)("strong", { children: "Invalid React App workspace:" }),
                    " ",
                    reactAppBundleError
                  ]
                }
              ) : selectedTab === "media" ? /* @__PURE__ */ (0, import_jsx_runtime13.jsx)(
                MediaPanel,
                {
                  mediaAssets: environmentMode === "html-js-css-media" ? mediaAssets ?? [] : [],
                  themeMode
                }
              ) : selectedTab === "api-server" ? /* @__PURE__ */ (0, import_jsx_runtime13.jsx)(ApiServerPanel, { mockApi, themeMode }) : isPredictionSourceMode ? /* @__PURE__ */ (0, import_jsx_runtime13.jsx)(
                ReadOnlyCodeViewer,
                {
                  code: editorCode,
                  filename: displayedFilename,
                  language: displayedLanguage,
                  themeMode
                }
              ) : /* @__PURE__ */ (0, import_jsx_runtime13.jsx)(import_react12.default.Suspense, { fallback: /* @__PURE__ */ (0, import_jsx_runtime13.jsx)("div", { className: "h-full w-full flex items-center justify-center text-sm opacity-50", children: "Loading Editor..." }), children: /* @__PURE__ */ (0, import_jsx_runtime13.jsx)(
                CodeEditor2,
                {
                  code: editorCode,
                  onChange: handleEditorChange,
                  themeMode,
                  environmentMode,
                  sessionId,
                  activeFile: isTabbedMode ? selectedFile ?? void 0 : void 0,
                  enableEmmet,
                  createTypeScriptWorker,
                  workspaceFiles: files ?? void 0,
                  readOnly: hasDomFixtures && selectedFile !== "script.js",
                  touch: !isTouch ? "off" : showKeys ? "keys" : "on"
                }
              ) })
            }
          ),
          /* @__PURE__ */ (0, import_jsx_runtime13.jsx)(
            "div",
            {
              onPointerDown: handlePointerDown,
              "data-testid": "pane-divider",
              className: `${isPhone ? "hidden" : "flex"} touch-none items-center justify-center shrink-0 hover:bg-blue-500/50 transition-colors z-10 ${layout === "horizontal" ? `${isTouch ? "w-5" : "w-1.5"} cursor-col-resize` : `${isTouch ? "h-5" : "h-1.5"} cursor-row-resize`} ${themeMode === "dark" ? "bg-black/40" : "bg-gray-100"}`,
              children: layout === "horizontal" ? /* @__PURE__ */ (0, import_jsx_runtime13.jsx)(import_lucide_react7.GripVertical, { size: 10, className: "opacity-20" }) : /* @__PURE__ */ (0, import_jsx_runtime13.jsx)(import_lucide_react7.GripHorizontal, { size: 10, className: "opacity-20" })
            }
          ),
          /* @__PURE__ */ (0, import_jsx_runtime13.jsx)(
            "div",
            {
              style: isPhone ? void 0 : { [layout === "horizontal" ? "width" : "height"]: `${(1 - editorRatio) * 100}%` },
              className: `${isPhone ? `absolute inset-0 flex flex-col ${phonePane === "output" ? "" : "invisible"}` : "relative flex flex-col min-w-0 min-h-0"} ${isDragging ? "pointer-events-none" : ""}`,
              children: /* @__PURE__ */ (0, import_jsx_runtime13.jsx)("div", { className: "flex-1 p-2 md:p-3 overflow-hidden", children: isServerMode ? /* @__PURE__ */ (0, import_jsx_runtime13.jsx)(
                ServerOutput,
                {
                  runTrigger,
                  code,
                  themeMode,
                  environmentMode,
                  isBlurred: !isPredictionFulfilled,
                  debugMode,
                  onTriggerRun: handleRunClick,
                  sendTrigger
                }
              ) : /* @__PURE__ */ (0, import_jsx_runtime13.jsx)(
                OutputFrame,
                {
                  runTrigger,
                  code,
                  themeMode,
                  environmentMode,
                  fixtureHtml: environmentMode === "dom" ? fixtureHtml : void 0,
                  fixtureCss: environmentMode === "dom" ? fixtureCss : void 0,
                  mockApi: mockApiEnabled ? mockApi : void 0,
                  isBlurred: !isPredictionFulfilled,
                  isPredictionMode: !!predictionPrompt,
                  debugMode,
                  onExecutionComplete: mockApiEnabled || isPython ? onExecutionComplete : void 0,
                  onRuntimeStatus: isPython ? onRuntimeStatus : void 0,
                  stopTrigger,
                  retryTrigger,
                  pythonInput,
                  pythonFallbackUrl
                }
              ) })
            }
          )
        ] })
      ]
    }
  );
};

// components/CodeShoebox.tsx
var import_jsx_runtime14 = require("react/jsx-runtime");
var CodeShoebox = ({
  code,
  onCodeChange,
  environmentMode,
  fixtureHtml,
  fixtureCss,
  mediaAssets,
  enableEmmet = false,
  createTypeScriptWorker,
  mockApi,
  theme,
  themeMode,
  sessionId = 0,
  prediction_prompt,
  debugMode = false,
  pythonInput,
  pythonFallbackUrl,
  runHotkeys = true,
  touchUi = "off"
}) => {
  const [runTrigger, setRunTrigger] = (0, import_react13.useState)(0);
  const [isRunning, setIsRunning] = (0, import_react13.useState)(false);
  const [runtimeStatus, setRuntimeStatus] = (0, import_react13.useState)(() => initialRuntimeStatus(environmentMode));
  const [stopTrigger, setStopTrigger] = (0, import_react13.useState)(0);
  const [retryTrigger, setRetryTrigger] = (0, import_react13.useState)(0);
  const runFallbackRef = (0, import_react13.useRef)(null);
  const isPython = environmentMode === "python";
  (0, import_react13.useEffect)(() => {
    setRunTrigger(0);
    setIsRunning(false);
    setStopTrigger(0);
    setRetryTrigger(0);
    setRuntimeStatus(initialRuntimeStatus(environmentMode));
    if (runFallbackRef.current) clearTimeout(runFallbackRef.current);
  }, [sessionId, environmentMode]);
  (0, import_react13.useEffect)(() => () => {
    if (runFallbackRef.current) clearTimeout(runFallbackRef.current);
  }, []);
  const handleRun = () => {
    setIsRunning(true);
    setRunTrigger((prev) => prev + 1);
    if (runFallbackRef.current) clearTimeout(runFallbackRef.current);
    runFallbackRef.current = setTimeout(() => {
      setIsRunning(false);
      runFallbackRef.current = null;
    }, isPython ? PYTHON_RUN_TIME_LIMIT_MS + 5e3 : isMockApiEnabled(environmentMode, mockApi) ? 1e4 : 500);
  };
  const handleStop = () => setStopTrigger((prev) => prev + 1);
  const handleRetry = () => {
    setRuntimeStatus({ state: "loading" });
    setRetryTrigger((prev) => prev + 1);
  };
  const handleExecutionComplete = () => {
    if (runFallbackRef.current) clearTimeout(runFallbackRef.current);
    runFallbackRef.current = null;
    setIsRunning(false);
  };
  const themeStyles = (0, import_react13.useMemo)(() => {
    const colors = themeMode === "dark" ? theme.dark : theme.light;
    const defaultBg = themeMode === "dark" ? "220 13% 18%" : "0 0% 98%";
    const defaultFg = themeMode === "dark" ? "0 0% 95%" : "220 13% 18%";
    return {
      "--primary": colors.primary,
      "--primary-foreground": colors.primaryForeground,
      "--ring": colors.ring,
      "--sidebar-primary": colors.sidebarPrimary,
      "--sidebar-primary-foreground": colors.sidebarPrimaryForeground,
      "--sidebar-ring": colors.sidebarRing,
      "--background": colors.background || defaultBg,
      "--foreground": colors.foreground || defaultFg
    };
  }, [themeMode, theme]);
  return /* @__PURE__ */ (0, import_jsx_runtime14.jsx)(
    "div",
    {
      "data-code-shoebox": true,
      className: "flex flex-col h-full w-full transition-colors duration-300 bg-[hsl(var(--background))] text-[hsl(var(--foreground))]",
      style: themeStyles,
      children: /* @__PURE__ */ (0, import_jsx_runtime14.jsx)(
        CodingEnvironment,
        {
          sessionId,
          code,
          onChange: onCodeChange,
          onRun: handleRun,
          isRunning,
          runTrigger,
          themeMode,
          environmentMode,
          fixtureHtml,
          fixtureCss,
          mediaAssets,
          enableEmmet,
          runHotkeys,
          touchUi,
          createTypeScriptWorker,
          mockApi,
          predictionPrompt: prediction_prompt,
          debugMode,
          onExecutionComplete: handleExecutionComplete,
          runtimeStatus,
          onRuntimeStatus: setRuntimeStatus,
          onStop: handleStop,
          onRetry: handleRetry,
          stopTrigger,
          retryTrigger,
          pythonInput,
          pythonFallbackUrl
        },
        sessionId
      )
    }
  );
};
var initialRuntimeStatus = (mode) => ({ state: mode === "python" ? "loading" : "ready" });

// hooks/useSandboxState.ts
var import_react14 = require("react");

// theme.ts
var baseTheme = {
  name: "Base (Indigo)",
  light: {
    primary: "239 84% 67%",
    primaryForeground: "0 0% 100%",
    ring: "239 84% 67%",
    sidebarPrimary: "239 84% 67%",
    sidebarPrimaryForeground: "0 0% 100%",
    sidebarRing: "239 84% 67%"
  },
  dark: {
    primary: "239 84% 67%",
    primaryForeground: "0 0% 100%",
    ring: "239 84% 67%",
    sidebarPrimary: "239 84% 67%",
    sidebarPrimaryForeground: "0 0% 100%",
    sidebarRing: "239 84% 67%"
  }
};
var borisTheme = {
  name: "Boris",
  light: {
    primary: "211 43% 30%",
    primaryForeground: "0 0% 100%",
    ring: "211 43% 30%",
    sidebarPrimary: "211 43% 30%",
    sidebarPrimaryForeground: "0 0% 100%",
    sidebarRing: "211 43% 30%",
    background: "40 33% 95%",
    foreground: "15 24% 20%",
    card: "0 0% 100%",
    cardForeground: "15 24% 20%",
    muted: "40 20% 90%",
    mutedForeground: "24 26% 44%",
    border: "15 24% 20%",
    input: "0 0% 100%"
  },
  dark: {
    primary: "211 50% 45%",
    primaryForeground: "0 0% 100%",
    ring: "211 50% 45%",
    sidebarPrimary: "211 50% 45%",
    sidebarPrimaryForeground: "0 0% 100%",
    sidebarRing: "211 50% 45%",
    background: "15 24% 12%",
    foreground: "40 33% 95%",
    card: "15 24% 16%",
    cardForeground: "40 33% 95%",
    muted: "15 20% 20%",
    mutedForeground: "24 26% 60%",
    border: "24 26% 30%",
    input: "15 24% 20%"
  }
};
var modernLabTheme = {
  name: "Modern Lab",
  light: {
    primary: "217 91% 60%",
    primaryForeground: "0 0% 100%",
    ring: "217 91% 60%",
    sidebarPrimary: "217 91% 60%",
    sidebarPrimaryForeground: "0 0% 100%",
    sidebarRing: "217 91% 60%",
    tagBackground: "34 47% 85%",
    tagForeground: "16 20% 29%"
  },
  dark: {
    primary: "217 91% 60%",
    primaryForeground: "0 0% 100%",
    ring: "217 91% 60%",
    sidebarPrimary: "217 91% 60%",
    sidebarPrimaryForeground: "0 0% 100%",
    sidebarRing: "217 91% 60%",
    tagBackground: "16 20% 25%",
    tagForeground: "34 47% 85%"
  }
};
var themes = [baseTheme, borisTheme, modernLabTheme];

// constants.ts
var HTML_STARTER_CODE = `<!DOCTYPE html>
<html>
<head>
  <title>My First Page</title>
  <style>
    body {
      font-family: sans-serif;
      margin: 2rem;
    }
    h1 { color: #6366f1; }
    .highlight {
      background: #fef08a;
      padding: 0 4px;
    }
  </style>
</head>
<body>
  <h1>Hello, HTML!</h1>
  <p>This is a <span class="highlight">real
     web page</span>. Edit it and press Run.</p>
  <a href="https://developer.mozilla.org">
    Learn more at MDN</a>
</body>
</html>
`;
var HTML_CSS_STARTER_CODE = serializeFileBundle({
  "index.html": `<!DOCTYPE html>
<html>
<head>
  <title>Two Files</title>
  <link rel="stylesheet" href="style.css">
</head>
<body>
  <h1>Hello, style.css!</h1>
  <p>The styles for this page live in the <strong>style.css</strong> tab.</p>
</body>
</html>
`,
  "style.css": `body {
  font-family: sans-serif;
  margin: 2rem;
}

h1 {
  color: #6366f1;
}

strong {
  background: #fef08a;
  padding: 0 4px;
}
`
});
var HTML_JS_STARTER_CODE = serializeFileBundle({
  "index.html": `<!DOCTYPE html>
<html>
<head>
  <title>Two Files</title>
</head>
<body>
  <h1>HTML meets JavaScript</h1>
  <p id="message">Press the button to run an interaction.</p>
  <button id="change-message">Change message</button>
  <script src="script.js"></script>
</body>
</html>
`,
  "script.js": `const button = document.getElementById('change-message');
const message = document.getElementById('message');

button.addEventListener('click', () => {
  message.textContent = 'JavaScript changed the page!';
  console.log('Message updated');
});
`
});
var HTML_JS_FETCH_STARTER_CODE = serializeFileBundle({
  "index.html": `<!DOCTYPE html>
<html>
<head>
  <title>Air Quality</title>
</head>
<body>
  <main>
    <h1>Air quality readings</h1>
    <p id="status">Loading data from the mock API...</p>
    <ul id="readings"></ul>
  </main>
  <script src="script.js"></script>
</body>
</html>
`,
  "script.js": `let response = await fetch("/api/air-quality?limit=4");
let readings = await response.json();
let status = document.getElementById("status");
let list = document.getElementById("readings");

status.textContent = "Loaded " + readings.length + " readings.";
readings.forEach(function (reading) {
  let item = document.createElement("li");
  item.textContent = reading.city + ": AQI " + reading.aqi + " (" + reading.category + ")";
  list.appendChild(item);
});

console.log(readings);
`
});
var HTML_CSS_JS_STARTER_CODE = serializeFileBundle({
  "index.html": `<!DOCTYPE html>
<html>
<head>
  <title>Three Files</title>
  <link rel="stylesheet" href="style.css">
</head>
<body>
  <main class="message-card">
    <p class="eyebrow">HTML + CSS + JavaScript</p>
    <h1 id="message">Ready for all three layers.</h1>
    <button id="change-message" type="button">Change message</button>
  </main>
  <script src="script.js"></script>
</body>
</html>
`,
  "style.css": `body {
  margin: 0;
  padding: 2rem;
  background: #eef2ff;
  font-family: ui-sans-serif, system-ui, sans-serif;
}

.message-card {
  max-width: 28rem;
  padding: 1.5rem;
  border: 1px solid #a5b4fc;
  border-radius: 1rem;
  background: white;
  color: #1e1b4b;
}

.eyebrow { color: #4f46e5; font-weight: 700; }
button { padding: 0.7rem 1rem; border: 0; border-radius: 999px; background: #4f46e5; color: white; }
`,
  "script.js": `const button = document.getElementById('change-message');
const message = document.getElementById('message');

button.addEventListener('click', () => {
  message.textContent = 'HTML, CSS, and JavaScript are connected!';
  console.log('Three-file interaction complete');
});
`
});
var HTML_JS_CSS_MEDIA_STARTER_CODE = serializeFileBundle({
  "index.html": `<!DOCTYPE html>
<html>
<head>
  <title>Media Page</title>
  <link rel="stylesheet" href="style.css">
</head>
<body>
  <main class="media-card">
    <p class="eyebrow">HTML + CSS + JavaScript + Media</p>
    <h1>Build with media</h1>
    <div id="media-gallery">
      Open the Media tab and paste a snippet here.
    </div>
    <button id="check-media" type="button">Check my page</button>
  </main>
  <script src="script.js"></script>
</body>
</html>
`,
  "style.css": `body {
  margin: 0;
  padding: 2rem;
  background: #fff7ed;
  font-family: ui-sans-serif, system-ui, sans-serif;
  color: #7c2d12;
}

.media-card {
  max-width: 32rem;
  padding: 1.5rem;
  border: 1px solid #fdba74;
  border-radius: 1rem;
  background: white;
}

.eyebrow { color: #ea580c; font-weight: 700; }
#media-gallery { margin: 1rem 0; padding: 1rem; border: 2px dashed #fdba74; border-radius: 0.75rem; }
button { padding: 0.7rem 1rem; border: 0; border-radius: 999px; background: #ea580c; color: white; }
`,
  "script.js": `const button = document.getElementById('check-media');
const gallery = document.getElementById('media-gallery');

button.addEventListener('click', () => {
  console.log(gallery.children.length > 0 ? 'Media added!' : 'Choose a snippet from the Media tab.');
});
`
});
var STARTER_CODE = `// Welcome to your coding sandbox!
// You can use standard JavaScript here.
// 'root' is a reference to the main container div.

// Example 1: Manipulate the DOM
const heading = document.createElement('h1');
heading.innerText = 'Hello, Sandbox!';
heading.style.color = '#3b82f6';
root.appendChild(heading);

// Example 2: Add some interactivity
const button = document.createElement('button');
button.innerText = 'Click Me';
button.style.marginTop = '10px';
button.style.padding = '8px 16px';
button.style.cursor = 'pointer';

button.onclick = () => {
    console.log('Button clicked! Interaction detected at ' + new Date().toLocaleTimeString());
};

root.appendChild(button);

// Example 3: Console logging
console.log('Code loaded successfully.');
`;
var FETCH_STARTER_CODE = `// Fetch data from the routes in the API Server tab.
// The mock server waits one second so you can observe that await pauses here.

let response = await fetch("/api/air-quality?limit=4");
let readings = await response.json();

console.log("The first city is " + readings[0].city);
console.log(readings);
`;
var TYPESCRIPT_STARTER_CODE = [
  "// Welcome to TypeScript!",
  "// The browser will transpile this code before running it.",
  "",
  "interface User {",
  "  id: number;",
  "  name: string;",
  "  role: 'admin' | 'user';",
  "}",
  "",
  "const currentUser: User = {",
  "  id: 42,",
  '  name: "Sandbox Developer",',
  '  role: "admin"',
  "};",
  "",
  "// 'root' is available in the global scope",
  "const displayUser = (user: User) => {",
  "  const card = document.createElement('div');",
  "  Object.assign(card.style, {",
  "    padding: '20px',",
  "    border: '1px solid #ccc',",
  "    borderRadius: '8px',",
  "    fontFamily: 'monospace'",
  "  });",
  "",
  "  card.innerHTML = `",
  "    <h3>${user.name}</h3>",
  "    <p>ID: ${user.id}</p>",
  '    <p>Role: <span style="color: blue">${user.role}</span></p>',
  "  `;",
  "  ",
  "  root.appendChild(card);",
  "};",
  "",
  "displayUser(currentUser);",
  'console.log("TypeScript execution complete");'
].join("\n");
var P5_STARTER_CODE = `// Welcome to p5.js Creative Coding!
// The console below will capture your logs.

function setup() {
  createCanvas(400, 400);
  background(220);
  console.log("p5.js setup complete!");
}

function draw() {
  // Move mouse to draw
  if (mouseIsPressed) {
    fill(0);
  } else {
    fill(255);
  }
  
  // Draw an ellipse at mouse position
  ellipse(mouseX, mouseY, 20, 20);
}
`;
var P5_TS_STARTER_CODE = `/**
 * p5.js + TypeScript
 * Using interfaces and types for creative coding!
 */

interface Particle {
  x: number;
  y: number;
  size: number;
  color: string;
}

const particles: Particle[] = [];

// Global scope p5 functions
(window as any).setup = () => {
  createCanvas(400, 400);
  background(20);
  console.log("Typed p5 setup complete");
};

(window as any).draw = () => {
  background(20, 20);
  
  if (mouseIsPressed) {
    const p: Particle = {
      x: mouseX,
      y: mouseY,
      size: random(10, 30),
      color: \`hsl(\${frameCount % 360}, 70%, 60%)\`
    };
    particles.push(p);
  }

  // Draw typed particles
  particles.forEach((p, i) => {
    noStroke();
    fill(p.color);
    circle(p.x, p.y, p.size);
    p.size *= 0.95; // Shrink
    if (p.size < 0.5) particles.splice(i, 1);
  });
};
`;
var REACT_STARTER_CODE = `import React, { useState } from 'react';
import { createRoot } from 'react-dom/client';

function Counter() {
  const [count, setCount] = useState(0);

  return (
    <div style={{ fontFamily: 'sans-serif', textAlign: 'center', padding: 20 }}>
      <h2>React Counter</h2>
      <p style={{ fontSize: '2rem', margin: '10px 0' }}>{count}</p>
      <button 
        style={{ padding: '8px 16px', cursor: 'pointer', fontSize: '1rem' }}
        onClick={() => setCount(count + 1)}
      >
        Increment
      </button>
    </div>
  );
}

const root = createRoot(document.getElementById('root'));
root.render(<Counter />);
`;
var REACT_APP_STARTER_CODE = serializeReactAppBundle({
  "App.jsx": `import Counter from './Counter.jsx';
import './App.css';

export default function App() {
  return (
    <main className="counter-app">
      <h2>React App Counter</h2>
      <Counter />
    </main>
  );
}
`,
  "Counter.jsx": `import { useState } from 'react';

export default function Counter() {
  const [count, setCount] = useState(0);

  return (
    <>
      <p className="count">{count}</p>
      <button
        type="button"
        onClick={() => setCount((current) => current + 1)}
      >
        Increment
      </button>
    </>
  );
}
`,
  "App.css": `.counter-app {
  padding: 1.25rem;
  text-align: center;
  font-family: ui-sans-serif, system-ui, sans-serif;
}

.count {
  margin: 0.625rem 0;
  font-size: 2rem;
}

button {
  padding: 0.5rem 1rem;
  cursor: pointer;
  font-size: 1rem;
}
`
});
var REACT_TS_STARTER_CODE = `import React, { useState } from 'react';
import { createRoot } from 'react-dom/client';

interface CounterProps {
  start?: number;
}

const Counter: React.FC<CounterProps> = ({ start = 0 }) => {
  const [count, setCount] = useState<number>(start);

  return (
    <div style={{ fontFamily: 'sans-serif', textAlign: 'center', padding: 20 }}>
      <h2>React + TypeScript</h2>
      <p style={{ fontSize: '2rem', margin: '10px 0' }}>{count}</p>
      <div style={{ display: 'flex', gap: '10px', justifyContent: 'center' }}>
        <button 
          onClick={() => setCount(c => c - 1)}
          style={{ padding: '8px 16px', cursor: 'pointer' }}
        >
          -
        </button>
        <button 
          onClick={() => setCount(c => c + 1)}
          style={{ padding: '8px 16px', cursor: 'pointer' }}
        >
          +
        </button>
      </div>
    </div>
  );
};

// Ensure root exists
const container = document.getElementById('root');
if (container) {
  const root = createRoot(container);
  root.render(<Counter start={10} />);
}
`;
var EXPRESS_STARTER_CODE = [
  "// Welcome to the Express.js Simulator!",
  "// We've mocked 'express' so you can write server-side code in the browser.",
  "",
  "const app = express();",
  "const port = 3000;",
  "",
  "// Database simulation",
  "const users = [",
  "  { id: 1, name: 'Alice', role: 'engineer' },",
  "  { id: 2, name: 'Bob', role: 'designer' }",
  "];",
  "",
  "// Define your routes below",
  "app.get('/', (req, res) => {",
  "  res.json({ message: 'Welcome to the mock API!' });",
  "});",
  "",
  "app.get('/users', (req, res) => {",
  "  res.json(users);",
  "});",
  "",
  "app.get('/users/:id', (req, res) => {",
  "  const id = parseInt(req.params.id);",
  "  const user = users.find(u => u.id === id);",
  "  ",
  "  if (user) {",
  "    res.json(user);",
  "  } else {",
  "    res.status(404).json({ error: 'User not found' });",
  "  }",
  "});",
  "",
  "// Start the server",
  "app.listen(port, () => {",
  "  console.log(`Mock server listening on port ${port}`);",
  "});"
].join("\n");
var EXPRESS_TS_STARTER_CODE = [
  "// Express + TypeScript Simulator",
  "import express, { Request, Response } from 'express';",
  "",
  "const app = express();",
  "const port = 3000;",
  "",
  "interface Product {",
  "  id: number;",
  "  name: string;",
  "  stock: number;",
  "}",
  "",
  "const inventory: Product[] = [",
  '  { id: 101, name: "Laptop", stock: 5 },',
  '  { id: 102, name: "Mouse", stock: 12 }',
  "];",
  "",
  "app.get('/', (req: Request, res: Response) => {",
  '  res.json({ status: "system_nominal", timestamp: Date.now() });',
  "});",
  "",
  "app.get('/products', (req: Request, res: Response) => {",
  "  res.json(inventory);",
  "});",
  "",
  "app.get('/products/:id', (req: Request, res: Response) => {",
  "  const id = parseInt(req.params.id);",
  "  const item = inventory.find(p => p.id === id);",
  "  ",
  "  if (item) {",
  "    res.json(item);",
  "  } else {",
  '    res.status(404).json({ error: "Product not found" });',
  "  }",
  "});",
  "",
  "app.listen(port, () => {",
  "  console.log(`TS Server initialized on port ${port}`);",
  "});"
].join("\n");
var HONO_STARTER_CODE = [
  "// Modern Server Simulation using Hono!",
  "// Hono is built on web standards like Request and Response.",
  "",
  "const app = new Hono();",
  "",
  "app.get('/', (c) => {",
  "  return c.text('Hono says hello!');",
  "});",
  "",
  "app.get('/api/hello', (c) => {",
  "  return c.json({",
  "    message: 'Hono is lightweight and fast!',",
  "    runtime: 'Browser Sandbox'",
  "  });",
  "});",
  "",
  "// Try sending a GET request to /user/123",
  "app.get('/user/:id', (c) => {",
  "  const id = c.req.param('id');",
  "  return c.json({ userId: id, status: 'active' });",
  "});",
  "",
  "// Standard Export for Modern Runtimes (Cloudflare, Bun, etc)",
  "export default app;"
].join("\n");
var HONO_TS_STARTER_CODE = [
  "// Hono + TypeScript",
  "import { Hono } from 'hono';",
  "",
  "const app = new Hono();",
  "",
  "interface Profile {",
  "  username: string;",
  "  bio: string;",
  "}",
  "",
  "const profile: Profile = {",
  '  username: "shoebox_dev",',
  '  bio: "Simulating the future of web frameworks in a tab."',
  "};",
  "",
  "app.get('/', (c) => c.text('Hono TS Environment Ready'));",
  "",
  "app.get('/profile', (c) => {",
  "  return c.json(profile);",
  "});",
  "",
  "export default app;"
].join("\n");
var NODE_JS_STARTER_CODE = `/**
 * Logic & Algorithms: The Reducer Pattern
 * 
 * Scenario: Track Meet Analysis
 * Goal: Sum up the total miles where the pace was under 7:00 min/mile.
 */

const trackMeets = [
  { event: "High School Invitational", miles: 3.1, pacePerMile: 6.45 },
  { event: "City Championship", miles: 3.1, pacePerMile: 7.10 },
  { event: "District Finals", miles: 3.1, pacePerMile: 6.55 },
  { event: "State Meet", miles: 3.1, pacePerMile: 6.50 },
  { event: "Morning Training Run", miles: 5.0, pacePerMile: 8.30 },
  { event: "Speed Workout", miles: 4.0, pacePerMile: 6.58 }
];

console.log("Analyzing Track Meet Data...");
console.table(trackMeets);

// Use reduce to filter and sum in one pass
const eliteMiles = trackMeets.reduce((total, meet) => {
  if (meet.pacePerMile < 7.0) {
    console.log(\`\u2705 Included: \${meet.event} (\${meet.miles} miles @ \${meet.pacePerMile})\`);
    return total + meet.miles;
  }
  return total;
}, 0);

console.log("\\n--- Results ---");
console.log(\`Total "Elite" Miles (Under 7:00 pace): \${eliteMiles.toFixed(1)} miles\`);
`;
var NODE_TS_STARTER_CODE = `/**
 * Pure TypeScript Console Environment
 * Focus on types and logic without DOM distraction.
 */

interface Task {
  id: number;
  title: string;
  completed: boolean;
}

class TodoList {
  private tasks: Task[] = [];

  addTask(title: string): void {
    const newTask: Task = {
      id: this.tasks.length + 1,
      title,
      completed: false
    };
    this.tasks.push(newTask);
    console.log(\`Added task: "\${title}"\`);
  }

  showTasks(): void {
    console.log("--- Current Todo List ---");
    console.table(this.tasks);
  }
}

const myTodos = new TodoList();
myTodos.addTask("Learn TypeScript Types");
myTodos.addTask("Master the Console");
myTodos.showTasks();
`;
var PYTHON_STARTER_CODE = `# Welcome to Python!
# Click RUN CODE. Answers for input() come from the Program input box.

def describe_scores(name, scores):
    best = max(scores)
    average = sum(scores) / len(scores)
    print(f"{name}: best {best}, average {average:.1f}")
    return average

name = input("What is your name? ")
print(f"Hi, {name}! Here are this week's quiz scores.")

scores = [7, 9, 8, 10, 6]
for day, score in enumerate(scores, start=1):
    print(f"Day {day}: {'*' * score} ({score})")

average = describe_scores(name, scores)
if average >= 8:
    print("Great week!")
else:
    print("Keep practicing!")
`;

// hooks/useSandboxState.ts
var VALID_MODES = [
  "html",
  "html-css",
  "html-js",
  "html-js-fetch",
  "html-css-js",
  "html-js-css-media",
  "dom",
  "fetch",
  "typescript",
  "p5",
  "p5-ts",
  "react",
  "react-app",
  "react-ts",
  "express",
  "express-ts",
  "hono",
  "hono-ts",
  "node-js",
  "node-ts",
  "python"
];
var getStarterCode = (mode) => {
  switch (mode) {
    case "html":
      return HTML_STARTER_CODE;
    case "html-css":
      return HTML_CSS_STARTER_CODE;
    case "html-js":
      return HTML_JS_STARTER_CODE;
    case "html-js-fetch":
      return HTML_JS_FETCH_STARTER_CODE;
    case "html-css-js":
      return HTML_CSS_JS_STARTER_CODE;
    case "html-js-css-media":
      return HTML_JS_CSS_MEDIA_STARTER_CODE;
    case "fetch":
      return FETCH_STARTER_CODE;
    case "p5":
      return P5_STARTER_CODE;
    case "p5-ts":
      return P5_TS_STARTER_CODE;
    case "react":
      return REACT_STARTER_CODE;
    case "react-app":
      return REACT_APP_STARTER_CODE;
    case "typescript":
      return TYPESCRIPT_STARTER_CODE;
    case "react-ts":
      return REACT_TS_STARTER_CODE;
    case "express":
      return EXPRESS_STARTER_CODE;
    case "express-ts":
      return EXPRESS_TS_STARTER_CODE;
    case "hono":
      return HONO_STARTER_CODE;
    case "hono-ts":
      return HONO_TS_STARTER_CODE;
    case "node-js":
      return NODE_JS_STARTER_CODE;
    case "node-ts":
      return NODE_TS_STARTER_CODE;
    case "python":
      return PYTHON_STARTER_CODE;
    default:
      return STARTER_CODE;
  }
};
var useSandboxState = (persistenceKey, initialCodeOverride, defaultMode = "dom") => {
  const STORAGE_PREFIX = persistenceKey ? `cs_${persistenceKey}` : "";
  const getStorageKey = (0, import_react14.useCallback)((key) => `${STORAGE_PREFIX}_${key}`, [STORAGE_PREFIX]);
  const loadState = (keySuffix, fallback, validValues) => {
    if (!persistenceKey || typeof window === "undefined") return fallback;
    try {
      const saved = localStorage.getItem(getStorageKey(keySuffix));
      if (!saved) return fallback;
      if (validValues && !validValues.includes(saved)) return fallback;
      return saved;
    } catch {
      return fallback;
    }
  };
  const loadCode = (0, import_react14.useCallback)((mode) => {
    const fallback = initialCodeOverride ?? getStarterCode(mode);
    if (!persistenceKey || typeof window === "undefined") return fallback;
    try {
      const saved = localStorage.getItem(getStorageKey(`code_${mode}`));
      return saved || fallback;
    } catch {
      return fallback;
    }
  }, [persistenceKey, getStorageKey, initialCodeOverride]);
  const [environmentMode, setEnvironmentMode] = (0, import_react14.useState)(() => loadState("env_mode", defaultMode, VALID_MODES));
  const [themeMode, setThemeMode] = (0, import_react14.useState)(() => loadState("theme_mode", "dark", ["light", "dark"]));
  const [activeThemeName, setActiveThemeName] = (0, import_react14.useState)(() => loadState("theme_name", themes[0].name, themes.map((t) => t.name)));
  const [code, setCode] = (0, import_react14.useState)(() => loadCode(environmentMode));
  const [sessionId, setSessionId] = (0, import_react14.useState)(() => Math.floor(Math.random() * 1e6));
  (0, import_react14.useEffect)(() => {
    if (!persistenceKey) return;
    localStorage.setItem(getStorageKey("env_mode"), environmentMode);
    localStorage.setItem(getStorageKey("theme_mode"), themeMode);
    localStorage.setItem(getStorageKey("theme_name"), activeThemeName);
    localStorage.setItem(getStorageKey(`code_${environmentMode}`), code);
  }, [environmentMode, themeMode, activeThemeName, code, persistenceKey, getStorageKey]);
  const switchMode = (0, import_react14.useCallback)((newMode) => {
    if (newMode === environmentMode) return;
    setEnvironmentMode(newMode);
    setCode(loadCode(newMode));
    setSessionId((prev) => prev + 1);
  }, [environmentMode, loadCode]);
  const resetCode = (0, import_react14.useCallback)(() => {
    const starter = initialCodeOverride ?? getStarterCode(environmentMode);
    setCode(starter);
    setSessionId((prev) => prev + 1);
  }, [environmentMode, initialCodeOverride]);
  return {
    environmentMode,
    themeMode,
    activeThemeName,
    code,
    sessionId,
    setEnvironmentMode: switchMode,
    setThemeMode,
    setActiveThemeName,
    setCode,
    resetCode
  };
};

// hooks/useAutoKey.ts
var import_react15 = require("react");
var useAutoKey = (identifier, initialCode = "", prefix = "auto") => {
  const key = (0, import_react15.useMemo)(() => {
    if (typeof window === "undefined") {
      return `${prefix}_server`;
    }
    const path = window.location.pathname;
    const normalizedId = identifier.trim().replace(/\s+/g, " ");
    const normalizedCode = initialCode.trim();
    const input = `${path}::${normalizedId}::${normalizedCode}`;
    let hash = 5381;
    for (let i = 0; i < input.length; i++) {
      hash = (hash << 5) + hash + input.charCodeAt(i);
      hash = hash | 0;
    }
    const hashString = (hash >>> 0).toString(36);
    return `${prefix}_${hashString}`;
  }, [identifier, initialCode, prefix]);
  return key;
};
// Annotate the CommonJS export names for ESM import in node:
0 && (module.exports = {
  CodeShoebox,
  baseTheme,
  borisTheme,
  modernLabTheme,
  serializeReactAppBundle,
  themes,
  useAutoKey,
  useSandboxState
});
