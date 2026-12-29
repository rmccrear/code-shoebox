import React, { useState, useEffect, useRef, useCallback, useMemo } from 'react';
import {
  Play,
  CheckCircle2,
  FileCode,
  Lock,
  Columns,
  Rows,
  GripVertical,
  GripHorizontal,
  LoaderCircle,
  Monitor,
  RotateCcw,
  Smartphone,
  Square,
  X
} from 'lucide-react';
import { ReadOnlyCodeViewer } from './ReadOnlyCodeViewer';
import { MediaPanel } from './MediaPanel';
import { ApiServerPanel } from './ApiServerPanel';
import { isMockApiEnabled } from '../runtime/mockApi';
import { OutputFrame } from './OutputFrame';
import { ServerOutput } from './ServerOutput';
import { Button } from './Button';
import { isRunHotkey, getRunHotkeyHint } from './runHotkeys';
import { useTouchWorkspace } from './useTouchWorkspace';
import { chooseTouchLayout } from './touchPreference';
import { ThemeMode, TouchUi, EnvironmentMode, MediaAsset, MockApiConfig, RuntimeStatus } from '../types';
import {
  HTML_CSS_FILE_NAMES,
  HTML_JS_FILE_NAMES,
  HTML_CSS_JS_FILE_NAMES,
  REACT_APP_FILE_NAMES,
  parseReactAppBundle,
  parseFileBundle,
  serializeReactAppBundle,
  serializeFileBundle,
} from '../runtime/fileBundle';

type EditorFileName = string;
type WorkspaceTab = EditorFileName | 'media' | 'api-server';

const BUNDLE_MODE_CONFIG = {
  'html-css': { files: HTML_CSS_FILE_NAMES, hasMediaTab: false },
  'html-js': { files: HTML_JS_FILE_NAMES, hasMediaTab: false },
  'html-js-fetch': { files: HTML_JS_FILE_NAMES, hasMediaTab: false },
  'html-css-js': { files: HTML_CSS_JS_FILE_NAMES, hasMediaTab: false },
  'html-js-css-media': { files: HTML_CSS_JS_FILE_NAMES, hasMediaTab: true },
} as const satisfies Partial<Record<EnvironmentMode, {
  files: readonly EditorFileName[];
  hasMediaTab: boolean;
}>>;

const getDisplayFilename = (mode: EnvironmentMode): string =>
  mode === 'html' ? 'index.html'
    : mode === 'react-app' ? 'App.jsx'
    : mode === 'python' ? 'main.py'
    : `${mode}.script`;

const getCodeLanguage = (mode: EnvironmentMode, filename?: string): string => {
  if (filename?.endsWith('.html')) return 'html';
  if (filename?.endsWith('.css')) return 'css';
  if (filename?.endsWith('.js')) return 'javascript';
  if (mode === 'html') return 'html';
  if (mode === 'python') return 'python';
  if (['typescript', 'react-ts', 'express-ts', 'hono-ts', 'node-ts', 'p5-ts'].includes(mode)) {
    return 'typescript';
  }
  return 'javascript';
};

const READY_STATUS: RuntimeStatus = { state: 'ready' };

const CodeEditor = React.lazy(() => import('./CodeEditor').then((module) => ({
  default: module.CodeEditor,
})));

interface CodingEnvironmentProps {
  code: string;
  onChange: (code: string) => void;
  onRun: () => void;
  isRunning: boolean;
  runTrigger: number;
  themeMode: ThemeMode;
  environmentMode: EnvironmentMode;
  fixtureHtml?: string;
  fixtureCss?: string;
  mediaAssets?: readonly MediaAsset[];
  enableEmmet?: boolean;
  createTypeScriptWorker?: () => Worker;
  mockApi?: MockApiConfig;
  sessionId: number;
  predictionPrompt?: React.ReactNode;
  debugMode?: boolean;
  onExecutionComplete?: () => void;
  runtimeStatus?: RuntimeStatus;
  onRuntimeStatus?: (status: RuntimeStatus) => void;
  onStop?: () => void;
  onRetry?: () => void;
  stopTrigger?: number;
  retryTrigger?: number;
  pythonInput?: string;
  pythonFallbackUrl?: string;
  runHotkeys?: boolean;
  touchUi?: TouchUi;
}

