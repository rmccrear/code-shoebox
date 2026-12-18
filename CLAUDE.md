# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## What this is

CodeShoebox is a publishable React component library (`code-shoebox`) that embeds a self-contained, secure code playground: a Monaco editor paired with a sandboxed `<iframe>` execution engine. It supports many runtime "environment modes" (DOM, mocked Fetch API, TypeScript, p5.js, React, Express mock, Hono, headless Node). **All user code runs in the browser inside a sandboxed iframe — there is no backend.**

The repo serves a dual purpose:
- **The library** — what gets published. Entry point is `export.ts`, which exports only `CodeShoebox`, `useSandboxState`, `useAutoKey`, and the `types`/`theme` modules.
- **The local demo app** — `index.tsx` → `App.tsx` → `Demo.tsx`. This is a Vite dev harness for testing the component and is **not** part of the published package. Don't assume `App.tsx`/`Demo.tsx`/`demoPresets.ts` ship to consumers.

## Commands

```bash
npm run dev          # Vite dev server on :5173 (runs the demo app)
npm run build        # Build library: tsup bundles export.ts (cjs+esm+dts) + tailwind CSS → dist/
npm run build:demo   # Build the demo site → .demo-site/
npm run lint         # eslint .
npm test             # Vitest (run once); npm run test:watch for watch mode
npm run release      # Tag + push + publish dist branch (see Releasing below)
```

## Testing

Vitest (jsdom env, `@testing-library/react`) is configured via the `test` block in `vite.config.ts`; `test/setup.ts` wires jest-dom matchers and per-test cleanup. Run a single file with `npx vitest run runtime/runner.test.ts` (or `-t "name"` for a single test).

The suite covers **pure logic only** — the layer that's safe to assert without a browser:
- `runtime/runner.test.ts` — `getSandboxHtml` generates the correct per-mode iframe document (CDNs, mock setup, placeholder, dom fallback).
- `demoPresets.test.ts` — hash↔preset resolution and aliases.
- `hooks/useSandboxState.test.ts` — localStorage persistence, mode switching, `sessionId` bumps, ephemeral mode.

**Not covered (needs a real browser):** live iframe execution, the `postMessage`/`MessageChannel` bridge, Monaco editor, and actual code-running in each environment. Assert the *generated* sandbox via `getSandboxHtml` instead of executing it. End-to-end execution coverage exists only for python (below); for other modes, manual verification = `npm run dev` and exercise the mode in the browser.

**Browser checks (Playwright scripts in `scripts/`):** `npm run test:styles` (CI), `npm run test:html-stylesheets` (manual), and `npm run test:python`. `test:python` runs the python sandbox scenarios in Chromium, Firefox and WebKit by default (`-- --browsers=firefox`, or `msedge`/`chrome` for installed branded browsers) and serves Pyodide from the pinned `pyodide` dev dependency, so it needs no network (`PYODIDE_SOURCE=cdn` uses jsDelivr). CI's `python-browsers` job runs it on Ubuntu (Chromium, Firefox, WebKit), Windows (Firefox, Edge) and macOS (WebKit). Install engines with `npx playwright install <name>`.

## Architecture: how code execution works

The execution pipeline spans three layers. Understanding the message flow is essential before touching anything in `runtime/` or the output components.

### 1. The recipe registry (`runtime/runner.ts`)

`ENV_RECIPES` is a `Record<EnvironmentMode, EnvironmentRecipe>` — the single source of truth for every mode. **Adding a new mode means adding one entry here**, not creating new files. Each recipe declares:
- `cdns` — script tags injected into the iframe `<head>` (Babel, React UMD, p5, Hono via esm.sh).
- `babelPresets` — informational; the actual presets are hardcoded inside each recipe's `logic` string.
- `mocks` — a setup script (e.g. `EXPRESS_MOCK_SETUP`, `HONO_MOCK_SETUP`) injected before `logic`.
- `logic` — a **string of JavaScript** that defines `window.__RUN_MODE__ = (code, root, payload) => {...}`. This is the per-mode executor. It's a string because it's serialized into the iframe's `srcDoc`. DOM fixtures travel in the structured `EXECUTE.payload`; never interpolate fixture strings into `srcDoc`.
- `showPlaceholder`, `headless` — UI flags.
- `contentSecurityPolicy` — optional mode-specific CSP inserted into the generated document. Fetch-enabled modes use `connect-src 'none'`.

`getSandboxHtml(mode)` looks up the recipe and feeds it to `BASE_HTML_WRAPPER`.

### 2. The iframe kernel (`runtime/templates/common.ts`)

