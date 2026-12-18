import { act, fireEvent, render, screen } from '@testing-library/react';
import type { ComponentProps } from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { executeCodeInSandbox, getSandboxHtml, postSandboxAssets, postSandboxControl } from '../runtime/runner';
import { loadPythonAssets, type PythonAssets } from '../runtime/pythonAssets';
import { OutputFrame } from './OutputFrame';

vi.mock('../runtime/runner', () => ({
  getSandboxHtml: vi.fn(() => '<!doctype html><html><body></body></html>'),
  executeCodeInSandbox: vi.fn(),
  postSandboxAssets: vi.fn(),
  postSandboxControl: vi.fn(),
  SANDBOX_ATTRIBUTES: 'allow-scripts',
}));

const pythonAssets = {} as PythonAssets;
vi.mock('../runtime/pythonAssets', () => ({
  loadPythonAssets: vi.fn(async () => pythonAssets),
  PYTHON_DOWNLOAD_FAILED: 'download failed',
}));

class FakeMessagePort {
  onmessage: ((event: { data: any }) => void) | null = null;
  peer: FakeMessagePort | null = null;
  sent: any[] = [];
  closed = false;

  postMessage(data: any) {
    this.sent.push(data);
    if (this.peer && !this.peer.closed) {
      this.peer.onmessage?.({ data });
    }
  }

  close() {
    this.closed = true;
    this.onmessage = null;
  }

  start() {}

  addEventListener(type: string, listener: (event: { data: any }) => void) {
    if (type === 'message') this.onmessage = listener;
  }

  removeEventListener() {
    this.onmessage = null;
  }
}

class FakeMessageChannel {
  port1 = new FakeMessagePort();
  port2 = new FakeMessagePort();

  constructor() {
    this.port1.peer = this.port2;
    this.port2.peer = this.port1;
    channels.push(this);
  }
}

let channels: FakeMessageChannel[] = [];
const mockedExecuteCodeInSandbox = vi.mocked(executeCodeInSandbox);

const renderOutputFrame = (props: Partial<ComponentProps<typeof OutputFrame>> = {}) =>
  render(
    <OutputFrame
      runTrigger={0}
      code="console.log('hello')"
      themeMode="dark"
      environmentMode="dom"
      {...props}
    />
  );

const loadFrame = (container: HTMLElement) => {
  const iframe = container.querySelector('iframe');
  if (!iframe?.contentWindow) throw new Error('OutputFrame iframe did not render');
  vi.spyOn(iframe.contentWindow, 'postMessage').mockImplementation(() => undefined);
  fireEvent.load(iframe);
  const channel = channels[channels.length - 1];
  if (!channel) throw new Error('OutputFrame did not create a MessageChannel');
  return { iframe, channel };
};

