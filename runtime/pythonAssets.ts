import { PYODIDE_INDEX_URL, PYODIDE_VERSION } from './templates/python';

/**
 * Downloads Pyodide in the host page and hands the bytes to each sandbox.
 *
 * The sandbox iframe has an opaque origin, so the browser does not keep its
 * downloads in the HTTP cache: every python card fetched ~6 MB again. The host
 * page is cached normally, shares one download between cards, and can fall back
 * to a self-hosted copy when jsDelivr is blocked or down.
 */
export interface PythonAssets {
  'pyodide.mjs': string;
  'pyodide.asm.mjs': string;
  'pyodide-lock.json': string;
  'pyodide.asm.wasm': ArrayBuffer;
  'python_stdlib.zip': ArrayBuffer;
}

/** A source that sends no bytes for this long is abandoned. */
export const PYTHON_DOWNLOAD_IDLE_TIMEOUT_MS = 10000;

export const PYTHON_DOWNLOAD_FAILED = 'Python could not be downloaded. Check the internet connection and whether this network blocks cdn.jsdelivr.net, then click RETRY LOADING.';

const TEXT_FILES = ['pyodide.mjs', 'pyodide.asm.mjs', 'pyodide-lock.json'] as const;
// Leading bytes. Firewalls and single-page-app servers answer missing files
// with an HTML page and status 200, so the status alone proves nothing.
const BINARY_FILES = {
  'pyodide.asm.wasm': [0x00, 0x61, 0x73, 0x6d],
  'python_stdlib.zip': [0x50, 0x4b],
} as const;

const withTrailingSlash = (url: string) => (url.endsWith('/') ? url : `${url}/`);

const download = async (url: string, controller: AbortController): Promise<Uint8Array<ArrayBuffer>> => {
  let timer: ReturnType<typeof setTimeout> | undefined;
  const touch = () => {
    clearTimeout(timer);
    timer = setTimeout(
      () => controller.abort(new Error(`${url} sent nothing for ${PYTHON_DOWNLOAD_IDLE_TIMEOUT_MS} ms`)),
      PYTHON_DOWNLOAD_IDLE_TIMEOUT_MS,
    );
  };
  try {
    touch();
    const response = await fetch(url, { signal: controller.signal });
    if (!response.ok || !response.body) throw new Error(`${url} answered ${response.status}`);
    const reader = response.body.getReader();
    const chunks: Uint8Array[] = [];
    let length = 0;
    for (;;) {
      touch();
      const { done, value } = await reader.read();
      if (done) break;
      chunks.push(value);
      length += value.length;
    }
    const bytes = new Uint8Array(length);
    let offset = 0;
    for (const chunk of chunks) {
      bytes.set(chunk, offset);
      offset += chunk.length;
    }
    return bytes;
  } finally {
    clearTimeout(timer);
  }
};

// All files come from one source, so versions are never mixed.
const loadFromSource = async (baseUrl: string): Promise<PythonAssets> => {
  const controller = new AbortController();
  const base = withTrailingSlash(baseUrl);
  const text = async (name: string) => {
    const content = new TextDecoder().decode(await download(base + name, controller));
    if (!content || content.trimStart().startsWith('<')) throw new Error(`${base}${name} is not a Pyodide file`);
    return content;
  };
  const binary = async (name: keyof typeof BINARY_FILES) => {
    const bytes = await download(base + name, controller);
    if (!BINARY_FILES[name].every((byte, index) => bytes[index] === byte)) {
      throw new Error(`${base}${name} is not a Pyodide file`);
    }
    return bytes.buffer;
  };
  try {
    const [loader, module, lock, wasm, stdlib] = await Promise.all([
      ...TEXT_FILES.map(text) as [Promise<string>, Promise<string>, Promise<string>],
      binary('pyodide.asm.wasm'),
      binary('python_stdlib.zip'),
    ]);
    if (!loader.includes(PYODIDE_VERSION)) throw new Error(`${base} is not Pyodide ${PYODIDE_VERSION}`);
    return {
      'pyodide.mjs': loader,
      'pyodide.asm.mjs': module,
      'pyodide-lock.json': lock,
      'pyodide.asm.wasm': wasm,
      'python_stdlib.zip': stdlib,
    };
  } catch (error) {
    controller.abort();
    throw error;
  }
};

const loadFromSources = async (sources: string[]): Promise<PythonAssets> => {
  const problems: string[] = [];
  for (const source of sources) {
    try {
      return await loadFromSource(source);
    } catch (error) {
      const problem = error instanceof Error ? error.message : String(error);
      problems.push(problem);
      console.warn(`[CodeShoebox] Python download failed from ${source}: ${problem}`);
    }
  }
  throw new Error(problems.join('; '));
};

const pending = new Map<string, Promise<PythonAssets>>();

/** Shared by every python card on the page. A failure is forgotten so a retry downloads again. */
export const loadPythonAssets = (fallbackUrl?: string): Promise<PythonAssets> => {
  const key = fallbackUrl ?? '';
  let assets = pending.get(key);
  if (!assets) {
    assets = loadFromSources([PYODIDE_INDEX_URL, ...(fallbackUrl ? [fallbackUrl] : [])]);
    pending.set(key, assets);
    assets.catch(() => pending.delete(key));
  }
  return assets;
};
