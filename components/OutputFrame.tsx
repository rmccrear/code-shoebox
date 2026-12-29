
import React, { useEffect, useId, useRef, useState, useCallback, useMemo } from 'react';
import { getSandboxHtml, executeCodeInSandbox, postSandboxAssets, postSandboxControl, SANDBOX_ATTRIBUTES } from '../runtime/runner';
import { loadPythonAssets, PYTHON_DOWNLOAD_FAILED } from '../runtime/pythonAssets';
import { ThemeMode, EnvironmentMode, MockApiConfig, RuntimeStatus } from '../types';
import { isMockApiEnabled } from '../runtime/mockApi';
import { PreviewContainer } from './PreviewContainer';
import { Console, LogEntry, toLogParts } from './Console';
import { GripHorizontal } from 'lucide-react';

const MAX_CONSOLE_LOGS = 500;
const appendLog = (prev: LogEntry[], entry: LogEntry): LogEntry[] =>
  prev.length >= MAX_CONSOLE_LOGS
    ? [...prev.slice(-(MAX_CONSOLE_LOGS - 1)), entry]
    : [...prev, entry];

interface OutputFrameProps {
  runTrigger: number;
  code: string;
  themeMode: ThemeMode;
  environmentMode: EnvironmentMode;
  fixtureHtml?: string;
  fixtureCss?: string;
  mockApi?: MockApiConfig;
  isBlurred?: boolean;
  isPredictionMode?: boolean;
  debugMode?: boolean;
  onExecutionComplete?: () => void;
  /** python only: runtime load state reported by the sandbox. */
  onRuntimeStatus?: (status: RuntimeStatus) => void;
  /** Incremented to stop the running python program. */
  stopTrigger?: number;
  /** Incremented to retry loading python after a failure. */
  retryTrigger?: number;
  /** Initial Program input text for python's input() calls. */
  pythonInput?: string;
  /** Self-hosted Pyodide used when jsDelivr fails. */
  pythonFallbackUrl?: string;
}

