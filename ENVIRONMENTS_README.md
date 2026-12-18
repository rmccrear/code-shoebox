
# CodeShoebox Runtime Environments

This document provides a detailed inventory of the execution environments available in CodeShoebox.

CodeShoebox runs code entirely within the browser using a sandboxed `<iframe>`. There is no backend Node.js server executing user code.

## Global Limitations (All Environments)

*   **No File System:** The `fs` module and file system access are not available.
*   **No Native Node.js Modules:** Modules like `path`, `crypto` (except `window.crypto`), `http`, or `os` are not available.
*   **External Imports:** You cannot `npm install` packages. 
    *   In **React/Express** modes, imports are shimmed to internal variables.
    *   In **Hono** mode, imports are handled via ESM URL imports.
    *   In other modes, `import/export` statements may cause runtime errors unless transpiled and resolved by the specific environment logic.
*   **Persistence:** LocalStorage is sandboxed to the iframe's origin.
*   **Network:** `fetch()` is available but subject to standard Browser CORS policies, except in fetch tutorial modes where it is replaced by a contained host-authored mock.

---

## 1. Web & DOM

These environments are designed for standard DOM manipulation and vanilla JavaScript/TypeScript logic.

Hosts can pass `enableEmmet` to enable Emmet abbreviation completions in any
editable HTML model. This editor-only opt-in is disabled by default and does not
change runtime behavior.

### `html` (HTML, single file)
*   **Engine:** Nested `<iframe sandbox="">` — the editor buffer is rendered **verbatim** as the inner frame's `srcdoc`, exactly like opening a saved `.html` file. No transpiler.
*   **Pre-loaded Libraries:** None (no CDNs).
*   **Capabilities:**
    *   Full documents (`<!DOCTYPE html>` … `</html>`) and bare fragments both render; `<title>`, `<meta>`, and `<body class/style>` attributes are honored.
    *   **Live preview:** the page re-renders ~500 ms after typing stops; the Run button remains as a manual re-render.
    *   External resources work: `<link rel="stylesheet">`, web fonts, and `<img>` URLs.
    *   Renders immediately on load (no first Run needed).
*   **Limitations:**
    *   **JavaScript never executes.** The inner frame's empty `sandbox` attribute blocks scripts at the browser level; a banner above the page points learners at the `dom` mode. (Do not "fix" this — it is the security/pedagogy model.)
    *   No console panel in this mode.
    *   The page is theme-independent: always a default white canvas, regardless of the shoebox dark/light theme.
    *   Clicking an `<a href>` navigates the inner frame away (e.g. to MDN); pressing Run or typing brings the page back. Accepted behavior, not a bug.

### `html-css` (HTML & CSS, two tabs: index.html + style.css)
*   **Engine:** Same nested `<iframe sandbox="">` as the `html` mode, plus file-bundle resolution: the editor shows two tabs, and the page's `<link rel="stylesheet" href="style.css">` is resolved against the `style.css` tab (inlined as a `<style>` block before rendering).
*   **Code format:** The single `code` string is a JSON envelope — `{"__csFiles__":1,"files":{"index.html":"…","style.css":"…"}}` (see `runtime/fileBundle.ts`). Any plain non-envelope string is treated as a bare `index.html` with an empty `style.css`.
*   **Capabilities:**
    *   **Strict link semantics:** the CSS tab applies only when the HTML actually links it. If `style.css` has content but isn't linked, a blue hint banner shows the exact `<link>` line to add.
    *   Exactly two files, fixed names. Per-tab Monaco models preserve per-file undo history.
    *   Everything else as in the `html` mode: live preview + Run, scripts blocked with the amber banner, no console, white theme-independent page, external absolute URLs work.
*   **Limitations:**
    *   Only the literal `href="style.css"` resolves to the tab; other *relative* hrefs (`main.css`) silently load nothing.
    *   No additional files, renames, or a JS tab.
    *   The rendered document is parsed and re-serialized to splice the styles in (the single-file `html` mode remains byte-verbatim).

