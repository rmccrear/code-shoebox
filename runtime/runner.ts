
import type { PythonAssets } from './pythonAssets';
import { EnvironmentMode, EnvironmentRecipe } from "./types";
import { BASE_HTML_WRAPPER, FORMAT_RUNTIME_VALUE_SOURCE } from "./templates/common";
import { EXPRESS_MOCK_SETUP } from "./templates/express";
import { HONO_MOCK_SETUP } from "./templates/hono";
import { FETCH_MOCK_SETUP } from "./templates/fetch";
import { PYTHON_CONTENT_SECURITY_POLICY, PYTHON_RECIPE_LOGIC } from "./templates/python";
import type { MockApiConfig } from "../types";

export const SANDBOX_ATTRIBUTES = "allow-scripts allow-modals allow-forms";

// CDN deps are pinned to exact versions for reproducible sandbox behavior.
// Bump deliberately: change the version, then manually verify every affected
// mode in `npm run dev` (see ENVIRONMENTS_README.md for the mode inventory).
const BABEL_CDN = '<script src="https://unpkg.com/@babel/standalone@7.26.4/babel.min.js"></script>';
const REACT_CDNS = [
  '<script crossorigin src="https://unpkg.com/react@18.3.1/umd/react.development.js"></script>',
  '<script crossorigin src="https://unpkg.com/react-dom@18.3.1/umd/react-dom.development.js"></script>',
  BABEL_CDN
];
const P5_CDN = '<script src="https://cdnjs.cloudflare.com/ajax/libs/p5.js/1.9.0/p5.min.js"></script>';
// p5.play v2, rmccrear/code-dot-org fork (LGPL-2.1) — the sprite library behind
// Code.org Game Lab (createSprite, drawSprites, keyDown, isTouching...).
// Pinned to a jsDelivr GitHub tag with stock p5.js compat baked in.
const P5PLAY_CDNS = [
  P5_CDN,
  '<script src="https://cdn.jsdelivr.net/gh/rmccrear/p5.play@v2.0.0-codex.1/lib/p5.play.js"></script>'
];
const P5_RUNTIME_STYLES = `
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
// Hono CDN - Using a module script to inject into window
const HONO_CDN = '<script type="module">import { Hono } from "https://esm.sh/hono@4.1.0"; window.Hono = Hono;</script>';

// Shared by the bounded HTML modes: full-bleed output plus the notice banners
// rendered above the learner's page.
const HTML_RUNTIME_STYLES = `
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

// The html-js family renders the learner page in its own nested document, as
// a real browser tab would. Learner html/body CSS, <html> attributes, and
// scrolling then stay inside that page instead of restyling the kernel.
//
// Security rules for the nested page frame:
// - Its sandbox matches the outer frame and never adds allow-same-origin, so
//   the page is its own opaque origin and cannot reach the kernel or its port.
// - The fixed bridge below is the first script in the page. Learner <script>
//   tags are stripped; script.js arrives later by postMessage, never srcdoc.
// - The kernel only relays known message types from the current frame.
const PAGE_BRIDGE_SOURCE = `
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

// JSON is valid JS; escaping "<" keeps the literal from closing the kernel's
// own <script> element.
const toScriptLiteral = (value: string) => JSON.stringify(value).replace(/</g, '\\u003c');

const buildHtmlPageLogic = ({ cssTab, mockFetch }: { cssTab: boolean; mockFetch: boolean }) => `
  const PAGE_HAS_CSS_TAB = ${cssTab};
  const PAGE_FRAME_SANDBOX = ${toScriptLiteral(SANDBOX_ATTRIBUTES)};
  const PAGE_BRIDGE = ${toScriptLiteral((mockFetch ? FETCH_MOCK_SETUP : '') + FORMAT_RUNTIME_VALUE_SOURCE + PAGE_BRIDGE_SOURCE)};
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

/**
 * Registry of environment configurations.
 * This makes it trivial to add new modes without creating new files.
 */
