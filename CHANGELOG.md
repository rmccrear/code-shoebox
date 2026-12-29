# Changelog

## 1.0.45-c — 2026-12-28 (CodeMirror QA)

- Adds the optional `touchUi` prop, a layout for phones and tablets
  ([#37](https://github.com/rmccrear/code-shoebox/pull/37)). It is `'off'` by
  default; `'auto'` applies it when touch is the main input and gives learners
  with a touchscreen a switch that is remembered on the device.
- On a phone, Code and Output take turns. Typing opens a full-screen view that
  stays through Run and Output until the learner taps the X.
- A row of coding keys sits above the on-screen keyboard, and smart quotes and
  dashes become plain ones.
- While it covers the page the root has `data-docked`, so a host can raise it
  above its own fixed bars.
- For everyone: the pane dividers can be dragged by touch as well as by mouse.

## 1.0.44-c — 2026-12-17 (CodeMirror QA)

- Python is downloaded once by the host page and shared by every `python`
  component, then cached by the browser. Before, each component downloaded
  ~6 MB again on every mount.
- Adds the optional `pythonFallbackUrl` prop: a self-hosted copy of the Pyodide
  files, used when jsDelivr is blocked, down, or silent for 10 s.
- A blocked download and a slow start now show different messages. Python gets
  90 s to start, not counting the download (was 30 s including it).
- The python sandbox has no network access (`connect-src 'none'`). Host pages
  with a CSP must now allow `cdn.jsdelivr.net` in their own `connect-src`.
- A snapshot restore that hangs falls back to a full boot (ported from
  [#34](https://github.com/rmccrear/code-shoebox/pull/34)).

## 1.0.43-c — 2026-12-09 (CodeMirror QA)

- Cmd/Ctrl+S and Cmd/Ctrl+R now run the code while focus is inside the
  component, replacing the browser's save dialog and reload (Send in Express
  and Hono modes). Shift+Cmd/Ctrl+R still reloads. Opt out with
  `runHotkeys={false}`.

## 1.0.42-c — 2026-11-24 (CodeMirror QA)

- Adds the Python console mode from stable v1.0.40
  ([#32](https://github.com/rmccrear/code-shoebox/pull/32), ported in
  [#33](https://github.com/rmccrear/code-shoebox/pull/33)): real Python 3.14
  (Pyodide 314.0.8) in a Web Worker inside the sandbox, a Program input box
  for `input()` (optional `pythonInput` prop), LOADING PYTHON… / STOP /
  RETRY LOADING run controls, 10 s and 5,000-line limits, and snapshot
  restarts in about a quarter of a second.
- CodeMirror edits Python as `main.py` with `@codemirror/lang-python`; Monaco
  uses its built-in Python language.
- Python output appears in the DevTools-style console as plain text.
- Toggling prediction mode no longer cuts off console output in console-only
  modes.
- Retain CodeMirror defaults, opt-in HTML Emmet, the optional TypeScript
  checker, and the DevTools-style console.

## 1.0.41-c — 2026-11-03 (CodeMirror QA)

- The Console copies Chrome DevTools (follow-up to
  [#29](https://github.com/rmccrear/code-shoebox/issues/29)). Plain log rows
  use Chrome's base text (`#1f1f1f` light, `#e3e3e3` dark) and its exact value
  colors, so numbers read as blue against the text.
- Console text is Chrome's one-line format: `(3) [1, 2, 3]`, `[1]`, `{qty: '1'}`,
  `(2) [{…}, {…}]`, `Map(2) {'a' => 1, 'b' => 2}`, `5n`, `-0`, `ƒ greet() {…}`.
  `console.log(element)` prints the element's HTML (`<input id="tickets">`)
  instead of `{}`. The plain-text `payload`/`content` changes accordingly;
  uncaught errors and rejections keep their text.
- Objects, arrays, Maps, Sets and elements expand with ▶/▼ to one row per
  property or child node. The tree is a snapshot taken at log time (depth 6,
  2000 nodes per call; circular references are marked). Like Chrome, native
  platform getters are read, so `console.log(response)` shows
  `Response {…, status: 200, ok: true, …}`; user-defined getters never run.
- Log rows wrap like Chrome's console (pre-wrap, breaking long words only when
  needed) instead of running past the panel; wrapped tree rows stay aligned.
  Console parts gain an optional `value` tree; older hosts ignore it.
- Retain CodeMirror defaults, opt-in HTML Emmet and the optional TypeScript checker.

## 1.0.40-c — 2026-11-02 (CodeMirror QA)

- Fix [#29](https://github.com/rmccrear/code-shoebox/issues/29)
  ([#30](https://github.com/rmccrear/code-shoebox/pull/30)): the Console shows
  value types the way DevTools does. Top-level strings print plain, numbers,
  bigints and booleans print blue, and `null`/`undefined` print gray, so
  `console.log("1")` and `console.log(1)` no longer look the same.
- Console messages keep the joined string in `payload` and add a `parts` array
  (`{ kind, text }` per argument); log entries gain an optional `parts` field.
  Hosts and messages without `parts` render as before.
- Retain CodeMirror defaults, opt-in HTML Emmet and the optional TypeScript checker.

## 1.0.39-c — 2026-10-28 (CodeMirror QA)

- Incorporate the v1.0.39 fix for [#26](https://github.com/rmccrear/code-shoebox/issues/26)
  ([#28](https://github.com/rmccrear/code-shoebox/pull/28)): HTML + JavaScript,
  HTML + JavaScript + Fetch, HTML + CSS + JavaScript and its Media variant render
  each Run in an isolated nested page frame, so learner `html`/`body` CSS no longer
  breaks preview scrolling.
- Retain CodeMirror defaults, opt-in HTML Emmet and the optional TypeScript checker.

## 1.0.39 — 2026-10-28

- Fix [#26](https://github.com/rmccrear/code-shoebox/issues/26) ([#27](https://github.com/rmccrear/code-shoebox/pull/27)):
  HTML + JavaScript, HTML + JavaScript + Fetch, HTML + CSS + JavaScript and its
  Media variant now render each Run in an isolated nested page frame. Learner
  `html`/`body` CSS (such as a centered full-height layout) no longer restyles
  the playground's internal document, so the preview scrolls normally.
- The page frame never gets `allow-same-origin`; `script.js` is delivered by
  message rather than embedded in any `srcdoc`.

## 1.0.38-c — 2026-10-20 (CodeMirror QA)

- Add optional TypeScript diagnostics through a host worker factory and a separately
  bundled `ts-checker.worker.js` export, suitable for Vite automatic asset handling.
- Start the checker only for editable TS/TSX lessons; preserve lightweight JS/JSX,
  read-only previews and independent Emmet support.

## 1.0.37-c — 2026-10-18 (CodeMirror QA)

- Incorporate the v1.0.37 external stylesheet fixes in the CodeMirror QA build.
- Retain CodeMirror defaults, opt-in HTML Emmet, Tab completion and no TypeScript
  compiler service.
- Publish compiled QA artifacts on `dist-c` and tag `v1.0.37-c`.

## 1.0.37 — 2026-10-18

- Fix [#24](https://github.com/rmccrear/code-shoebox/pull/24): allow external
  stylesheet links in HTML + CSS + JavaScript mode and its Media variant,
  matching HTML and HTML + CSS modes.
- Preserve head styles and stylesheet order, and remove prior resources on Run.

## 1.0.36-c — 2026-10-15 (CodeMirror QA)

- Default to CodeMirror 6 with HTML/CSS/JS/JSX/TS/TSX language support, snippets,
  local-name completion, per-file undo history and Tab completion.
- Preserve opt-in HTML Emmet through `enableEmmet` for Emmet lessons.
- Omit the experimental TypeScript compiler worker and its download.
- Publish compiled QA artifacts on `dist-c` and tag `v1.0.36-c`.

## 1.0.35 — 2026-10-09

- Fix [#20](https://github.com/rmccrear/code-shoebox/issues/20): distributed
  resets and utilities now apply only to the CodeShoebox root and descendants.
  Importing `code-shoebox/styles.css` no longer resets host controls or overrides
  host utilities. The ordinary CSS import requires no host cascade-layer setup.
- Namespace the package's animation keyframes to avoid host animation collisions.
- Preserve the host font on the component root and controls while retaining
  explicitly chosen monospace fonts for source code.
- Hosts that used the package stylesheet to style unrelated page elements must
  supply their own reset and utilities.
