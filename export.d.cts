import * as react from 'react';
import react__default from 'react';

interface ThemeColors {
    primary: string;
    primaryForeground: string;
    ring: string;
    sidebarPrimary: string;
    sidebarPrimaryForeground: string;
    sidebarRing: string;
    background?: string;
    foreground?: string;
    [key: string]: string | undefined;
}
interface Theme {
    name: string;
    light: ThemeColors;
    dark: ThemeColors;
}
declare const baseTheme: Theme;
declare const borisTheme: Theme;
declare const modernLabTheme: Theme;
declare const themes: Theme[];

interface ExecutionMessage {
    type: 'EXECUTE_CODE';
    payload: string;
}
type ThemeMode = 'light' | 'dark';
/** Load state of a mode's runtime. Only python reports anything but 'ready'. */
interface RuntimeStatus {
    state: 'loading' | 'ready' | 'failed';
    /** Learner-facing explanation, e.g. why loading failed. */
    message?: string;
    /** Technical detail shown only in debug mode. */
    detail?: string;
}
type EnvironmentMode = 'html' | 'html-css' | 'html-js' | 'html-js-fetch' | 'html-css-js' | 'html-js-css-media' | 'dom' | 'fetch' | 'p5' | 'p5-ts' | 'p5play' | 'react' | 'react-app' | 'typescript' | 'react-ts' | 'express' | 'express-ts' | 'node-js' | 'node-ts' | 'hono' | 'hono-ts' | 'python';
type JsonValue = null | boolean | number | string | readonly JsonValue[] | {
    readonly [key: string]: JsonValue;
};
type MockApiMethod = 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE';
interface MockApiRouteBase {
    method: MockApiMethod;
    path: string;
    /** Exact query match. Routes without this field accept any query string. */
    query?: Readonly<Record<string, string>>;
    /** Required request headers. Names are case-insensitive; extra learner headers are allowed. */
    requestHeaders?: Readonly<Record<string, string>>;
    /** Deep-equal JSON request body match. Object key order is ignored. */
    requestBody?: JsonValue;
    /** Overrides the API-wide simulated latency for this route. */
    delayMs?: number;
}
type MockApiRoute = MockApiRouteBase & ({
    networkError: true;
    errorMessage?: string;
    body?: never;
    status?: never;
    headers?: never;
} | {
    networkError?: false;
    body: JsonValue;
    status?: number;
    headers?: Readonly<Record<string, string>>;
});
interface MockApiConfig {
    /** Defaults to 1000 ms so learners can observe that awaited data arrives later. */
    defaultDelayMs?: number;
    routes: readonly MockApiRoute[];
}
type MediaAsset = {
    kind: 'image';
    name: string;
    src: string;
    alt: string;
} | {
    kind: 'audio';
    name: string;
    src: string;
} | {
    kind: 'video';
    name: string;
    src: string;
};
interface EditorProps {
    initialCode: string;
    onChange: (code: string) => void;
    theme?: ThemeMode;
}
/** 'auto' uses the touch layout when touch is the main input, and lets the learner switch; 'always' forces it on. */
type TouchUi = 'auto' | 'always' | 'off';
interface CodeShoeboxProps {
    /** Prototype: phone layout, coding key row and larger touch targets. Defaults to 'off'. */
    touchUi?: TouchUi;
    /** Optional browser worker factory. CodeMirror invokes it only for editable TS/TSX lessons. */
    createTypeScriptWorker?: () => Worker;
    code: string;
    onCodeChange: (code: string) => void;
    environmentMode: EnvironmentMode;
    /** Trusted host-authored markup restored before each run in dom mode. */
    fixtureHtml?: string;
    /** Trusted host-authored styles restored with fixtureHtml in dom mode. */
    fixtureCss?: string;
    /** Host-authored media shown read-only in html-js-css-media mode. */
    mediaAssets?: readonly MediaAsset[];
    /** Enables Emmet abbreviation completions in editable HTML models. */
    enableEmmet?: boolean;
    /** Cmd/Ctrl+S and Cmd/Ctrl+R run the code while focus is inside the component, replacing the browser's save dialog and reload. Defaults to true. Shift+Cmd/Ctrl+R still reloads. */
    runHotkeys?: boolean;
    /** Host-authored, local-only routes for fetch and html-js-fetch; supplying this also enables mocking in react-app. */
    mockApi?: MockApiConfig;
    themeMode: ThemeMode;
    theme: Theme;
    sessionId?: number;
    prediction_prompt?: react__default.ReactNode;
    /** Enables verbose system logging for debugging communication issues */
    debugMode?: boolean;
    /**
     * Initial text for python mode's Program input box. Each line answers one
     * input() call. Learners can edit it; it is not persisted.
     */
    pythonInput?: string;
    /**
     * Base URL of a self-hosted copy of the pinned Pyodide files, used by python
     * mode when jsDelivr is blocked or down. Must hold pyodide.mjs,
     * pyodide.asm.mjs, pyodide.asm.wasm, pyodide-lock.json and python_stdlib.zip
     * from the same version; a copy of another version is rejected.
     */
    pythonFallbackUrl?: string;
}

declare const CodeShoebox: react__default.FC<CodeShoeboxProps>;

declare const useSandboxState: (persistenceKey?: string, initialCodeOverride?: string, defaultMode?: EnvironmentMode) => {
    environmentMode: EnvironmentMode;
    themeMode: ThemeMode;
    activeThemeName: string;
    code: string;
    sessionId: number;
    setEnvironmentMode: (newMode: EnvironmentMode) => void;
    setThemeMode: react.Dispatch<react.SetStateAction<ThemeMode>>;
    setActiveThemeName: react.Dispatch<react.SetStateAction<string>>;
    setCode: react.Dispatch<react.SetStateAction<string>>;
    resetCode: () => void;
};

/**
 * Generates a deterministic persistence key based on:
 * 1. The current browser URL path.
 * 2. A unique identifier (e.g., the prompt/question text).
 * 3. The initial code (optional, to distinguish exercises with identical prompts).
 *
 * @param identifier The unique text identifying this specific editor (e.g., the prompt).
 * @param initialCode Optional code snippet to ensure uniqueness if prompts are identical.
 * @param prefix Optional prefix to namespace the key (default: 'auto').
 * @returns A unique hash string to be passed to useSandboxState.
 */
declare const useAutoKey: (identifier: string, initialCode?: string, prefix?: string) => string;

/** A bounded React App workspace. `App.jsx` is required; `App.css` and `index.html` are optional. */
type ReactAppBundleInput = {
    'App.jsx': string;
    'App.css'?: string;
    'index.html'?: string;
    [fileName: string]: string | undefined;
};
/** Serialize and validate the public, bounded `react-app` workspace format. */
declare const serializeReactAppBundle: (files: Readonly<ReactAppBundleInput>) => string;

export { CodeShoebox, type CodeShoeboxProps, type EditorProps, type EnvironmentMode, type ExecutionMessage, type JsonValue, type MediaAsset, type MockApiConfig, type MockApiMethod, type MockApiRoute, type ReactAppBundleInput, type RuntimeStatus, type Theme, type ThemeColors, type ThemeMode, type TouchUi, baseTheme, borisTheme, modernLabTheme, serializeReactAppBundle, themes, useAutoKey, useSandboxState };