const ENV_RECIPES: Record<string, EnvironmentRecipe> = {
  html: {
    name: "HTML (single file)",
    showPlaceholder: false,
    styles: HTML_RUNTIME_STYLES,
    logic: `
      window.__RUN_MODE__ = (code, root) => {
        root.innerHTML = '';
        // The buffer renders verbatim as the srcdoc of a nested iframe with
        // sandbox="" — script execution is blocked by the browser sandbox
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
  'html-css': {
    name: "HTML & CSS (style.css)",
    showPlaceholder: false,
    styles: HTML_RUNTIME_STYLES,
    logic: `
      window.__RUN_MODE__ = (code, root) => {
        root.innerHTML = '';
        // Inline copy of parseFileBundle from runtime/fileBundle.ts — the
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
        // attribute below, not by stripping — do not change either rule.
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
  'html-js': {
    name: "HTML & JavaScript (script.js)",
    showPlaceholder: false,
    styles: HTML_RUNTIME_STYLES,
    logic: buildHtmlPageLogic({ cssTab: false, mockFetch: false }),
  },
  'html-js-fetch': {
    name: "HTML, JavaScript & Fetch (Mock API)",
    showPlaceholder: false,
    styles: HTML_RUNTIME_STYLES,
    contentSecurityPolicy: "connect-src 'none'",
    logic: buildHtmlPageLogic({ cssTab: false, mockFetch: true }),
  },
  'html-css-js': {
    name: "HTML, CSS & JavaScript (3 files)",
    showPlaceholder: false,
    styles: HTML_RUNTIME_STYLES,
    logic: buildHtmlPageLogic({ cssTab: true, mockFetch: false }),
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
    babelPresets: ['typescript', 'env'],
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
  'p5-ts': {
    name: "p5.js TS",
    cdns: [P5_CDN, BABEL_CDN],
    babelPresets: ['typescript', 'env'],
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
    babelPresets: ['react', 'env'],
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
  'react-app': {
    name: "React App (Vite-style)",
    cdns: REACT_CDNS,
    babelPresets: ['react', 'env'],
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
  'react-ts': {
    name: "React TS",
    cdns: REACT_CDNS,
    babelPresets: ['react', 'typescript', 'env'],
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
  'express-ts': {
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
  'hono-ts': {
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
  'node-js': {
    name: "Node JS",
    showPlaceholder: false,
    headless: true,
    logic: `
      window.__RUN_MODE__ = (code, root) => {
        root.innerHTML = '<div style="display:flex; flex-direction:column; align-items:center; justify-content:center; height:100%; opacity:0.3;">💻 Console Environment</div>';
        try { new Function('document', 'window', 'root', code)(null, null, null); } catch (e) { console.error(e); }
      };
    `
  },
  'node-ts': {
    name: "Node TS",
    cdns: [BABEL_CDN],
    showPlaceholder: false,
    headless: true,
    logic: `
      window.__RUN_MODE__ = (code, root) => {
        root.innerHTML = '<div style="display:flex; flex-direction:column; align-items:center; justify-content:center; height:100%; opacity:0.3;">💻 TS Console Environment</div>';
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
  logic: PYTHON_RECIPE_LOGIC,
};

ENV_RECIPES['html-js-css-media'] = {
  ...ENV_RECIPES['html-css-js'],
  name: "HTML, CSS, JavaScript & Media (4 tabs)",
};

export interface SandboxDocumentOptions {
  mockApiEnabled?: boolean;
}

export const getSandboxHtml = (
  mode: EnvironmentMode = 'dom',
  isPredictionMode: boolean = false,
  options: SandboxDocumentOptions = {},
): string => {
  const recipe = ENV_RECIPES[mode] || ENV_RECIPES.dom;
  const reactAppMockEnabled = mode === 'react-app' && options.mockApiEnabled === true;
  return BASE_HTML_WRAPPER({
    cdns: recipe.cdns,
    mocks: reactAppMockEnabled ? FETCH_MOCK_SETUP : recipe.mocks,
    styles: recipe.styles,
    logic: recipe.logic || '',
    showPlaceholder: isPredictionMode ? false : recipe.showPlaceholder,
    contentSecurityPolicy: reactAppMockEnabled ? "connect-src 'none'" : recipe.contentSecurityPolicy,
  });
};

export interface SandboxExecutionOptions {
  fixtureHtml?: string;
  fixtureCss?: string;
  mockApi?: MockApiConfig;
  /** Lines answering python input() calls. Sent per run; never stored in srcDoc. */
  stdin?: string;
}

export const executeCodeInSandbox = (
  iframeContentWindow: Window,
  code: string,
  options?: SandboxExecutionOptions,
  executionId?: number,
) => {
  const message = {
    type: 'EXECUTE',
    code,
    ...(options === undefined ? {} : { payload: options }),
    ...(executionId === undefined ? {} : { executionId }),
  };
  iframeContentWindow.postMessage(message, '*');
};

export type SandboxControlMessage = 'STOP' | 'RETRY';

/** Gives the python sandbox the Pyodide files the host page downloaded. */
export const postSandboxAssets = (iframeContentWindow: Window, assets: PythonAssets) => {
  iframeContentWindow.postMessage({ type: 'ASSETS', payload: assets }, '*');
};

/** Sends a run-control message to the kernel; modes without a hook ignore it. */
export const postSandboxControl = (
  iframeContentWindow: Window,
  type: SandboxControlMessage,
) => {
  iframeContentWindow.postMessage({ type }, '*');
};