### `html-js` (HTML & JavaScript, two tabs: index.html + script.js)
*   **Engine:** Native browser JavaScript in an isolated nested page frame. The editor shows two editable tabs and packs them into the same version-1 file envelope used by `html-css`.
*   **Code format:** `{"__csFiles__":1,"files":{"index.html":"…","script.js":"…"}}`. A plain string becomes `index.html` with an empty `script.js`.
*   **Capabilities:**
    *   **Strict script semantics:** `script.js` runs only when the HTML contains a literal `<script src="script.js"></script>`. If code exists without that link, a blue hint shows the exact tag to add.
    *   Both files are editable and retain separate Monaco models and undo histories.
    *   Each Run builds the page as its own document in a nested sandboxed iframe (same sandbox flags as the outer frame, never `allow-same-origin`), so `html`/`body` CSS, `<html>` attributes, `<head>` content, and scrolling behave as in a normal browser tab. `script.js` then runs once inside that page, after its HTML is parsed, with `root` set to the page's `document.body`.
    *   Each Run replaces the page frame, so timers, listeners, and pending requests from the previous Run stop.
    *   The console captures logs, warnings, synchronous errors, and unhandled promise rejections.
*   **Limitations:**
    *   This is manual-run; editing either tab never executes JavaScript automatically.
    *   All script elements are removed from parsed learner HTML. Inline, remote, data-URL, and differently named scripts do not execute; only the bundled `script.js` does.
    *   Parser timing, `async`, and `defer` are not reproduced: `script.js` always runs once after the page is parsed.
    *   The page renders on a white background regardless of the sandbox theme, like `html` and `html-css`.
    *   Native browser JavaScript only: no TypeScript, Babel, modules, `import`/`export`, packages, or additional files.

### `html-js-fetch` (HTML, JavaScript & Fetch, three tabs)
*   **Engine:** The same bounded two-file page runner as `html-js`, with the async mock-fetch runtime used by `fetch` mode.
*   **Workspace:** Editable `index.html`, editable `script.js`, and a read-only **API Server** tab. The code envelope contains only the two editable files.
*   **Capabilities:**
    *   The literal `<script src="script.js"></script>` link is required. Pressing Run rebuilds the learner page frame, installs the host's `mockApi` inside it, and executes `script.js` with top-level `await`.
    *   Relative mock requests return genuine `Response` objects after the configured delay, and learner JavaScript can render the returned JSON into its own HTML.
    *   A new Run discards the old page frame (ending its pending requests) and uses correlated completion IDs, so learners can safely rerun during the default one-second delay.
*   **Containment and limitations:**
    *   Routes stay outside the code envelope, persistence, and every iframe `srcDoc`; they reach the page frame by `postMessage`. `connect-src 'none'` is set on the kernel and copied first into the page frame's head, and with the fetch replacement it prevents real API access.
    *   File/link restrictions match `html-js`; route matching, canned response behavior, and request limitations match `fetch`.

### `html-css-js` (HTML, CSS & JavaScript, three tabs)
*   **Engine:** Native browser JavaScript in an isolated nested page frame (as in `html-js`), with three editable files packed into the version-1 bundle: `index.html`, `style.css`, and `script.js`.
*   **Code format:** `{"__csFiles__":1,"files":{"index.html":"…","style.css":"…","script.js":"…"}}`. A plain string becomes `index.html` with empty CSS and JS.
*   **Capabilities:**
    *   **Independent explicit links:** bundled CSS requires literal `<link rel="stylesheet" href="style.css">`; bundled JS requires literal `<script src="script.js"></script>`. A missing non-empty file link shows its own blue hint without blocking the other linked file.
    *   Each Run builds the page as its own document in a nested sandboxed iframe (same sandbox flags as the outer frame, never `allow-same-origin`), so `html`/`body` CSS, `<html>` attributes, `<head>` content, and scrolling behave as in a normal browser tab. Exact `style.css` links become inline styles in place; other stylesheet links and `<style>` elements stay where they were authored. Linked `script.js` runs once after the page is parsed. External CSS loads asynchronously; JavaScript does not wait for it.
    *   All three tabs are editable with separate Monaco models and undo histories. The console captures logs, warnings, errors, and rejected promises.
