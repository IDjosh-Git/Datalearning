(() => {
  const byId = id => document.getElementById(id);
  const { tasks, sample, python } = JSON.parse(byId('practice-data').textContent);
  const workerSource = JSON.parse(byId('practice-worker').textContent);
  const form = byId('practice');
  const challenge = byId('challenge');
  const answer = byId('answer');
  const status = byId('status');
  const output = byId('output');
  const buttons = [...form.querySelectorAll('button')];
  let worker, timer, busy = false;

  byId('instructions').textContent = python
    ? 'Run and check Python standard-library challenges without a connection. Third-party packages are available in the online Practice Arena. This file does not store or sync your work.'
    : 'Run SQL queries or spreadsheet formulas without a connection. Checks use the sample and two variations. This file does not store or sync your work.';
  const groups = new Map();
  for (const task of tasks) {
    if (!groups.has(task.kind)) {
      const group = document.createElement('optgroup');
      group.label = task.kind;
      groups.set(task.kind, group);
      challenge.append(group);
    }
    const option = document.createElement('option');
    option.value = task.id;
    option.textContent = task.title;
    groups.get(task.kind).append(option);
  }

  function switchChallenge() {
    const task = tasks.find(item => item.id === challenge.value);
    byId('prompt').textContent = task.prompt;
    byId('hint').textContent = task.hint || task.topic;
    byId('solution').textContent = task.answer;
    byId('editor-label').textContent = 'Your ' + ({ SQL: 'SQL query', Excel: 'spreadsheet formula', Python: 'Python code' })[task.kind];
    byId('fixture').hidden = !sample[task.kind];
    byId('sample').textContent = sample[task.kind] || '';
    form.parentNode.querySelectorAll('details').forEach(item => { item.open = false; });
    answer.value = task.starter || '';
    status.textContent = output.textContent = '';
  }

  function finish(message, result = '') {
    clearTimeout(timer);
    busy = false;
    challenge.disabled = false;
    buttons.forEach(button => { button.disabled = false; });
    status.textContent = message;
    output.textContent = result;
  }

  function startWorker() {
    const source = URL.createObjectURL(new Blob([workerSource], { type: 'text/javascript' }));
    try {
      const instance = new Worker(source);
      instance.onmessage = ({ data }) => finish(data.message, data.output);
      instance.onerror = () => {
        instance.terminate();
        worker = null;
        finish('The offline runtime could not start. Reopen this file in a current browser and try again.');
      };
      return instance;
    } finally {
      URL.revokeObjectURL(source);
    }
  }

  challenge.addEventListener('change', switchChallenge);
  form.addEventListener('submit', event => {
    event.preventDefault();
    const code = answer.value.trimEnd();
    if (busy || !code.trim()) return;
    busy = true;
    challenge.disabled = true;
    buttons.forEach(button => { button.disabled = true; });
    status.textContent = python ? 'Starting Python or running your code…' : 'Running…';
    try {
      worker ||= startWorker();
      worker.postMessage({ task: tasks.find(item => item.id === challenge.value), code, grade: event.submitter?.value === 'grade' });
      timer = setTimeout(() => {
        worker.terminate();
        worker = null;
        finish('The run exceeded the time limit. Check for a long loop and try again.');
      }, python ? 20000 : 5000);
    } catch {
      finish('This browser could not start the offline workspace.');
    }
  });
  switchChallenge();
})();