export const CodingEnvironment: React.FC<CodingEnvironmentProps> = ({ 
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
  touchUi = 'off',
}) => {
  const [predictionAnswer, setPredictionAnswer] = useState('');
  const [isPredictionLocked, setIsPredictionLocked] = useState(false);
  const [layout, setLayout] = useState<'horizontal' | 'vertical'>('horizontal');
  const [editorRatio, setEditorRatio] = useState(0.5);
  const [isDragging, setIsDragging] = useState(false);
  const [sendTrigger, setSendTrigger] = useState(0);

  const containerRef = useRef<HTMLDivElement>(null);
  const rootRef = useRef<HTMLDivElement>(null);
  const { isTouch, canSwitch, isPhone, aboveKeyboard } = useTouchWorkspace(rootRef, touchUi);
  const [phonePane, setPhonePane] = useState<'code' | 'output'>('code');
  const [isTyping, setIsTyping] = useState(false);
  const isTypingAboveKeyboard = isTouch && isTyping && aboveKeyboard !== null;
  // On a phone, typing opens a full-screen view that outlasts the keyboard, so
  // Run and Output don't drop the student back into the page. The X closes it.
  const [isFullScreen, setIsFullScreen] = useState(false);
  useEffect(() => {
    if (!isPhone) setIsFullScreen(false);
    else if (isTypingAboveKeyboard) setIsFullScreen(true);
  }, [isPhone, isTypingAboveKeyboard]);
  const isDocked = isTypingAboveKeyboard || (isPhone && isFullScreen);
  // An iPad with a hardware keyboard has no on-screen keyboard, so it needs no
  // key row. A framed page can't tell, so it always gets one.
  const showKeys = isTouch && isTyping && (isPhone || aboveKeyboard !== null || window.self !== window.top);
  const isPredictionFulfilled = !predictionPrompt || predictionAnswer.trim().length > 0;
  const isPredictionSourceMode = !!predictionPrompt || isPredictionLocked;
  const mockApiEnabled = isMockApiEnabled(environmentMode, mockApi);

  const bundleModeConfig = environmentMode in BUNDLE_MODE_CONFIG
    ? BUNDLE_MODE_CONFIG[environmentMode as keyof typeof BUNDLE_MODE_CONFIG]
    : null;
  const reactAppParse = useMemo(
    () => {
      if (environmentMode !== 'react-app') return { bundle: null, error: null };
      try {
        return { bundle: parseReactAppBundle(code), error: null };
      } catch (error) {
        return {
          bundle: null,
          error: error instanceof Error ? error.message : String(error),
        };
      }
    },
    [environmentMode, code]
  );
  const reactAppBundle = reactAppParse.bundle;
  const reactAppBundleError = reactAppParse.error;
  const editableBundleFileNames = environmentMode === 'react-app'
    ? reactAppBundle?.fileNames ?? REACT_APP_FILE_NAMES
    : bundleModeConfig?.files ?? null;
  const isEditableBundleMode = editableBundleFileNames !== null;
  const hasDomFixtures = environmentMode === 'dom'
    && (fixtureHtml !== undefined || fixtureCss !== undefined);
  const visibleTabs = useMemo<WorkspaceTab[]>(() => {
    if (editableBundleFileNames) {
      return [
        ...editableBundleFileNames,
        ...(bundleModeConfig?.hasMediaTab ? ['media' as const] : []),
        ...(mockApiEnabled ? ['api-server' as const] : []),
      ];
    }
    if (environmentMode === 'fetch') return ['script.js', 'api-server'];
    if (!hasDomFixtures) return ['script.js'];
    return [
      'script.js',
      ...(fixtureHtml !== undefined ? ['index.html' as const] : []),
      ...(fixtureCss !== undefined ? ['style.css' as const] : []),
    ];
  }, [editableBundleFileNames, bundleModeConfig, environmentMode, mockApiEnabled, hasDomFixtures, fixtureHtml, fixtureCss]);
  const isTabbedMode = visibleTabs.length > 1;
  const [activeTab, setActiveTab] = useState<WorkspaceTab>(
    editableBundleFileNames?.[0] ?? 'script.js'
  );
  const selectedTab = visibleTabs.includes(activeTab) ? activeTab : visibleTabs[0];
  const selectedFile = selectedTab === 'media' || selectedTab === 'api-server' ? null : selectedTab;
  const files = useMemo<Record<string, string> | null>(() => {
    if (reactAppBundle) return reactAppBundle.files;
    if (environmentMode === 'react-app') return null;
    return bundleModeConfig ? parseFileBundle(code, bundleModeConfig.files) : null;
  }, [reactAppBundle, environmentMode, bundleModeConfig, code]);

  useEffect(() => {
    if (!visibleTabs.includes(activeTab)) setActiveTab(visibleTabs[0]);
  }, [activeTab, visibleTabs]);

  const editorCode = isEditableBundleMode && files && selectedFile
    ? files[selectedFile]
    : hasDomFixtures && selectedFile === 'index.html'
      ? fixtureHtml ?? ''
      : hasDomFixtures && selectedFile === 'style.css'
        ? fixtureCss ?? ''
        : code;
  const displayedFilename = isTabbedMode && selectedFile
    ? selectedFile
    : getDisplayFilename(environmentMode);
  const displayedLanguage = getCodeLanguage(
    environmentMode,
    isTabbedMode ? selectedFile ?? undefined : undefined
  );
  const handleEditorChange = (value: string | undefined) => {
    const next = value || '';
    if (isEditableBundleMode && files && selectedFile) {
      const nextFiles = { ...files, [selectedFile]: next };
      onChange(environmentMode === 'react-app'
        ? serializeReactAppBundle(nextFiles as { 'App.jsx': string })
        : serializeFileBundle(nextFiles as Parameters<typeof serializeFileBundle>[0]));
    } else if (!hasDomFixtures || selectedFile === 'script.js') {
      onChange(next);
    }
  };

  const closeKeyboard = () => {
    if (document.activeElement instanceof HTMLElement) document.activeElement.blur();
  };

  const showPhonePane = (pane: 'code' | 'output') => {
    if (pane === 'output') closeKeyboard();
    setPhonePane(pane);
  };

  const handleRunClick = () => {
    if (predictionPrompt) setIsPredictionLocked(true);
    if (isPhone) showPhonePane('output');
    onRun();
  };

  const closeFullScreen = () => {
    closeKeyboard();
    setIsFullScreen(false);
    // The page can scroll behind the full-screen view, so come back to the sandbox.
    requestAnimationFrame(() => rootRef.current?.scrollIntoView({ block: 'nearest' }));
  };

  const handlePointerDown = (e: React.PointerEvent) => {
    e.preventDefault();
    setIsDragging(true);
  };

  const handlePointerMove = useCallback((e: PointerEvent) => {
    if (!isDragging || !containerRef.current) return;
    const rect = containerRef.current.getBoundingClientRect();
    const newRatio = layout === 'horizontal'
      ? (e.clientX - rect.left) / rect.width
      : (e.clientY - rect.top) / rect.height;
    setEditorRatio(Math.max(0.2, Math.min(0.8, newRatio)));
  }, [isDragging, layout]);

  const handlePointerUp = useCallback(() => setIsDragging(false), []);

  useEffect(() => {
    if (isDragging) {
      window.addEventListener('pointermove', handlePointerMove);
      window.addEventListener('pointerup', handlePointerUp);
      window.addEventListener('pointercancel', handlePointerUp);
    } else {
      window.removeEventListener('pointermove', handlePointerMove);
      window.removeEventListener('pointerup', handlePointerUp);
      window.removeEventListener('pointercancel', handlePointerUp);
    }
    return () => {
      window.removeEventListener('pointermove', handlePointerMove);
      window.removeEventListener('pointerup', handlePointerUp);
      window.removeEventListener('pointercancel', handlePointerUp);
    };
  }, [isDragging, handlePointerMove, handlePointerUp]);

  const isServerMode = environmentMode.startsWith('express') || environmentMode.startsWith('hono');
  const isPython = environmentMode === 'python';

  const handleRunHotkey = (event: React.KeyboardEvent<HTMLDivElement>) => {
    if (!isRunHotkey(event)) return;
    // Always swallow the browser's save dialog / reload, even when Run is unavailable.
    event.preventDefault();
    if (event.repeat) return;
    if (isServerMode) {
      setSendTrigger((n) => n + 1);
      return;
    }
    // Mirror the toolbar: no Run button is rendered while Python loads/fails or runs (STOP).
    if (isPython && (runtimeStatus.state !== 'ready' || isRunning)) return;
    if ((isRunning && !mockApiEnabled) || !isPredictionFulfilled) return;
    handleRunClick();
  };

  const paneSwitch = (
    <div className={`flex p-0.5 rounded-lg ${themeMode === 'dark' ? 'bg-white/10' : 'bg-gray-100'}`}>
      {(['code', 'output'] as const).map((pane) => (
        <button
          key={pane}
          type="button"
          aria-pressed={phonePane === pane}
          onClick={() => showPhonePane(pane)}
          className={`h-9 px-4 rounded-md text-sm font-medium ${phonePane === pane
            ? (themeMode === 'dark' ? 'bg-gray-600 text-white' : 'bg-white shadow-sm text-blue-600')
            : 'opacity-60'}`}
        >
          {pane === 'code' ? 'Code' : 'Output'}
        </button>
      ))}
    </div>
  );

  const fileTabs = (
      <div className="flex min-w-0 items-center gap-1 overflow-x-auto whitespace-nowrap">
        {visibleTabs.map((tab) => {
          const isMediaTab = tab === 'media';
          const isApiServerTab = tab === 'api-server';
          const isFixtureFile = hasDomFixtures && tab !== 'script.js';
          const isReadOnlyTab = isMediaTab || isApiServerTab || isFixtureFile;
          const tabLabel = isMediaTab ? 'Media' : isApiServerTab ? 'API Server' : tab;
          return (
          <button
            key={tab}
            type="button"
            onClick={() => setActiveTab(tab)}
            title={isMediaTab ? 'Read-only media' : isApiServerTab ? 'Read-only mock API' : isFixtureFile ? 'Fixed fixture' : undefined}
            aria-pressed={selectedTab === tab}
            className={`${isTouch ? 'px-3 h-9 text-sm' : 'px-2 py-1 text-xs'} rounded font-mono font-medium transition-colors ${
              selectedTab === tab
                ? (themeMode === 'dark' ? 'bg-white/10 text-blue-400' : 'bg-blue-50 text-blue-600')
                : 'opacity-50 hover:opacity-80'
            }`}
          >
            {tabLabel}
            {isReadOnlyTab && <Lock aria-hidden="true" className="ml-1 inline h-3 w-3" />}
          </button>
          );
        })}
      </div>
  );

  return (
    <div
      ref={rootRef}
      data-touch={isTouch ? (isPhone ? 'phone' : 'tablet') : undefined}
      data-docked={isDocked || undefined}
      style={isDocked ? {
        position: 'fixed', left: 0, right: 0, zIndex: 2000,
        ...(aboveKeyboard ?? { top: 0, bottom: 0 }),
      } : undefined}
      onKeyDownCapture={runHotkeys ? handleRunHotkey : undefined}
      className={`flex-1 flex flex-col overflow-hidden ${themeMode === 'dark' ? 'bg-[#1e1e1e]' : 'bg-white'}`}
    >
      {/* Prediction UI */}
      {predictionPrompt && !isDocked && (
        <div className={`p-4 border-b flex gap-4 ${themeMode === 'dark' ? 'bg-[#252526] border-white/10' : 'bg-blue-50 border-blue-100'}`}>
          <div className="flex-1">
            <h3 className="text-xs font-bold uppercase tracking-wider text-purple-500 mb-2">Knowledge Check</h3>
            <div className="text-sm opacity-80 mb-3">{predictionPrompt}</div>
            <textarea
              value={predictionAnswer}
              onChange={(e) => setPredictionAnswer(e.target.value)}
              disabled={isPredictionLocked}
              placeholder="What will happen when the code runs?"
              className={`w-full p-2 text-sm rounded border focus:ring-1 focus:ring-purple-500 outline-none transition-all ${themeMode === 'dark' ? 'bg-black/20 border-white/10 text-white' : 'bg-white border-gray-200'}`}
            />
          </div>
        </div>
      )}

      {/* Toolbar */}
      <div
        // While docked, losing focus moves the toolbar out from under the finger
        // before the tap lands, so taps here must not take focus.
        onMouseDown={isDocked ? (event) => event.preventDefault() : undefined}
        className={`h-12 ${isPhone ? 'px-2' : 'px-4'} border-b flex items-center justify-between ${themeMode === 'dark' ? 'bg-[#1e1e1e] border-white/10 text-gray-400' : 'bg-white border-gray-100'}`}>
        <div className="flex min-w-0 items-center gap-2 overflow-hidden">
          {!isPhone && <FileCode className="h-4 w-4 shrink-0 text-blue-500" />}
          {isPhone ? paneSwitch : isTabbedMode ? fileTabs : (
            <span className="text-xs font-mono font-medium hidden sm:inline">{getDisplayFilename(environmentMode)}</span>
          )}
        </div>
        
        <div className={`flex items-center ${isPhone ? 'gap-2' : 'gap-4'}`}>
          {isPhone && isDocked ? (
            <button
              type="button"
              onClick={closeFullScreen}
              aria-label="Close full screen"
              title="Close full screen"
              className="h-10 w-10 shrink-0 flex items-center justify-center rounded-md opacity-60 hover:opacity-100"
            >
              <X size={20} />
            </button>
          ) : canSwitch && (
            <button
              type="button"
              onClick={() => chooseTouchLayout(isTouch ? 'desktop' : 'touch')}
              aria-label={isTouch ? 'Use desktop layout' : 'Use touch layout'}
              title={isTouch ? 'Use desktop layout' : 'Use touch layout'}
              className="h-10 w-10 shrink-0 flex items-center justify-center rounded-md opacity-60 hover:opacity-100"
            >
              {isTouch ? <Monitor size={18} /> : <Smartphone size={18} />}
            </button>
          )}
          {/* Enhanced Layout Switcher */}
          {!isPhone && <div className="flex bg-black/5 dark:bg-white/5 p-0.5 rounded-lg border border-black/5 dark:border-white/5">
            <button 
              onClick={() => setLayout('horizontal')} 
              title="Split View (Side by Side)"
              className={`flex items-center gap-1.5 px-3 py-1 rounded-md text-[10px] font-bold uppercase tracking-tight transition-all ${layout === 'horizontal' ? 'bg-white dark:bg-gray-700 shadow-sm text-blue-500' : 'opacity-40 hover:opacity-60'}`}
            >
              <Columns size={12}/>
              <span className="hidden md:inline">Split</span>
            </button>
            <button 
              onClick={() => setLayout('vertical')} 
              title="Vertical View (Stacked)"
              className={`flex items-center gap-1.5 px-3 py-1 rounded-md text-[10px] font-bold uppercase tracking-tight transition-all ${layout === 'vertical' ? 'bg-white dark:bg-gray-700 shadow-sm text-blue-500' : 'opacity-40 hover:opacity-60'}`}
            >
              <Rows size={12}/>
              <span className="hidden md:inline">Stacked</span>
            </button>
          </div>}

          {isPython && runtimeStatus.state !== 'ready' ? (
            <Button
              onClick={runtimeStatus.state === 'failed' ? onRetry : undefined}
              disabled={runtimeStatus.state === 'loading'}
              variant="primary"
              className={`${isTouch ? 'h-10' : 'h-8'} ${isPhone ? '!px-3' : '!px-5'} whitespace-nowrap text-xs font-bold shadow-lg shadow-blue-500/20`}
              icon={runtimeStatus.state === 'loading'
                ? <LoaderCircle className="animate-spin" size={14}/>
                : <RotateCcw size={14}/>}
            >
              {runtimeStatus.state === 'loading' ? 'LOADING PYTHON…' : 'RETRY LOADING'}
            </Button>
          ) : isPython && isRunning ? (
            <Button
              onClick={onStop}
              variant="primary"
              className={`${isTouch ? 'h-10' : 'h-8'} ${isPhone ? '!px-3' : '!px-5'} whitespace-nowrap text-xs font-bold shadow-lg shadow-blue-500/20`}
              icon={<Square size={14}/>}
            >
              STOP
            </Button>
          ) : !isServerMode && (
            <Button 
              onClick={handleRunClick} 
              disabled={(isRunning && !mockApiEnabled) || !isPredictionFulfilled}
              title={runHotkeys ? `Run code (${getRunHotkeyHint()})` : undefined}
              variant="primary"
              className={`${isTouch ? 'h-10' : 'h-8'} ${isPhone ? '!px-3' : '!px-5'} whitespace-nowrap text-xs font-bold shadow-lg shadow-blue-500/20`}
              icon={isRunning ? <CheckCircle2 className="animate-pulse" size={14}/> : <Play size={14}/>}
            >
              {isRunning ? (mockApiEnabled ? 'RUN AGAIN' : 'RUNNING...') : 'RUN CODE'}
            </Button>
          )}
        </div>
      </div>

      {isPhone && isTabbedMode && phonePane === 'code' && (
        <div
          onMouseDown={isDocked ? (event) => event.preventDefault() : undefined}
          className={`shrink-0 px-2 py-1 border-b ${themeMode === 'dark' ? 'border-white/10 text-gray-400' : 'border-gray-100'}`}>
          {fileTabs}
        </div>
      )}

      {/* Editor & Output Workspace */}
      <div ref={containerRef} className={`relative flex-1 min-h-0 flex overflow-hidden ${layout === 'horizontal' ? 'flex-row' : 'flex-col'}`}>
        <div
          onFocus={() => setIsTyping(true)}
          onBlur={(event) => { if (!event.currentTarget.contains(event.relatedTarget)) setIsTyping(false); }}
          style={isPhone ? undefined : { [layout === 'horizontal' ? 'width' : 'height']: `${editorRatio * 100}%` }}
          className={isPhone
            // Both panes keep their size, so the output frame can measure itself while hidden.
            ? `absolute inset-0 flex flex-col ${phonePane === 'code' ? '' : 'invisible'}`
            : 'relative flex flex-col min-w-0 min-h-0'}
        >
          {reactAppBundleError ? (
            <div
              role="alert"
              className={`m-4 rounded border p-4 text-sm ${themeMode === 'dark' ? 'border-red-400/30 bg-red-950/30 text-red-200' : 'border-red-200 bg-red-50 text-red-800'}`}
            >
              <strong>Invalid React App workspace:</strong> {reactAppBundleError}
            </div>
          ) : selectedTab === 'media' ? (
            <MediaPanel
              mediaAssets={environmentMode === 'html-js-css-media' ? mediaAssets ?? [] : []}
              themeMode={themeMode}
            />
          ) : selectedTab === 'api-server' ? (
            <ApiServerPanel mockApi={mockApi} themeMode={themeMode} />
          ) : isPredictionSourceMode ? (
            <ReadOnlyCodeViewer
              code={editorCode}
              filename={displayedFilename}
              language={displayedLanguage}
              themeMode={themeMode}
            />
          ) : (
            <React.Suspense fallback={(
              <div className="h-full w-full flex items-center justify-center text-sm opacity-50">
                Loading Editor...
              </div>
            )}>
              <CodeEditor
                code={editorCode}
                onChange={handleEditorChange}
                themeMode={themeMode}
                environmentMode={environmentMode}
                sessionId={sessionId}
                activeFile={isTabbedMode ? selectedFile ?? undefined : undefined}
                enableEmmet={enableEmmet}
                createTypeScriptWorker={createTypeScriptWorker}
                workspaceFiles={files ?? undefined}
                readOnly={hasDomFixtures && selectedFile !== 'script.js'}
                touch={!isTouch ? 'off' : showKeys ? 'keys' : 'on'}
              />
            </React.Suspense>
          )}
        </div>

        <div 
          onPointerDown={handlePointerDown} 
          data-testid="pane-divider"
          className={`${isPhone ? 'hidden' : 'flex'} touch-none items-center justify-center shrink-0 hover:bg-blue-500/50 transition-colors z-10 ${layout === 'horizontal' ? `${isTouch ? 'w-5' : 'w-1.5'} cursor-col-resize` : `${isTouch ? 'h-5' : 'h-1.5'} cursor-row-resize`} ${themeMode === 'dark' ? 'bg-black/40' : 'bg-gray-100'}`}
        >
          {layout === 'horizontal' ? <GripVertical size={10} className="opacity-20"/> : <GripHorizontal size={10} className="opacity-20"/>}
        </div>

        <div
          style={isPhone ? undefined : { [layout === 'horizontal' ? 'width' : 'height']: `${(1 - editorRatio) * 100}%` }}
          className={`${isPhone ? `absolute inset-0 flex flex-col ${phonePane === 'output' ? '' : 'invisible'}` : 'relative flex flex-col min-w-0 min-h-0'} ${isDragging ? 'pointer-events-none' : ''}`}>
          <div className="flex-1 p-2 md:p-3 overflow-hidden">
            {isServerMode ? (
              <ServerOutput 
                runTrigger={runTrigger} 
                code={code} 
                themeMode={themeMode} 
                environmentMode={environmentMode} 
                isBlurred={!isPredictionFulfilled} 
                debugMode={debugMode}
                onTriggerRun={handleRunClick}
                sendTrigger={sendTrigger}
              />
            ) : (
              <OutputFrame
                runTrigger={runTrigger}
                code={code}
                themeMode={themeMode}
                environmentMode={environmentMode}
                fixtureHtml={environmentMode === 'dom' ? fixtureHtml : undefined}
                fixtureCss={environmentMode === 'dom' ? fixtureCss : undefined}
                mockApi={mockApiEnabled ? mockApi : undefined}
                isBlurred={!isPredictionFulfilled}
                isPredictionMode={!!predictionPrompt}
                debugMode={debugMode}
                onExecutionComplete={mockApiEnabled || isPython ? onExecutionComplete : undefined}
                onRuntimeStatus={isPython ? onRuntimeStatus : undefined}
                stopTrigger={stopTrigger}
                retryTrigger={retryTrigger}
                pythonInput={pythonInput}
                pythonFallbackUrl={pythonFallbackUrl}
              />
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