export const OutputFrame: React.FC<OutputFrameProps> = ({ 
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
  pythonInput = '',
  pythonFallbackUrl,
}) => {
  const iframeRef = useRef<HTMLIFrameElement>(null);
  const programInputId = useId();
  const containerRef = useRef<HTMLDivElement>(null);
  const channelRef = useRef<MessageChannel | null>(null);
  const executionRef = useRef({ code, environmentMode, fixtureHtml, fixtureCss, mockApi, debugMode });
  const latestExecutionIdRef = useRef<number | null>(null);
  const [logs, setLogs] = useState<LogEntry[]>([]);
  
  const [consoleHeight, setConsoleHeight] = useState(150); 
  const [isDragging, setIsDragging] = useState(false);

  const isPython = environmentMode === 'python';
  const isHeadless = environmentMode === 'node-js' || environmentMode === 'node-ts' || isPython;
  const [programInput, setProgramInput] = useState(pythonInput);
  // Read by the run effect without re-running it on every keystroke.
  const programInputRef = useRef(programInput);
  const mockApiEnabled = isMockApiEnabled(environmentMode, mockApi);
  const iframeReadyRef = useRef(false);
  const pendingReactRunRef = useRef<{ execution: typeof executionRef.current; id: number } | null>(null);
  // HTML modes (single-file and tabbed): full-height output with no console
  // panel, rendered on mount and live-updated as the user types (safe: these
  // modes cannot run JS).
  const isStaticHtmlMode = environmentMode === 'html' || environmentMode === 'html-css';

  const addSystemLog = useCallback((msg: string, type: 'log' | 'error' | 'warn' = 'log') => {
    setLogs(prev => appendLog(prev, {
        type,
        content: `[System] ${msg}`,
        timestamp: Date.now()
    }));
  }, []);

  const sandboxHtml = useMemo(
    () => getSandboxHtml(environmentMode, isPredictionMode, { mockApiEnabled }),
    [environmentMode, isPredictionMode, mockApiEnabled]
  );

  useEffect(() => {
    executionRef.current = { code, environmentMode, fixtureHtml, fixtureCss, mockApi, debugMode };
  }, [code, environmentMode, fixtureHtml, fixtureCss, mockApi, debugMode]);

  const handleKernelMessage = useCallback((data: any) => {
    if (!data || typeof data !== 'object') return;
    const { type, payload } = data;
    if (type === 'CONSOLE_LOG' || type === 'RUNTIME_ERROR' || type === 'CONSOLE_WARN') {
      setLogs(prev => appendLog(prev, {
        type: type === 'RUNTIME_ERROR' ? 'error' : (type === 'CONSOLE_WARN' ? 'warn' : 'log'),
        content: payload,
        parts: toLogParts(data.parts),
        timestamp: Date.now()
      }));
    } else if (type === 'READY_SIGNAL' && debugMode) {
      addSystemLog('Sandbox Iframe Ready Signal Received via MessageChannel.');
    } else if (type === 'RUNTIME_STATUS' && isPython && payload && typeof payload.state === 'string') {
      if (debugMode && payload.detail) addSystemLog(`Python runtime: ${payload.detail}`, 'warn');
      onRuntimeStatus?.(payload as RuntimeStatus);
    } else if (
      type === 'EXECUTION_COMPLETE'
      && (mockApiEnabled || isPython)
      && payload?.executionId === latestExecutionIdRef.current
    ) {
      onExecutionComplete?.();
    }
  }, [debugMode, addSystemLog, mockApiEnabled, isPython, onExecutionComplete, onRuntimeStatus]);

  // Keep the latest message handler without recreating the transferred port.
  const kernelMessageRef = useRef(handleKernelMessage);
  useEffect(() => {
    kernelMessageRef.current = handleKernelMessage;
  }, [handleKernelMessage]);

  // False until this iframe has the Pyodide files; decides what RETRY repeats.
  const pythonAssetsSentRef = useRef(false);
  const sendPythonAssets = useCallback(() => {
    const target = iframeRef.current?.contentWindow;
    if (!target) return;
    // The iframe may be gone or replaced by the time the download ends.
    const isCurrent = () => iframeRef.current?.contentWindow === target;
    loadPythonAssets(pythonFallbackUrl).then((assets) => {
      if (!isCurrent()) return;
      pythonAssetsSentRef.current = true;
      postSandboxAssets(target, assets);
    }, (error: Error) => {
      if (!isCurrent()) return;
      const status = { state: 'failed', message: PYTHON_DOWNLOAD_FAILED, detail: error.message };
      kernelMessageRef.current({ type: 'RUNTIME_STATUS', payload: status });
      kernelMessageRef.current({ type: 'RUNTIME_ERROR', payload: PYTHON_DOWNLOAD_FAILED });
    });
  }, [pythonFallbackUrl]);

  const runtimeStatusRef = useRef(onRuntimeStatus);
  useEffect(() => {
    runtimeStatusRef.current = onRuntimeStatus;
  }, [onRuntimeStatus]);

  useEffect(() => {
    iframeReadyRef.current = false;
    latestExecutionIdRef.current = null;
    pendingReactRunRef.current = null;
    // A new iframe means a new Python runtime; the old 'ready' no longer applies.
    if (environmentMode === 'python') runtimeStatusRef.current?.({ state: 'loading' });
    return () => {
      channelRef.current?.port1.close();
      channelRef.current = null;
      iframeReadyRef.current = false;
      latestExecutionIdRef.current = null;
      pendingReactRunRef.current = null;
    };
  }, [environmentMode, isPredictionMode, mockApiEnabled]);

  useEffect(() => {
    if (runTrigger > 0) {
        const execution = executionRef.current;
        setLogs([]);
        if (execution.debugMode) addSystemLog('Attempting to execute code...');
        if (iframeRef.current?.contentWindow) {
             const executionUsesFetch = isMockApiEnabled(execution.environmentMode, execution.mockApi);
             if (execution.environmentMode === 'react-app' && !iframeReadyRef.current) {
               pendingReactRunRef.current = { execution, id: runTrigger };
               return;
             }
             if (execution.environmentMode === 'python') {
               latestExecutionIdRef.current = runTrigger;
               executeCodeInSandbox(iframeRef.current.contentWindow, execution.code, {
                 stdin: programInputRef.current,
               }, runTrigger);
               if (execution.debugMode) addSystemLog('EXECUTE message dispatched.');
               return;
             }
             if (executionUsesFetch) latestExecutionIdRef.current = runTrigger;
             const hasDomFixture = execution.environmentMode === 'dom'
               && (execution.fixtureHtml !== undefined || execution.fixtureCss !== undefined);
             if (hasDomFixture) {
               executeCodeInSandbox(iframeRef.current.contentWindow, execution.code, {
                 fixtureHtml: execution.fixtureHtml,
                 fixtureCss: execution.fixtureCss,
               });
             } else if (executionUsesFetch) {
               executeCodeInSandbox(iframeRef.current.contentWindow, execution.code, {
                 mockApi: execution.mockApi,
               }, runTrigger);
             } else {
               executeCodeInSandbox(iframeRef.current.contentWindow, execution.code);
             }
             if (execution.debugMode) addSystemLog('EXECUTE message dispatched.');
        } else if (execution.debugMode) {
             addSystemLog('FAILED: iframe.contentWindow is null.', 'error');
        }
    }
  }, [runTrigger, addSystemLog]);

  useEffect(() => {
    if (stopTrigger > 0 && isPython && iframeRef.current?.contentWindow) {
      postSandboxControl(iframeRef.current.contentWindow, 'STOP');
    }
  }, [stopTrigger, isPython]);

  useEffect(() => {
    if (retryTrigger > 0 && isPython && iframeRef.current?.contentWindow) {
      if (pythonAssetsSentRef.current) postSandboxControl(iframeRef.current.contentWindow, 'RETRY');
      else sendPythonAssets();
    }
  }, [retryTrigger, isPython, sendPythonAssets]);

  useEffect(() => {
    if (iframeRef.current?.contentWindow) {
      iframeRef.current.contentWindow.postMessage({ type: 'THEME', mode: themeMode }, '*');
    }
  }, [themeMode]);

  // Live preview for HTML & CSS mode: re-render shortly after typing stops.
  // The Run button still works via the runTrigger effect above as a manual
  // re-render if the debounce misbehaves.
  useEffect(() => {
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
    iframeRef.current.contentWindow.postMessage({ type: 'INIT_PORT' }, '*', [channel.port2]);
    iframeRef.current.contentWindow.postMessage({ type: 'THEME', mode: themeMode }, '*');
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
          mockApi: pendingRun.execution.mockApi,
        }, pendingRun.id);
      } else {
        executeCodeInSandbox(iframeRef.current.contentWindow, pendingRun.execution.code);
      }
    }
    if (isStaticHtmlMode) executeCodeInSandbox(iframeRef.current.contentWindow, code);
    if (debugMode) addSystemLog('Channel Ports initialized.');
  };

  const handlePointerDown = (e: React.PointerEvent) => {
    e.preventDefault();
    setIsDragging(true);
  };

  const handlePointerMove = useCallback((e: PointerEvent) => {
    if (!isDragging || !containerRef.current) return;
    const containerRect = containerRef.current.getBoundingClientRect();
    const relativeY = e.clientY - containerRect.top;
    const newHeight = containerRect.height - relativeY;
    setConsoleHeight(Math.max(30, Math.min(containerRect.height * 0.8, newHeight)));
  }, [isDragging]);

  const handlePointerUp = useCallback(() => setIsDragging(false), []);

  useEffect(() => {
    if (isDragging) {
      window.addEventListener('pointermove', handlePointerMove);
      window.addEventListener('pointerup', handlePointerUp);
      window.addEventListener('pointercancel', handlePointerUp);
      document.body.style.cursor = 'row-resize';
    } else {
      window.removeEventListener('pointermove', handlePointerMove);
      window.removeEventListener('pointerup', handlePointerUp);
      window.removeEventListener('pointercancel', handlePointerUp);
      document.body.style.cursor = '';
    }
    return () => {
        window.removeEventListener('pointermove', handlePointerMove);
        window.removeEventListener('pointerup', handlePointerUp);
        window.removeEventListener('pointercancel', handlePointerUp);
    };
  }, [isDragging, handlePointerMove, handlePointerUp]);


  return (
    <PreviewContainer 
      themeMode={themeMode} 
      isReady={isStaticHtmlMode || runTrigger > 0}
      overlayMessage={isBlurred ? "Make your Prediction" : undefined}
    >
      <div ref={containerRef} className="w-full h-full flex flex-col relative">
        {!isHeadless && (
          <div className="flex-1 min-h-0 relative">
               <iframe
                  key={`${environmentMode}-${isPredictionMode}-${mockApiEnabled}`}
                  ref={iframeRef}
                  srcDoc={sandboxHtml}
                  title="Code Output"
                  sandbox={SANDBOX_ATTRIBUTES} 
                  className={`w-full h-full border-none ${isDragging ? 'pointer-events-none' : ''}`}
                  onLoad={handleIframeLoad}
              />
          </div>
        )}

        {!isHeadless && !isStaticHtmlMode && (
          <div
              onPointerDown={handlePointerDown}
              className={`h-3 touch-none shrink-0 flex items-center justify-center cursor-row-resize z-10 hover:bg-blue-500 hover:text-white transition-colors ${themeMode === 'dark' ? 'bg-[#252526] text-gray-600 border-t border-b border-black/20' : 'bg-gray-100 text-gray-400 border-t border-b border-gray-200'}`}
          >
               <GripHorizontal className="w-3 h-3" />
          </div>
        )}

        {isPython && (
          <div className={`shrink-0 px-3 py-2 border-b ${themeMode === 'dark' ? 'bg-[#1e1e1e] border-white/10' : 'bg-white border-gray-200'}`}>
            <label htmlFor={programInputId} className="block text-[10px] font-bold uppercase tracking-wider opacity-60 mb-1">
              Program input — one line per input()
            </label>
            <textarea
              id={programInputId}
              value={programInput}
              onChange={(event) => {
                programInputRef.current = event.target.value;
                setProgramInput(event.target.value);
              }}
              rows={3}
              spellCheck={false}
              placeholder="Type the answers your program will read, one per line"
              className={`w-full resize-y p-2 rounded border font-mono text-xs outline-none focus:ring-1 focus:ring-blue-500 ${themeMode === 'dark' ? 'bg-black/20 border-white/10 text-white' : 'bg-white border-gray-200 text-gray-900'}`}
            />
          </div>
        )}

        {!isStaticHtmlMode && (
          <div style={isPython ? undefined : { height: isHeadless ? '100%' : consoleHeight }} className={isPython ? 'flex-1 min-h-0' : 'shrink-0 min-h-0'}>
               <Console logs={logs} onClear={() => setLogs([])} themeMode={themeMode} />
          </div>
        )}

        {isHeadless && (
          <iframe
            // Same remount inputs as the visible iframe: the channel reset effect
            // above closes the old port whenever any of these change.
            key={`headless-${environmentMode}-${isPredictionMode}-${mockApiEnabled}`}
            ref={iframeRef}
            srcDoc={sandboxHtml}
            title="Headless Execution"
            sandbox={SANDBOX_ATTRIBUTES} 
            className="hidden"
            onLoad={handleIframeLoad}
          />
        )}
      </div>
    </PreviewContainer>
  );
};