*   **Limitations:**
    *   Manual-run only. Editing does not update output or execute JavaScript automatically.
    *   Parsed script elements are removed. Bundled `script.js` is the only JavaScript execution path; external CSS stylesheet links are supported.
    *   Parser timing, `async`, and `defer` behavior are not reproduced. The page renders on a white background regardless of the sandbox theme.
    *   Native JavaScript only: no TypeScript, Babel, modules, imports, JavaScript packages/CDNs, extra files, or renames.
    *   Each Run replaces the whole page frame, so timers and listeners from the previous Run stop.

### `html-js-css-media` (HTML, CSS, JavaScript & Media, four tabs)
*   **Engine:** The same native three-file sandbox recipe as `html-css-js`. `index.html`, `style.css`, and `script.js` remain in the version-1 code envelope; the fourth `Media` tab is host-owned UI and is never part of execution data.
*   **Media input:** `mediaAssets?: readonly MediaAsset[]`, where each descriptor is an image (`name`, `src`, required `alt`), audio (`name`, `src`), or video (`name`, `src`). The first three are shown; extra descriptors produce a visible cap notice, and no descriptors produce an empty state.
*   **Capabilities:**
    *   Three editable code tabs plus one read-only Media tab. Media contains up to three read-only asset sub-tabs.
    *   Native image, audio, and video previews. Audio/video controls are available, `preload="metadata"` is used, and nothing autoplays.
    *   Images show escaped HTML and CSS snippets. Audio/video show escaped HTML and JavaScript playback snippets. Snippets are plain text; learners paste them into code and press Run.
    *   Manual execution, exact `style.css`/`script.js` link markers, page restoration, and console behavior are identical to `html-css-js`.
*   **Limitations:**
    *   Media is host-authored URL metadata only. There are no uploads, recordings, edits, deletion, persistence, binary bundles, proxies, or custom players.
    *   MP3/WAV/image/video support depends on the browser's codecs. Absolute HTTPS or data URLs are most portable; relative URLs depend on the host page.
    *   External URLs cause normal browser requests. Cross-origin media may display or play while pixel/sample access through Canvas or Web Audio remains blocked by CORS.
    *   Media is not automatically added to learner output. The learner must paste the appropriate snippet into HTML/CSS/JavaScript.

### `dom` (DOM JavaScript)
*   **Engine:** Native Browser JavaScript (executed via `new Function`).
*   **Pre-loaded Libraries:** None.
*   **Capabilities:**
    *   Full access to the `document` and `window`.
    *   A global `root` variable is provided as the entry point `div`.
    *   CSS manipulation via JavaScript.
    *   Optional trusted host fixtures: `fixtureHtml` and `fixtureCss` are restored inside the real sandbox DOM before every Run, then learner JavaScript executes.
    *   When fixtures are supplied, the editor shows at most three fixed files: editable `script.js`, read-only `index.html`, and read-only `style.css`. Without fixtures, the mode remains a single JavaScript editor.