`BASE_HTML_WRAPPER` assembles the full `srcDoc`: `BASE_STYLES` + CDNs + `KERNEL_SCRIPTS` + mocks + recipe logic. The kernel (`KERNEL_SCRIPTS`) is the same for every mode and provides:
- A `console.*` override and shared runtime-value formatter that forward readable logs/errors to the parent as `CONSOLE_LOG` / `RUNTIME_ERROR` / `CONSOLE_WARN` messages, including unhandled promise rejections. Console arguments are described by `describeConsoleArgs` (`runtime/templates/consoleValue.ts`, a `String.raw` source string), which copies Chrome DevTools: `payload` is Chrome's one-line text (`(2) [{…}, {…}]`, `{qty: '1'}`, `<input id="tickets">`), and the sibling `parts` array has one `{ kind, text, value? }` per argument, where `value` is a JSON-safe tree snapshot (preview segments, child rows; depth 6, 2000 nodes per call, circular refs marked; native platform getters such as `Response.status` or `Event.isTrusted` are read, user-defined getters never run) that the host `Console` renders as a click-to-expand tree in Chrome's colors (issue #29 follow-up). `formatRuntimeValue` still formats uncaught errors and rejections. The html-js page bridge sends the same shape and the kernel relays `parts` unchanged; the host validates every tree with `toLogParts` and renders all text as React text, never HTML.
- A `window.require` shim (resolves `react`, `react-dom`, and anything registered in `window.__MODULE_REGISTRY__`).
- A `message` listener handling `INIT_PORT` (establishes the MessageChannel), `THEME`, and `EXECUTE` (calls `window.__RUN_MODE__(code, root, payload)`).

### 3. The host components (`components/`)

Two components own an iframe and talk to the kernel. They are selected in `CodingEnvironment.tsx` based on `environmentMode.startsWith('express'|'hono')`:
- **`OutputFrame.tsx`** — visual modes (DOM, p5, React, TS) and headless Node. Renders the iframe (hidden when headless) plus a `Console`.
- **`ServerOutput.tsx`** — server modes (Express/Hono). Hidden iframe + an HTTP-request UI. Implements a "Smart Send" handshake: it re-runs the code, waits for a `SERVER_READY` signal, then dispatches the queued `SIMULATE_REQUEST` (with a 5s startup timeout that surfaces a helpful error).

**Communication is via `postMessage` + `MessageChannel`.** On iframe load, the host sends `INIT_PORT` with a transferred `MessagePort`; the kernel replies `READY_SIGNAL` and thereafter uses the dedicated port. Server mocks also keep a fallback `window` listener.

### Mode-specific gotchas

- **p5** runs in global mode and uses a `MutationObserver` to relocate the auto-created `<canvas>` into `#root`.
- **Bounded file bundles** use one version-1 JSON envelope for the fixed `html-css` (`index.html` + `style.css`), `html-js`/`html-js-fetch` (`index.html` + `script.js`), `html-css-js` (`index.html` + `style.css` + `script.js`), `html-js-css-media` (the same three code files plus host UI), and `react-app` schemas. React App requires `App.jsx`, permits up to two lesson-defined top-level component JSX files plus optional `App.css` and `index.html` (tabs follow file presence), resolves exact local component imports with a per-run CommonJS cache, and auto-renders the entry's default export. Plain legacy code becomes the configured entry file. Runtime recipes contain inline parsers because iframe logic cannot import modules.
- **The html-js family** (`html-js`, `html-js-fetch`, `html-css-js`, `html-js-css-media`) shares `buildHtmlPageLogic` in `runner.ts`. Each Run renders the learner page as its own document in a nested `.cs-html-frame` whose sandbox equals `SANDBOX_ATTRIBUTES` — **never add `allow-same-origin`**; the page's opaque origin is what keeps learner code away from the kernel and its port. The kernel strips every parsed `<script>` (and `<noscript>`), inlines exact `style.css` links via `textContent` (escaping `</style`), copies its own CSP meta first into the page head, then a fixed bridge script. Learner `script.js` never enters any `srcdoc`: the bridge posts `CS_PAGE_READY`, the kernel replies with one `CS_PAGE_RUN` (`js`, `mockApi`), and the bridge runs it with `root = document.body`. The kernel relays only `CONSOLE_LOG`/`CONSOLE_WARN`/`RUNTIME_ERROR` from the current frame (checked by `event.source`) and resolves the run on `CS_PAGE_DONE`. Page `html`/`body` CSS therefore never touches the kernel layout (issue #26). Manual-run; `npm run test:html-stylesheets` (Playwright) checks scrolling and isolation in a real browser.
- **HTML + CSS + JavaScript + Media** reuses the `html-css-js` recipe. `mediaAssets` stops at `CodingEnvironment`/`MediaPanel`: it is read-only host state, capped at three, and must never enter the code envelope, localStorage, `OutputFrame`, an `EXECUTE` payload, or iframe `srcDoc`. Snippet strings are escaped for their target language and rendered only as React text.
- **DOM fixtures** are trusted host-owned `fixtureHtml`/`fixtureCss` values sent in `EXECUTE.payload`. The DOM recipe removes the prior fixture, installs fresh styles/markup, and only then runs learner JavaScript. Fixture tabs are read-only and bounded to `script.js`, `index.html`, and `style.css`.
- **Emmet** is an editor-only, default-off `enableEmmet` prop. Its adapter is lazy-loaded and each completion provider is gated to the opted-in HTML model because Monaco language providers are otherwise global.
- **Fetch-enabled modes** receive trusted host-owned `mockApi` routes in `EXECUTE.payload`, replace `window.fetch` with an abortable `Response`-based mock, and run learner code with top-level `await`. Routes can constrain exact queries, required header subsets, and deep-equal JSON request bodies; the most specific match wins. `html-js-fetch` shares the bounded `html-js` renderer, ships the fetch mock inside the page bridge, and adds the read-only API Server tab. Routes never enter persisted code or any `srcDoc`; `connect-src 'none'` prevents real connection APIs, and iframe permissions remain unchanged. Mock API keys are visible lesson fixtures, never secrets.
- **Python** runs Pyodide (pinned `314.0.8`) in a module Web Worker the recipe creates from a `data:` URL; blob URLs and classic workers fail from the opaque-origin sandbox. The host page downloads Pyodide (`runtime/pythonAssets.ts`: jsDelivr, then the optional `pythonFallbackUrl`) and posts it in as `ASSETS`; never fetch it from the sandbox, whose opaque origin is not cached. The kernel reports `RUNTIME_STATUS` and the host disables Run until `ready`. The first boot saves a memory snapshot; STOP (kernel `STOP` → `__STOP_MODE__`), the 10 s limit, and the 5,000-line limit terminate the worker and restore from the snapshot. Learner code and Program input (`EXECUTE.payload.stdin`) never enter `srcDoc`. `npm run test:python` checks it in real browsers (see Testing); when bumping Pyodide, bump the `pyodide` dev dependency to the same version, because the snapshot API is experimental and the check asserts the versions match.
- **React** patches `ReactDOM.createRoot` to capture and unmount the root between runs (prevents leaks / "container not found").
- **Express** is a hand-written mock object (`templates/express.ts`), *not* the real library — no middleware, no `app.use`.
- **Hono** is the *real* library loaded from `esm.sh`. User code **must** `export default app`. `.fire()`/`.listen()` are patched to start the bridge. TS/`export default` is handled by transpiling to CommonJS via Babel and reading `module.exports.default`.

## State, persistence, and presets

- **`hooks/useSandboxState.ts`** is the primary consumer-facing hook. It owns `code`, `environmentMode`, `themeMode`, `activeThemeName`, and a numeric `sessionId`. Pass a `persistenceKey` to enable per-mode localStorage persistence (key shape `cs_<persistenceKey>_code_<mode>`); omit it for an ephemeral scratchpad. Switching modes loads that mode's saved code or its starter (`constants.ts`) and **bumps `sessionId`**.
- **`sessionId` is the remount signal.** `CodeShoebox` keys `CodingEnvironment` on it; incrementing it forces a full editor/iframe remount. Reset and mode-switch both rely on this.
- **`hooks/useEditorHashPresets.ts`** (demo only) syncs `window.location.hash` ↔ presets defined in `demoPresets.ts`.

## Layout constraint

`CodeShoebox` fills its parent (`height: 100%`). The parent **must** have a defined height or the editor collapses to 0px. This is the most common integration bug — see README.

## Releasing

Publishing is GitHub-branch-based (not npm registry). Consumers install via `github:rmccrear/code-shoebox#vX.Y.Z` or `#dist`.

1. Bump `version` in `package.json`.
2. Commit — **the latest commit message becomes the git tag annotation.**
3. `npm run release` → tags `v<version>`, pushes the tag, then runs `publish:dist` (build + `scripts/prepare-dist.js` rewrites `package.json` paths + `gh-pages` pushes `dist/` to the `dist` branch).

`scripts/prepare-dist.js` strips the `dist/` prefix from `main`/`module`/`types`, removes the `files` allowlist, and drops `scripts`/`devDependencies` for the published artifact. The demo deploys separately via `npm run publish:demo` to the `demo` branch.

## Reference docs

- `ENVIRONMENTS_README.md` — authoritative, detailed inventory of every environment mode, its engine, pre-loaded libs, and limitations. Read it before changing runtime behavior.
- `template_descriptions/*.md` — per-mode learner-facing capability docs.
- `docs.ts` — in-app API reference data (p5, etc.) shown in the `HelpSidebar`.
