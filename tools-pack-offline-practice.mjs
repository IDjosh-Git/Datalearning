import { readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import vm from 'node:vm';

export const offlinePracticeFiles = ['offline-practice.html', 'offline-python.html'];
const root = import.meta.dirname;
const read = file => readFileSync(join(root, file), 'utf8');
const vendorScript = file => read(file).replace(/^\/\/# sourceMappingURL=.*$/gm, '');
const bytes = file => readFileSync(join(root, file)).toString('base64');
const licenseText = value => '<pre>' + value.replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;') + '</pre>';
const inlineJson = value => JSON.stringify(value).replaceAll('<', '\\u003c');

export function packOfflinePractice(output) {
  const script = name => read('assets/scripts/' + name + '.js');
  const sources = ['execution-engine', 'formula-engine', 'practice-data', 'practice-extra', 'python-challenges'];
  const context = vm.createContext({ window: {} });
  for (const name of sources) vm.runInContext(script(name), context);

  const { DALP_PRACTICE, DALP_PY_CHALLENGES, DALP_EXEC_EXCEL, DALP_EXEC_SQL } = context.window;
  const excel = [DALP_EXEC_EXCEL.headers, ...DALP_EXEC_EXCEL.rows].map((row, index) => (index + 1) + '  ' + row.join('  |  '));
  const schema = ['orders(order_id, customer_id, amount, region, status, order_date)', 'customers(customer_id, customer_name, city, country)', 'products(product_id, product_name, category, unit_price)', 'order_items(item_id, order_id, product_id, quantity)'];
  const sample = {
    Excel: ['   A  |  B  |  C  |  D  |  E', ...excel].join('\n'),
    SQL: schema.join('\n') + '\n\nExample orders:\n' + JSON.stringify(DALP_EXEC_SQL.tables.orders.slice(0, 3), null, 2)
  };

  const wasm = bytes('node_modules/sql.js/dist/sql-wasm.wasm');
  const sqlite = script('sqlite-bridge').replace(
    "{locateFile:f=>'https://cdn.jsdelivr.net/npm/sql.js@1.14.2/dist/'+f}",
    '{wasmBinary:Uint8Array.fromBase64(' + JSON.stringify(wasm) + ')}'
  );
  if (sqlite.includes('https://cdn.jsdelivr.net')) throw Error('Offline SQLite configuration must use embedded bytes');
  const sqlWorker = [
    'self.window = self;',
    vendorScript('node_modules/sql.js/dist/sql-wasm.js'),
    script('execution-engine'), script('formula-engine'), sqlite,
    read('offline/sql-formula-worker.js')
  ].join('\n');

  const pyRoot = 'node_modules/pyodide/';
  const pythonFiles = ['pyodide.asm.wasm', 'python_stdlib.zip', 'pyodide-lock.json'];
  const pythonWorker = [
    'const embeddedPython = ' + JSON.stringify(Object.fromEntries(pythonFiles.map(name => [name, bytes(pyRoot + name)]))) + ';',
    vendorScript(pyRoot + 'pyodide.js'), vendorScript(pyRoot + 'pyodide.asm.js'), read('offline/python-runtime.js')
  ].join('\n');

  const pythonTasks = DALP_PY_CHALLENGES.filter(task => !/\b(?:pandas|numpy|matplotlib|scipy|sklearn|seaborn|PIL|statsmodels)\b/i.test(task.test + ' ' + task.answer));
  const sqlLicenses = '<p>SQLite (public domain) and <a href="https://github.com/sql-js/sql.js/tree/v1.14.2">sql.js 1.14.2</a> (MIT).</p>' +
    licenseText(read('node_modules/sql.js/LICENSE'));
  const pythonLicenses = '<p><a href="https://github.com/pyodide/pyodide/tree/0.27.7">Pyodide 0.27.7</a> and <a href="https://github.com/python/cpython/tree/v3.12.7">CPython 3.12.7</a>.</p>' +
    licenseText(read('offline/licenses/pyodide.txt')) + licenseText(read('offline/licenses/cpython.txt'));
  const editor = read('offline/practice-editor.js');
  const template = read('offline/practice.html.in');
  for (const [index, config] of [
    { tasks: DALP_PRACTICE, sample, python: false, worker: sqlWorker },
    { tasks: pythonTasks, sample: {}, python: true, worker: pythonWorker }
  ].entries()) {
    const { worker, ...data } = config;
    const html = template.replace('__PRACTICE_DATA__', () => inlineJson(data))
      .replace('__WORKER_SOURCE__', () => inlineJson(worker))
      .replace('__PRACTICE_EDITOR__', () => editor)
      .replace('__PRACTICE_LICENSES__', () => data.python ? pythonLicenses : sqlLicenses);
    writeFileSync(join(output, 'downloads', offlinePracticeFiles[index]), html);
  }
}