*   **Limitations:**
    *   No TypeScript support.
    *   No Babel transpilation (syntax is limited to what the user's browser supports natively).
    *   `import` / `export` syntax is not supported.
    *   Fixture props are ignored outside `dom` mode. They are trusted host input inside the existing sandbox, not editable project files or a dependency-loading mechanism.

### `fetch` (Fetch API + Mock Server)
*   **Engine:** Native browser JavaScript executed through an async function, so top-level `await` is legal.
*   **Workspace:** Editable `script.js`, read-only **API Server** route documentation, visual output, and console output.
*   **Mock input:** `mockApi?: MockApiConfig` is trusted host data delivered through the structured `EXECUTE.payload`. It is never interpolated into iframe `srcDoc`, placed in learner code, or persisted by `useSandboxState`.
*   **Capabilities:**
    *   Relative `fetch()` calls resolve to genuine `Response` objects with JSON bodies and `Content-Type: application/json` by default.
    *   The default 1000 ms latency occurs before `fetch()` resolves. Routes can override it with `delayMs`, including `0` for tests.
    *   Matching uses the request method and pathname plus optional `query`, `requestHeaders`, and `requestBody` constraints. Queries are exact, header names are case-insensitive with extra headers allowed, and request bodies are deep-equal JSON values.
    *   The matching route with the most declared constraints wins; equal-specificity matches keep declaration order. This supports generic fallbacks alongside API-key or POST-data-specific responses.
    *   HTTP error responses such as 404 and 500 resolve normally. A route with `networkError: true`, or an aborted request, rejects.
    *   A new Run aborts pending mock requests from the previous run. Completion messages carry an execution ID so stale runs cannot finish the current Run state.
*   **Containment:**
    *   Absolute URL strings and URL/Request objects for other origins are rejected with a learner-facing disabled-network error.
    *   The mode adds `Content-Security-Policy: connect-src 'none'`; the iframe keeps its existing sandbox flags and does not gain `allow-same-origin`.
*   **Limitations:**
    *   Routes are stateless exact fixtures. Request matching selects a canned response; there are no dynamic handlers, path parameters, response templates, or persistent CRUD state.
    *   Only JSON request bodies can be matched. Missing or malformed JSON does not match a `requestBody` constraint. Array order is significant; object key order is not.
    *   Mock header values such as API keys are visible teaching fixtures, not secrets. Never use real credentials.
    *   Response bodies are JSON values. Malformed raw response bodies are not part of v1.

### `typescript` (TypeScript)
*   **Engine:** Babel Standalone (in-browser transpilation).
*   **Pre-loaded Libraries:** Babel (`@babel/standalone`).
*   **Capabilities:**
    *   Compiles TypeScript to JavaScript on the fly.
    *   Supports modern ESNext syntax.
    *   Full DOM access via `root`.
*   **Limitations:**
    *   Type checking is done in the Editor (Monaco), not during runtime execution.
    *   Cannot import external TS modules.

---

## 2. Creative Coding

Environments optimized for visual arts using the p5.js library.

### `p5` (p5.js)
*   **Engine:** Native Browser JS + p5.js Global Mode.
*   **Pre-loaded Libraries:** `p5.js` (v1.9.0).
*   **Capabilities:**
    *   **Global Mode:** Functions like `setup()`, `draw()`, `createCanvas()` are available globally.
    *   **Auto-Canvas Relocation:** The runtime automatically detects the canvas created by p5 and moves it into the `#root` container to prevent layout issues.
*   **Limitations:**
    *   Instance mode (namespaced p5) is not the default.

### `p5-ts` (p5.js + TypeScript)
*   **Engine:** Babel + p5.js.
*   **Pre-loaded Libraries:** `p5.js` (v1.9.0), Babel.
*   **Capabilities:**
    *   All capabilities of `p5` mode.
    *   **Intellisense:** The editor includes a TypeScript definition file for p5.js, providing autocomplete for functions like `circle()`, `dist()`, etc.
    *   Supports interfaces and type annotations for particle systems or complex logic.

---

## 3. Frontend Frameworks

Environments for building UI components.

### `react` (React JS)
*   **Engine:** Babel (Presets: `react`, `env`).
*   **Pre-loaded Libraries:** `React` (v18), `ReactDOM` (v18).
*   **Capabilities:**
    *   JSX syntax support.
    *   **Import Shims:** `import React from 'react'` and `import ReactDOM from 'react-dom/client'` are intercepted and shimmed to the global UMD builds.
    *   **Root Management:** Automatically handles `ReactDOM.createRoot` mounting and unmounting to prevent memory leaks or "Target container is not a DOM element" errors.
*   **Limitations:**
    *   Cannot import other hooks libraries (e.g., `react-router`, `framer-motion`) unless you manually inject their UMD scripts via a custom modification to the runner.
    *   CSS-in-JS libraries (like styled-components) are not pre-loaded.

### `react-app` (React App, Vite-style)
*   **Engine:** Babel (Presets: `react`, `env`; ES modules compiled to CommonJS).
*   **Workspace:** Required `App.jsx`, optional lesson-defined component files (two maximum), and optional `App.css` and `index.html`, stored in the version-1 code envelope. A plain legacy string becomes `App.jsx` alone. Learners can edit the supplied files but cannot create, delete, or rename them.
*   **Capabilities:**
    *   Accepts normal ES module exports, including named exports.
    *   Requires a default React component export and renders it to `#root` automatically.
    *   Supports shimmed imports from `react` and `react-dom/client`.
    *   Resolves top-level component imports as either `./Counter` or `./Counter.jsx`, including named and default exports.
    *   Applies `App.css` when a JSX module contains the exact import `import './App.css'`.
    *   Lesson authors can create validated workspaces with the public `serializeReactAppBundle` helper.
    *   Unmounts the previous root before each manual run.
    *   Supplying the optional host `mockApi` prop enables local mock `fetch()` before modules evaluate and adds a read-only **API Server** tab. An empty `{ routes: [] }` still enables mocking; omitting the prop preserves the ordinary runtime.
    *   Reuses fetch-mode matching, canned responses, simulated delays, HTTP/network errors, and request-level cancellation. Mock routes stay outside learner files and persistence; real network requests are blocked while mocking is enabled.
    *   Each Run aborts the previous run's pending mock requests. Config changes apply on the next Run; adding or removing the prop recreates the iframe.
    *   Execution completion means module evaluation and render submission finished. Requests from effects and event handlers may finish later. Use an `AbortController` in effects, abort it during cleanup, and ignore `AbortError` in error UI.
*   **Limitations:**
    *   This mode models a bounded portion of a Vite app, not the Vite bundler. More than two component files, nested paths, other extensions or stylesheets, arbitrary npm packages, `import.meta`, dynamic imports, and hot-module replacement are unavailable.
    *   Named exports are not rendered; only `export default` supplies the app component.

### `react-ts` (React + TypeScript)
*   **Engine:** Babel (Presets: `react`, `typescript`, `env`).
*   **Capabilities:**
    *   All capabilities of `react` mode.
    *   TypeScript syntax support for Props (`interface Props { ... }`) and Hooks (`useState<number>(0)`).

---

## 4. Server Simulation (Mock & Real)

These environments allow students to write backend-style code in the browser. They rely on a `ServerOutput` component to simulate HTTP requests.

### `hono` (Modern Web Standards)
*   **Engine:** Real Hono Library (loaded via ESM).
*   **Pre-loaded Libraries:** `hono` (v4.x via `esm.sh`).
*   **Architecture:**
    *   This is **not a mock**. It runs the actual Hono library in the browser.
    *   It utilizes Hono's web-standard `app.fetch` method to process requests.
*   **Capabilities:**
    *   Supports `app.get`, `app.post`, route parameters (`/user/:id`), and JSON responses.
    *   **Requirement:** Users **must** use `export default app` at the end of their code.
*   **Limitations:**
    *   `app.fire()` and `app.listen()` are patched/intercepted to start the communication bridge but are considered legacy usage.
    *   Node.js specific adapters (like `serve-static`) will not work.

### `hono-ts` (Hono + TypeScript)
*   **Capabilities:** Same as `hono`, but with TypeScript transpilation and editor type definitions.

### `express` (Node / Express Mock)
*   **Engine:** **Mock Object**.
*   **Architecture:** 
    *   Uses a custom JavaScript class that *mimics* the Express API.
    *   It is **not** running the actual Express library (which requires Node.js bindings).
*   **Capabilities:**
    *   `app.get()`, `app.post()`, `app.listen()`.
    *   `req.params`, `req.query`, `res.json()`, `res.status()`, `res.send()`.
    *   Designed strictly for teaching basic API routing concepts.
*   **Limitations:**
    *   **No Middleware:** `app.use()` is not fully implemented.
    *   **No Third-Party Middleware:** `cors`, `body-parser`, `morgan` cannot be imported.
    *   **No Request/Response Streams:** It simulates simple request/response cycles only.

### `express-ts` (Express + TypeScript)
*   **Capabilities:** Same as `express` mock, but with TS syntax and mock type definitions in the editor.

---

## 5. Logic & Algorithms (Headless)

Environments optimized for teaching pure logic without DOM distractions.

### `node-js` (JavaScript Console)
*   **Engine:** Native Browser JS (Scoped).
*   **Visuals:** The DOM is hidden/disabled. Output is directed strictly to the Console component.
*   **Architecture:**
    *   The runner shadows `window`, `document`, and `root` with `null` inside the execution scope.
    *   This forces students to rely on data structures and `console.log`.
    *   The Monaco language service is configured to match: `lib: ["es2020"]`
        instead of the default set, plus an ambient `console` shim. Without
        this the editor loads `lib.dom.d.ts` and advertises the very globals
        the runner nulls out — and `let name = "Ada"` merges with the
        deprecated `window.name`, striking through the learner's own variable.
        `express` and `hono` get the same treatment; `dom`, `p5`, `p5play`,
        `react`, and `react-app` keep the DOM lib, where flagging `name` is correct.
    *   Monaco's language defaults are global to the runtime, so a page with
        both a `node-js` and a `dom` sandbox can hold only one lib set at a
        time. The config is re-applied on editor focus, so the editor the
        learner is typing in is always the correctly configured one.
*   **Capabilities:** Pure JavaScript (ES6+).

### `node-ts` (TypeScript Console)
*   **Engine:** Babel (Presets: `typescript`, `env`).
*   **Visuals:** Headless (Console only).
*   **Capabilities:** Pure TypeScript. Excellent for teaching interfaces, types, and classes without UI overhead.

### `python` (Python Console)
*   **Engine:** Pyodide `314.0.8` (CPython 3.14 compiled to WebAssembly), downloaded by the host page from `cdn.jsdelivr.net`, or from `pythonFallbackUrl` if that fails.
*   **Visuals:** Headless (Console only), plus a **Program input** box above the console.
*   **Architecture:**
    *   The sandbox iframe owns a module Web Worker created from a `data:` URL (blob URLs and classic workers do not work from the opaque-origin sandbox). Pyodide never runs on the iframe's main thread.
    *   Loading starts when the iframe loads. The host page downloads the five Pyodide files once (`runtime/pythonAssets.ts`), shares them between components, and posts them to each sandbox as `ASSETS`. The sandbox must not download them itself: browsers do not cache downloads from its opaque origin, so every component would fetch ~6 MB again. The kernel reports `RUNTIME_STATUS` (`loading` / `ready` / `failed`) and the host keeps RUN CODE disabled until `ready`. A failed download, a failed start, or a start longer than 90 s reports `failed` with its own message; RETRY LOADING downloads again if the download failed, otherwise sends `RETRY`.
    *   The first boot runs setup code (`_cs_run`, `_cs_input`) and saves a ~30 MB memory snapshot (experimental `_makeSnapshot` / `makeMemorySnapshot` / `_loadSnapshot` APIs). Runs reuse the warm worker with a fresh `__main__` namespace.
    *   STOP (`STOP` message → `__STOP_MODE__`), the 10 s run limit, and the 5,000-line output limit terminate the worker and restore a new one from the snapshot (~250 ms measured). If the snapshot cannot be made, or a restore errors, crashes the worker, or takes longer than 10 s, the recipe stops using the snapshot and does a full boot.
    *   `EXECUTE.payload.stdin` carries the Program input text. Learner code and stdin never enter `srcDoc`, localStorage, or the code envelope.
    *   `loadPyodide({ jsglobals: {} })` leaves `import js` empty, and the recipe CSP is `connect-src 'none'`, so learner code cannot call browser APIs or reach the network.
    *   Tracebacks are rebuilt in Python to keep only `main.py` frames. stdout → console log; stderr and errors → console errors.
*   **Capabilities:** Most of the standard library (`math`, `random`, `json`, `re`, `collections`, `dataclasses`, `statistics`, …), classes, f-strings, big integers.
*   **Limitations:** Single file. No packages (numpy, matplotlib, micropip), `turtle`, `tkinter`, graphics, top-level `await`, or interactive input while a program runs. Each instance on a page loads its own Pyodide. In WebKit (Safari), every STOP or limit restart creates a new worker and the page gets gradually slower: restarts went from about 1.2 s to 2.9 s over 12 STOPs in testing, and recreating the iframe does not reset it; reloading the page does. Chromium and Firefox do not slow down.

React App workspaces may optionally include `App.css` and `index.html`.
Only explicitly supplied files get tabs; an empty supplied `App.css` still
shows its tab. Existing two-file bundles retain both tabs. Plain JSX source
shows only `App.jsx`. Editing preserves which optional files are present.

The optional `index.html` supports external HTTP(S) stylesheet links in
`<head>`. Links are installed in document order before imported `App.css`
and removed on the next Run. Load failures are reported in the console.
HTML body markup and scripts are not executed; React mounts automatically.
This does not add npm package imports or a Vite build pipeline.