describe('OutputFrame', () => {
  beforeEach(() => {
    channels = [];
    vi.stubGlobal('MessageChannel', FakeMessageChannel);
    mockedExecuteCodeInSandbox.mockClear();
    vi.mocked(getSandboxHtml).mockClear();
    vi.mocked(postSandboxControl).mockClear();
  });

  afterEach(() => {
    vi.clearAllTimers();
    vi.useRealTimers();
    vi.restoreAllMocks();
    vi.unstubAllGlobals();
  });

  it('executes code when runTrigger changes', () => {
    const { rerender } = renderOutputFrame({ code: 'console.log("run")' });

    rerender(
      <OutputFrame
        runTrigger={1}
        code="console.log('run')"
        themeMode="dark"
        environmentMode="dom"
      />
    );

    expect(mockedExecuteCodeInSandbox).toHaveBeenCalledWith(expect.anything(), "console.log('run')");
  });

  it('executes DOM code with the exact fixture payload', () => {
    const { rerender } = renderOutputFrame({
      fixtureHtml: '<p id="status">Waiting</p>',
      fixtureCss: '#status { color: green; }',
    });

    rerender(
      <OutputFrame
        runTrigger={1}
        code="document.getElementById('status').textContent = 'Ready';"
        themeMode="dark"
        environmentMode="dom"
        fixtureHtml={'<p id="status">Waiting</p>'}
        fixtureCss="#status { color: green; }"
      />
    );

    expect(mockedExecuteCodeInSandbox).toHaveBeenCalledWith(
      expect.anything(),
      "document.getElementById('status').textContent = 'Ready';",
      {
        fixtureHtml: '<p id="status">Waiting</p>',
        fixtureCss: '#status { color: green; }',
      }
    );
  });

  it('executes fetch code with mock routes and a correlated execution id', () => {
    const mockApi = {
      defaultDelayMs: 1000,
      routes: [{ method: 'GET' as const, path: '/api/readings', body: [{ aqi: 42 }] }],
    };
    const { rerender } = renderOutputFrame({ environmentMode: 'fetch', mockApi });

    rerender(
      <OutputFrame
        runTrigger={3}
        code={'let response = await fetch("/api/readings");'}
        themeMode="dark"
        environmentMode="fetch"
        mockApi={mockApi}
      />
    );

    expect(mockedExecuteCodeInSandbox).toHaveBeenCalledWith(
      expect.anything(),
      'let response = await fetch("/api/readings");',
      { mockApi },
      3
    );
  });

  it('executes html-js-fetch bundles with mock routes and a correlated execution id', () => {
    const mockApi = {
      defaultDelayMs: 1000,
      routes: [{ method: 'GET' as const, path: '/api/readings', body: [{ aqi: 42 }] }],
    };
    const bundle = '{"__csFiles__":1,"files":{"index.html":"<p>Loading</p><script src=\\"script.js\\"></script>","script.js":"await fetch(\\"/api/readings\\")"}}';
    const { rerender } = renderOutputFrame({ environmentMode: 'html-js-fetch', mockApi, code: bundle });

    rerender(
      <OutputFrame
        runTrigger={4}
        code={bundle}
        themeMode="dark"
        environmentMode="html-js-fetch"
        mockApi={mockApi}
      />
    );

    expect(mockedExecuteCodeInSandbox).toHaveBeenCalledWith(
      expect.anything(),
      bundle,
      { mockApi },
      4
    );
  });

  it('reports completion only for the latest fetch execution', () => {
    const onExecutionComplete = vi.fn();
    const { container, rerender } = renderOutputFrame({
      environmentMode: 'fetch',
      onExecutionComplete,
    });
    const { channel } = loadFrame(container);

    rerender(
      <OutputFrame
        runTrigger={2}
        code={'await fetch("/api/readings");'}
        themeMode="dark"
        environmentMode="fetch"
        onExecutionComplete={onExecutionComplete}
      />
    );

    act(() => channel.port2.postMessage({ type: 'EXECUTION_COMPLETE', payload: { executionId: 1 } }));
    expect(onExecutionComplete).not.toHaveBeenCalled();

    act(() => channel.port2.postMessage({ type: 'EXECUTION_COMPLETE', payload: { executionId: 2 } }));
    expect(onExecutionComplete).toHaveBeenCalledTimes(1);
  });

  it('opts React workspaces into mocking and uses updated routes on the next Run', () => {
    const mockApi = { routes: [{ method: 'GET' as const, path: '/items', body: ['First'] }] };
    const onExecutionComplete = vi.fn();
    const props = { code: 'react bundle', themeMode: 'dark' as const, environmentMode: 'react-app' as const, mockApi, onExecutionComplete };
    const { container, rerender } = renderOutputFrame(props);
    const { iframe, channel } = loadFrame(container);
    expect(getSandboxHtml).toHaveBeenCalledWith('react-app', false, { mockApiEnabled: true });

    rerender(<OutputFrame {...props} runTrigger={1} />);
    expect(mockedExecuteCodeInSandbox).toHaveBeenLastCalledWith(expect.anything(), props.code, { mockApi }, 1);
    act(() => channel.port2.postMessage({ type: 'EXECUTION_COMPLETE', payload: { executionId: 1 } }));
    expect(onExecutionComplete).toHaveBeenCalledTimes(1);

    const updatedApi = { routes: [{ method: 'GET' as const, path: '/items', body: ['Latest'] }] };
    rerender(<OutputFrame {...props} mockApi={updatedApi} runTrigger={1} />);
    expect(container.querySelector('iframe')).toBe(iframe);
    expect(channel.port1.closed).toBe(false);
    expect(mockedExecuteCodeInSandbox).toHaveBeenCalledTimes(1);
    expect(getSandboxHtml).toHaveBeenCalledTimes(1);

    rerender(<OutputFrame {...props} mockApi={updatedApi} runTrigger={2} />);
    expect(mockedExecuteCodeInSandbox).toHaveBeenLastCalledWith(expect.anything(), props.code, { mockApi: updatedApi }, 2);
    act(() => channel.port2.postMessage({ type: 'EXECUTION_COMPLETE', payload: { executionId: 1 } }));
    expect(onExecutionComplete).toHaveBeenCalledTimes(1);
    act(() => channel.port2.postMessage({ type: 'EXECUTION_COMPLETE', payload: { executionId: 2 } }));
    expect(onExecutionComplete).toHaveBeenCalledTimes(2);
  });

  it('recreates React iframes when mocking toggles and waits for the new port before running', () => {
    const onExecutionComplete = vi.fn();
    const props = { code: 'react bundle', themeMode: 'dark' as const, environmentMode: 'react-app' as const, onExecutionComplete };
    const { container, rerender } = renderOutputFrame(props);
    const { iframe, channel } = loadFrame(container);
    expect(getSandboxHtml).toHaveBeenCalledWith('react-app', false, { mockApiEnabled: false });

    const mockApi = { routes: [] };
    rerender(<OutputFrame {...props} mockApi={mockApi} runTrigger={1} />);
    expect(container.querySelector('iframe')).not.toBe(iframe);
    expect(channel.port1.closed).toBe(true);
    expect(mockedExecuteCodeInSandbox).not.toHaveBeenCalled();
    // A second Run before load replaces the queued Run.
    rerender(<OutputFrame {...props} mockApi={mockApi} runTrigger={2} />);
    const { iframe: mockedIframe, channel: newChannel } = loadFrame(container);
    expect(mockedExecuteCodeInSandbox).toHaveBeenCalledTimes(1);
    expect(mockedExecuteCodeInSandbox).toHaveBeenLastCalledWith(expect.anything(), props.code, { mockApi }, 2);
    act(() => newChannel.port2.postMessage({ type: 'EXECUTION_COMPLETE', payload: { executionId: 1 } }));
    expect(onExecutionComplete).not.toHaveBeenCalled();

    rerender(<OutputFrame {...props} runTrigger={2} />);
    expect(container.querySelector('iframe')).not.toBe(mockedIframe);
    expect(newChannel.port1.closed).toBe(true);
    loadFrame(container);
    expect(mockedExecuteCodeInSandbox).toHaveBeenCalledTimes(1);
    rerender(<OutputFrame {...props} runTrigger={3} />);
    expect(mockedExecuteCodeInSandbox).toHaveBeenLastCalledWith(expect.anything(), props.code);
  });

  it('queues an ordinary React Run while the replacement iframe loads after mocking is removed', () => {
    const props = { code: 'react bundle', themeMode: 'dark' as const, environmentMode: 'react-app' as const };
    const { container, rerender } = renderOutputFrame({ ...props, mockApi: { routes: [] } });
    const { iframe, channel } = loadFrame(container);
    rerender(<OutputFrame {...props} runTrigger={1} />);
    expect(container.querySelector('iframe')).not.toBe(iframe);
    expect(channel.port1.closed).toBe(true);
    expect(mockedExecuteCodeInSandbox).not.toHaveBeenCalled();
    loadFrame(container);
    expect(mockedExecuteCodeInSandbox).toHaveBeenCalledTimes(1);
    expect(mockedExecuteCodeInSandbox).toHaveBeenLastCalledWith(expect.anything(), props.code);
  });

  it('does not forward fixture execution data outside DOM mode', () => {
    const { rerender } = renderOutputFrame({
      environmentMode: 'typescript',
      fixtureHtml: '<p>ignored</p>',
      fixtureCss: 'p { color: red; }',
    });

    rerender(
      <OutputFrame
        runTrigger={1}
        code="console.log('typed')"
        themeMode="dark"
        environmentMode="typescript"
        fixtureHtml="<p>ignored</p>"
        fixtureCss="p { color: red; }"
      />
    );

    expect(mockedExecuteCodeInSandbox).toHaveBeenCalledWith(expect.anything(), "console.log('typed')");
  });

  it('keeps the iframe channel and waits for the next run after fixture props change', () => {
    const { container, rerender } = renderOutputFrame({
      fixtureHtml: '<p>First</p>',
      fixtureCss: 'p { color: red; }',
    });
    const { iframe, channel } = loadFrame(container);

    rerender(
      <OutputFrame
        runTrigger={0}
        code="console.log('latest')"
        themeMode="dark"
        environmentMode="dom"
        fixtureHtml="<p>Latest</p>"
        fixtureCss="p { color: blue; }"
      />
    );

    expect(container.querySelector('iframe')).toBe(iframe);
    expect(channels).toHaveLength(1);
    expect(channel.port1.closed).toBe(false);
    expect(mockedExecuteCodeInSandbox).not.toHaveBeenCalled();

    rerender(
      <OutputFrame
        runTrigger={1}
        code="console.log('latest')"
        themeMode="dark"
        environmentMode="dom"
        fixtureHtml="<p>Latest</p>"
        fixtureCss="p { color: blue; }"
      />
    );

    expect(mockedExecuteCodeInSandbox).toHaveBeenCalledWith(
      expect.anything(),
      "console.log('latest')",
      { fixtureHtml: '<p>Latest</p>', fixtureCss: 'p { color: blue; }' }
    );
  });

  it('hides the iframe and keeps the console for headless modes', () => {
    renderOutputFrame({ environmentMode: 'node-js' });

    expect(screen.getByTitle('Headless Execution')).toHaveClass('hidden');
    expect(screen.getByText('Console (0)')).toBeInTheDocument();
  });

  it('shows HTML modes as live preview without the console panel', () => {
    renderOutputFrame({ environmentMode: 'html', code: '<h1>Hello</h1>' });

    expect(screen.getByTitle('Code Output')).not.toHaveClass('hidden');
    expect(screen.queryByText(/Console/)).not.toBeInTheDocument();
  });

  it('debounces HTML live preview updates', () => {
    vi.useFakeTimers();
    const { rerender } = renderOutputFrame({ environmentMode: 'html', code: '<h1>One</h1>' });

    rerender(
      <OutputFrame
        runTrigger={0}
        code="<h1>Two</h1>"
        themeMode="dark"
        environmentMode="html"
      />
    );

    act(() => {
      vi.advanceTimersByTime(499);
    });
    expect(mockedExecuteCodeInSandbox).not.toHaveBeenCalled();

    act(() => {
      vi.advanceTimersByTime(1);
    });
    expect(mockedExecuteCodeInSandbox).toHaveBeenCalledTimes(1);
    expect(mockedExecuteCodeInSandbox).toHaveBeenCalledWith(expect.anything(), '<h1>Two</h1>');
  });

  it('keeps html-js manual-run and exposes its console', () => {
    vi.useFakeTimers();
    const firstBundle = '{"__csFiles__":1,"files":{"index.html":"<button>Go</button>","script.js":"console.log(1)"}}';
    const nextBundle = '{"__csFiles__":1,"files":{"index.html":"<button>Launch</button>","script.js":"console.log(2)"}}';
    const { container, rerender } = renderOutputFrame({ environmentMode: 'html-js', code: firstBundle });

    expect(screen.getByTitle('Code Output')).not.toHaveClass('hidden');
    expect(screen.getByText('Console (0)')).toBeInTheDocument();
    loadFrame(container);
    expect(mockedExecuteCodeInSandbox).not.toHaveBeenCalled();

    rerender(
      <OutputFrame
        runTrigger={0}
        code={nextBundle}
        themeMode="dark"
        environmentMode="html-js"
      />
    );
    act(() => vi.advanceTimersByTime(500));
    expect(mockedExecuteCodeInSandbox).not.toHaveBeenCalled();

    rerender(
      <OutputFrame
        runTrigger={1}
        code={nextBundle}
        themeMode="dark"
        environmentMode="html-js"
      />
    );
    expect(mockedExecuteCodeInSandbox).toHaveBeenCalledTimes(1);
    expect(mockedExecuteCodeInSandbox).toHaveBeenCalledWith(expect.anything(), nextBundle);
  });

  it('keeps html-css-js manual-run and exposes its console', () => {
    vi.useFakeTimers();
    const firstBundle = '{"__csFiles__":1,"files":{"index.html":"<button>Go</button>","style.css":"button{}","script.js":"console.log(1)"}}';
    const nextBundle = '{"__csFiles__":1,"files":{"index.html":"<button>Launch</button>","style.css":"button{color:blue}","script.js":"console.log(2)"}}';
    const { container, rerender } = renderOutputFrame({ environmentMode: 'html-css-js', code: firstBundle });

    expect(screen.getByTitle('Code Output')).not.toHaveClass('hidden');
    expect(screen.getByText('Console (0)')).toBeInTheDocument();
    loadFrame(container);
    expect(mockedExecuteCodeInSandbox).not.toHaveBeenCalled();

    rerender(
      <OutputFrame
        runTrigger={0}
        code={nextBundle}
        themeMode="dark"
        environmentMode="html-css-js"
      />
    );
    act(() => vi.advanceTimersByTime(500));
    expect(mockedExecuteCodeInSandbox).not.toHaveBeenCalled();

    rerender(
      <OutputFrame
        runTrigger={1}
        code={nextBundle}
        themeMode="dark"
        environmentMode="html-css-js"
      />
    );
    expect(mockedExecuteCodeInSandbox).toHaveBeenCalledTimes(1);
    expect(mockedExecuteCodeInSandbox).toHaveBeenCalledWith(expect.anything(), nextBundle);
  });

  it('keeps html-js-css-media manual-run and sends only the latest code envelope', () => {
    vi.useFakeTimers();
    const firstBundle = '{"__csFiles__":1,"files":{"index.html":"<main>One</main>","style.css":"main{}","script.js":"console.log(1)"}}';
    const nextBundle = '{"__csFiles__":1,"files":{"index.html":"<main>Two</main>","style.css":"main{color:orange}","script.js":"console.log(2)"}}';
    const { container, rerender } = renderOutputFrame({
      environmentMode: 'html-js-css-media',
      code: firstBundle,
    });

    expect(screen.getByTitle('Code Output')).not.toHaveClass('hidden');
    expect(screen.getByText('Console (0)')).toBeInTheDocument();
    loadFrame(container);
    expect(mockedExecuteCodeInSandbox).not.toHaveBeenCalled();

    rerender(
      <OutputFrame
        runTrigger={0}
        code={nextBundle}
        themeMode="dark"
        environmentMode="html-js-css-media"
      />
    );
    act(() => vi.advanceTimersByTime(500));
    expect(mockedExecuteCodeInSandbox).not.toHaveBeenCalled();

    rerender(
      <OutputFrame
        runTrigger={1}
        code={nextBundle}
        themeMode="dark"
        environmentMode="html-js-css-media"
      />
    );
    expect(mockedExecuteCodeInSandbox).toHaveBeenCalledTimes(1);
    expect(mockedExecuteCodeInSandbox).toHaveBeenCalledWith(expect.anything(), nextBundle);
  });

  it('keeps message handling alive when debugMode toggles', () => {
    const { container, rerender } = renderOutputFrame({ debugMode: false });
    const { channel } = loadFrame(container);

    act(() => {
      channel.port2.postMessage({ type: 'CONSOLE_LOG', payload: 'first log' });
    });
    expect(screen.getByText('first log')).toBeInTheDocument();

    rerender(
      <OutputFrame
        runTrigger={0}
        code="console.log('hello')"
        themeMode="dark"
        environmentMode="dom"
        debugMode
      />
    );

    expect(channels).toHaveLength(1);
    expect(channel.port1.closed).toBe(false);

    act(() => {
      channel.port2.postMessage({ type: 'CONSOLE_LOG', payload: 'second log' });
    });

    expect(screen.getByText('first log')).toBeInTheDocument();
    expect(screen.getByText('second log')).toBeInTheDocument();
  });

  it('stores typed parts from the kernel and colors them in the console', () => {
    const { container } = renderOutputFrame({ themeMode: 'light' });
    const { channel } = loadFrame(container);

    act(() => {
      channel.port2.postMessage({
        type: 'CONSOLE_LOG',
        payload: '1 1',
        parts: [{ kind: 'string', text: '1' }, { kind: 'number', text: '1' }]
      });
    });

    const spans = Array.from(container.querySelectorAll<HTMLElement>('[data-log-kind]'));
    expect(spans.map((span) => span.dataset.logKind)).toEqual(['string', 'number']);
    expect(spans[1].style.color).toBe('rgb(8, 66, 160)');
  });

  it('keeps the object tree from the kernel and expands it on click', () => {
    const { container } = renderOutputFrame({ themeMode: 'light' });
    const { channel } = loadFrame(container);

    act(() => {
      channel.port2.postMessage({
        type: 'CONSOLE_LOG',
        payload: "{qty: '1'}",
        parts: [{
          kind: 'object',
          text: "{qty: '1'}",
          value: {
            preview: [
              { kind: 'text', text: '{' }, { kind: 'subtle', text: 'qty' }, { kind: 'text', text: ': ' },
              { kind: 'string', text: "'1'" }, { kind: 'text', text: '}' }
            ],
            children: [{ name: 'qty', value: { preview: [{ kind: 'string', text: '"1"' }] } }]
          }
        }]
      });
    });

    const toggle = container.querySelector<HTMLButtonElement>('button[aria-expanded]')!;
    expect(toggle.textContent).toBe("▶{qty: '1'}");
    act(() => { toggle.click(); });
    expect(container.querySelector('[data-console-row]')?.textContent).toBe('qty: "1"');
  });

  describe('python mode', () => {
    const pythonProps = { code: 'print("hi")', environmentMode: 'python' as const };

    it('renders a hidden sandbox, the Program input box, and the console', () => {
      const { container } = renderOutputFrame({ ...pythonProps, pythonInput: 'Grace' });
      const iframe = container.querySelector('iframe');
      expect(iframe).toHaveClass('hidden');
      expect(screen.getByLabelText(/Program input/)).toHaveValue('Grace');
    });

    it('forwards runtime status reports to the host', () => {
      const onRuntimeStatus = vi.fn();
      const { container } = renderOutputFrame({ ...pythonProps, onRuntimeStatus });
      const { channel } = loadFrame(container);
      act(() => channel.port2.postMessage({ type: 'RUNTIME_STATUS', payload: { state: 'ready' } }));
      expect(onRuntimeStatus).toHaveBeenLastCalledWith({ state: 'ready' });
      act(() => channel.port2.postMessage({ type: 'RUNTIME_STATUS', payload: { state: 'failed', message: 'blocked' } }));
      expect(onRuntimeStatus).toHaveBeenLastCalledWith({ state: 'failed', message: 'blocked' });
    });

    it('reports loading again when the sandbox iframe is recreated', () => {
      const onRuntimeStatus = vi.fn();
      const props = { ...pythonProps, themeMode: 'dark' as const, runTrigger: 0, onRuntimeStatus };
      const { container, rerender } = renderOutputFrame(props);
      const { iframe, channel } = loadFrame(container);
      act(() => channel.port2.postMessage({ type: 'RUNTIME_STATUS', payload: { state: 'ready' } }));
      expect(onRuntimeStatus).toHaveBeenLastCalledWith({ state: 'ready' });

      rerender(<OutputFrame {...props} isPredictionMode />);
      expect(container.querySelector('iframe')).not.toBe(iframe);
      expect(onRuntimeStatus).toHaveBeenLastCalledWith({ state: 'loading' });
    });

    it('reconnects headless console modes after prediction mode toggles', () => {
      const props = { code: 'console.log(1)', environmentMode: 'node-js' as const, themeMode: 'dark' as const, runTrigger: 0 };
      const { container, rerender } = renderOutputFrame(props);
      const { iframe, channel } = loadFrame(container);
      rerender(<OutputFrame {...props} isPredictionMode />);
      expect(channel.port1.closed).toBe(true);
      expect(container.querySelector('iframe')).not.toBe(iframe);
      const { channel: newChannel } = loadFrame(container);
      act(() => newChannel.port2.postMessage({ type: 'CONSOLE_LOG', payload: 'after toggle' }));
      expect(screen.getByText('after toggle')).toBeInTheDocument();
    });

    it('ignores runtime status reports outside python mode', () => {
      const onRuntimeStatus = vi.fn();
      const { container } = renderOutputFrame({ onRuntimeStatus });
      const { channel } = loadFrame(container);
      act(() => channel.port2.postMessage({ type: 'RUNTIME_STATUS', payload: { state: 'failed' } }));
      expect(onRuntimeStatus).not.toHaveBeenCalled();
    });

    it('sends the current Program input with an execution id and completes only that run', () => {
      const onExecutionComplete = vi.fn();
      const props = { ...pythonProps, pythonInput: 'Ada', onExecutionComplete };
      const { container, rerender } = renderOutputFrame(props);
      const { channel } = loadFrame(container);
      fireEvent.change(screen.getByLabelText(/Program input/), { target: { value: 'Grace\n7' } });

      rerender(<OutputFrame {...props} themeMode="dark" runTrigger={1} />);
      expect(mockedExecuteCodeInSandbox).toHaveBeenLastCalledWith(expect.anything(), 'print("hi")', { stdin: 'Grace\n7' }, 1);

      rerender(<OutputFrame {...props} themeMode="dark" runTrigger={2} />);
      act(() => channel.port2.postMessage({ type: 'EXECUTION_COMPLETE', payload: { executionId: 1 } }));
      expect(onExecutionComplete).not.toHaveBeenCalled();
      act(() => channel.port2.postMessage({ type: 'EXECUTION_COMPLETE', payload: { executionId: 2 } }));
      expect(onExecutionComplete).toHaveBeenCalledTimes(1);
    });

    it('sends the downloaded Python files to the sandbox', async () => {
      const { container } = renderOutputFrame({ ...pythonProps, pythonFallbackUrl: '/vendor/pyodide/' });
      const { iframe } = loadFrame(container);
      await act(async () => {});
      expect(loadPythonAssets).toHaveBeenLastCalledWith('/vendor/pyodide/');
      expect(postSandboxAssets).toHaveBeenLastCalledWith(iframe.contentWindow, pythonAssets);
    });

    it('does not download Python for other modes', () => {
      vi.mocked(loadPythonAssets).mockClear();
      const { container } = renderOutputFrame();
      loadFrame(container);
      expect(loadPythonAssets).not.toHaveBeenCalled();
    });

    it('reports a failed download and downloads again on RETRY', async () => {
      vi.mocked(loadPythonAssets).mockRejectedValue(new Error('blocked'));
      vi.mocked(postSandboxAssets).mockClear();
      const onRuntimeStatus = vi.fn();
      const props = { ...pythonProps, themeMode: 'dark' as const, runTrigger: 0, onRuntimeStatus };
      const { container, rerender } = renderOutputFrame(props);
      loadFrame(container);
      await act(async () => {});
      expect(onRuntimeStatus).toHaveBeenLastCalledWith({ state: 'failed', message: 'download failed', detail: 'blocked' });
      expect(postSandboxAssets).not.toHaveBeenCalled();

      vi.mocked(loadPythonAssets).mockResolvedValue(pythonAssets);
      rerender(<OutputFrame {...props} retryTrigger={1} />);
      await act(async () => {});
      expect(vi.mocked(postSandboxAssets).mock.calls.length).toBeGreaterThan(0);
      expect(postSandboxControl).not.toHaveBeenCalledWith(expect.anything(), 'RETRY');
    });

    it('posts STOP and RETRY when their triggers change', async () => {
      const props = { ...pythonProps, themeMode: 'dark' as const, runTrigger: 0 };
      const { container, rerender } = renderOutputFrame(props);
      loadFrame(container);
      await act(async () => {});
      expect(postSandboxControl).not.toHaveBeenCalled();
      rerender(<OutputFrame {...props} stopTrigger={1} />);
      expect(postSandboxControl).toHaveBeenLastCalledWith(expect.anything(), 'STOP');
      rerender(<OutputFrame {...props} stopTrigger={1} retryTrigger={1} />);
      expect(postSandboxControl).toHaveBeenLastCalledWith(expect.anything(), 'RETRY');
      expect(postSandboxControl).toHaveBeenCalledTimes(2);
    });
  });
});
