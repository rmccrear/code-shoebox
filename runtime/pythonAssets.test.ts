import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { PYODIDE_INDEX_URL, PYODIDE_VERSION } from './templates/python';

const LOCAL = '/vendor/pyodide';
const FILES: Record<string, string | Uint8Array<ArrayBuffer>> = {
  'pyodide.mjs': `const v = "${PYODIDE_VERSION}";`,
  'pyodide.asm.mjs': 'export default 1;',
  'pyodide-lock.json': '{}',
  'pyodide.asm.wasm': new Uint8Array([0, 0x61, 0x73, 0x6d, 1]),
  'python_stdlib.zip': new Uint8Array([0x50, 0x4b, 3, 4]),
};
const nameOf = (url: string) => url.split('/').pop()!;
const good = (url: string) => new Response(FILES[nameOf(url)]);
const isCdn = (url: string) => url.startsWith(PYODIDE_INDEX_URL);

describe('loadPythonAssets', () => {
  const fetchMock = vi.fn<(url: string, init?: RequestInit) => Promise<Response>>();
  let loadPythonAssets: typeof import('./pythonAssets').loadPythonAssets;
  const requested = () => fetchMock.mock.calls.map(([url]) => url);

  beforeEach(async () => {
    vi.resetModules();
    fetchMock.mockReset();
    vi.stubGlobal('fetch', fetchMock);
    vi.spyOn(console, 'warn').mockImplementation(() => {});
    ({ loadPythonAssets } = await import('./pythonAssets'));
  });
  afterEach(() => {
    vi.useRealTimers();
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
  });

  it('downloads once from jsDelivr for every card on the page', async () => {
    fetchMock.mockImplementation(async (url) => good(url));
    const [first, second] = await Promise.all([loadPythonAssets(LOCAL), loadPythonAssets(LOCAL)]);
    expect(first).toBe(second);
    expect(requested()).toHaveLength(5);
    expect(requested().every(isCdn)).toBe(true);
    expect([...new Uint8Array(first['pyodide.asm.wasm'])]).toEqual([0, 0x61, 0x73, 0x6d, 1]);
  });

  it.each([
    ['is unreachable', async () => { throw new TypeError('Failed to fetch'); }],
    ['answers with an error', async () => new Response('', { status: 503 })],
    ['answers with a firewall page', async () => new Response('<!doctype html>Blocked')],
  ])('uses the fallback copy for every file when jsDelivr %s', async (_name, cdn) => {
    fetchMock.mockImplementation(async (url) => (isCdn(url) ? cdn() : good(url)));
    await loadPythonAssets(LOCAL);
    expect(requested().filter((url) => !isCdn(url)).sort())
      .toEqual(Object.keys(FILES).map((name) => `${LOCAL}/${name}`).sort());
  });

  it('never mixes sources when one jsDelivr file fails', async () => {
    fetchMock.mockImplementation(async (url) => {
      if (isCdn(url) && url.endsWith('.zip')) throw new TypeError('Failed to fetch');
      return good(url);
    });
    await loadPythonAssets(LOCAL);
    expect(requested().filter((url) => !isCdn(url))).toHaveLength(5);
  });

  it('gives up on a source that goes silent', async () => {
    vi.useFakeTimers();
    fetchMock.mockImplementation((url, init) => (isCdn(url)
      ? new Promise((_resolve, reject) => init!.signal!.addEventListener('abort', () => reject(init!.signal!.reason)))
      : Promise.resolve(good(url))));
    const assets = loadPythonAssets(LOCAL);
    await vi.advanceTimersByTimeAsync(10000);
    await expect(assets).resolves.toHaveProperty('python_stdlib.zip');
  });

  it('rejects a fallback copy of another Pyodide version', async () => {
    fetchMock.mockImplementation(async (url) => {
      if (isCdn(url)) throw new TypeError('Failed to fetch');
      return url.endsWith('pyodide.mjs') ? new Response('const v = "1.2.3";') : good(url);
    });
    await expect(loadPythonAssets(LOCAL)).rejects.toThrow(`is not Pyodide ${PYODIDE_VERSION}`);
  });

  it('forgets a failure so RETRY downloads again', async () => {
    fetchMock.mockRejectedValue(new TypeError('Failed to fetch'));
    await expect(loadPythonAssets()).rejects.toThrow('Failed to fetch');
    fetchMock.mockReset().mockImplementation(async (url) => good(url));
    await expect(loadPythonAssets()).resolves.toHaveProperty('pyodide.mjs');
  });
});
