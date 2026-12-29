const resourceTypes = {
  'pyodide.asm.wasm': 'application/wasm',
  'python_stdlib.zip': 'application/zip',
  'pyodide-lock.json': 'application/json'
};

// Pyodide reads its bundled runtime through fetch. Serve those resources from
// memory and reject every other request, including unbundled package downloads.
self.fetch = async input => {
  const url = new URL(typeof input === 'string' ? input : input.url || input.href, 'https://offline.invalid/');
  const name = url.origin === 'https://offline.invalid' ? url.pathname.slice(1) : '';
  const bytes = embeddedPython[name];
  if (!bytes) throw new Error('This resource is not included in offline Python.');
  return new Response(Uint8Array.fromBase64(bytes), { headers: { 'Content-Type': resourceTypes[name] || 'application/zip' } });
};

let python;
const runPythonChallenge = async ({ task, code, grade }) => {
  python ||= await loadPyodide({ indexURL: 'https://offline.invalid/', packages: ['numpy', 'pandas'] });
  const namespace = python.toPy({ __name__: '__main__' });
  let printed = '';
  const append = text => {
    if (printed.length < 18000) printed = (printed + text + '\n').slice(0, 18000);
  };
  python.setStdout({ batched: append });
  python.setStderr({ batched: append });
  try {
    const value = python.runPython(code, { globals: namespace });
    value?.destroy?.();
    if (grade) {
      const result = python.runPython(task.test, { globals: namespace });
      result?.destroy?.();
    }
    const message = grade ? 'Challenge passed. Python checks completed.' : 'Run completed.';
    self.postMessage({ message, output: printed });
  } catch (error) {
    self.postMessage({ message: 'Python did not complete the checks.', output: (printed + '\n' + error.message).trim().slice(0, 18000) });
  } finally {
    namespace.destroy();
  }
};

self.onmessage = ({ data }) => {
  runPythonChallenge(data).catch(error => {
    self.postMessage({ message: 'Python could not start. ' + error.message });
  });
};
