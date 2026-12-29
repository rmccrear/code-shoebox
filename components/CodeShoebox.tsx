
import React, { useState, useMemo, useEffect, useRef } from 'react';
import { CodingEnvironment } from './CodingEnvironment';
import { CodeShoeboxProps, EnvironmentMode, RuntimeStatus } from '../types';
import { PYTHON_RUN_TIME_LIMIT_MS } from '../runtime/templates/python';
import { isMockApiEnabled } from '../runtime/mockApi';

export const CodeShoebox: React.FC<CodeShoeboxProps> = ({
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
  touchUi = 'off',
}) => {
  const [runTrigger, setRunTrigger] = useState<number>(0);
  const [isRunning, setIsRunning] = useState<boolean>(false);
  const [runtimeStatus, setRuntimeStatus] = useState<RuntimeStatus>(() => initialRuntimeStatus(environmentMode));
  const [stopTrigger, setStopTrigger] = useState<number>(0);
  const [retryTrigger, setRetryTrigger] = useState<number>(0);
  const runFallbackRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const isPython = environmentMode === 'python';

  useEffect(() => {
    setRunTrigger(0);
    setIsRunning(false);
    setStopTrigger(0);
    setRetryTrigger(0);
    setRuntimeStatus(initialRuntimeStatus(environmentMode));
    if (runFallbackRef.current) clearTimeout(runFallbackRef.current);
  }, [sessionId, environmentMode]);

  useEffect(() => () => {
    if (runFallbackRef.current) clearTimeout(runFallbackRef.current);
  }, []);

  const handleRun = () => {
    setIsRunning(true);
    setRunTrigger(prev => prev + 1);

    if (runFallbackRef.current) clearTimeout(runFallbackRef.current);
    runFallbackRef.current = setTimeout(() => {
      setIsRunning(false);
      runFallbackRef.current = null;
    }, isPython
      // Python reports completion; this only guards against a lost message.
      ? PYTHON_RUN_TIME_LIMIT_MS + 5000
      : isMockApiEnabled(environmentMode, mockApi) ? 10000 : 500);
  };

  const handleStop = () => setStopTrigger(prev => prev + 1);

  const handleRetry = () => {
    setRuntimeStatus({ state: 'loading' });
    setRetryTrigger(prev => prev + 1);
  };

  const handleExecutionComplete = () => {
    if (runFallbackRef.current) clearTimeout(runFallbackRef.current);
    runFallbackRef.current = null;
    setIsRunning(false);
  };

  const themeStyles = useMemo(() => {
    const colors = themeMode === 'dark' ? theme.dark : theme.light;
    const defaultBg = themeMode === 'dark' ? '220 13% 18%' : '0 0% 98%';
    const defaultFg = themeMode === 'dark' ? '0 0% 95%' : '220 13% 18%';

    return {
      '--primary': colors.primary,
      '--primary-foreground': colors.primaryForeground,
      '--ring': colors.ring,
      '--sidebar-primary': colors.sidebarPrimary,
      '--sidebar-primary-foreground': colors.sidebarPrimaryForeground,
      '--sidebar-ring': colors.sidebarRing,
      '--background': colors.background || defaultBg,
      '--foreground': colors.foreground || defaultFg,
    } as React.CSSProperties;
  }, [themeMode, theme]);

  return (
    <div 
      data-code-shoebox
      className="flex flex-col h-full w-full transition-colors duration-300 bg-[hsl(var(--background))] text-[hsl(var(--foreground))]"
      style={themeStyles}
    >
      <CodingEnvironment 
        key={sessionId}
        sessionId={sessionId}
        code={code}
        onChange={onCodeChange}
        onRun={handleRun}
        isRunning={isRunning}
        runTrigger={runTrigger}
        themeMode={themeMode}
        environmentMode={environmentMode}
        fixtureHtml={fixtureHtml}
        fixtureCss={fixtureCss}
        mediaAssets={mediaAssets}
        enableEmmet={enableEmmet}
        runHotkeys={runHotkeys}
        touchUi={touchUi}
        createTypeScriptWorker={createTypeScriptWorker}
        mockApi={mockApi}
        predictionPrompt={prediction_prompt}
        debugMode={debugMode}
        onExecutionComplete={handleExecutionComplete}
        runtimeStatus={runtimeStatus}
        onRuntimeStatus={setRuntimeStatus}
        onStop={handleStop}
        onRetry={handleRetry}
        stopTrigger={stopTrigger}
        retryTrigger={retryTrigger}
        pythonInput={pythonInput}
        pythonFallbackUrl={pythonFallbackUrl}
      />
    </div>
  );
};

const initialRuntimeStatus = (mode: EnvironmentMode): RuntimeStatus =>
  ({ state: mode === 'python' ? 'loading' : 'ready' });
