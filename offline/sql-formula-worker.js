function sameFormulaResult(actual, expected) {
  if (Array.isArray(actual) || Array.isArray(expected)) {
    return Array.isArray(actual) && Array.isArray(expected) &&
      actual.length === expected.length && actual.every((value, index) => sameFormulaResult(value, expected[index]));
  }
  return typeof actual === 'number' && typeof expected === 'number'
    ? Math.abs(actual - expected) < 1e-8
    : actual === expected;
}

self.onmessage = async ({ data: { task, code, grade } }) => {
  try {
    const sql = task.kind === 'SQL';
    const engine = sql ? self.DALP_EXEC_SQL : self.DALP_EXEC_EXCEL;
    const execute = sql
      ? (input, seed = 0) => engine.run(input, seed)
      : (input, seed = 0) => seed ? engine.withScenario(seed, () => engine.evaluate(input)) : engine.evaluate(input);
    const matches = sql
      ? (actual, expected) => engine.equivalentDetailed(actual, expected, /\bORDER\s+BY\b/i.test(task.answer))
      : sameFormulaResult;
    const output = await execute(code);
    let message = 'Run completed.';
    if (grade) {
      const samplePassed = matches(output, await execute(task.answer));
      let passed = Number(samplePassed);
      for (const seed of [1, 2]) {
        if (matches(await execute(code, seed), await execute(task.answer, seed))) passed++;
      }
      message = passed === 3 ? 'Challenge passed. All three checks matched.' : 'Try again. ' + passed + ' of 3 checks matched.';
    }
    const display = JSON.stringify(output, null, 2) ?? '';
    self.postMessage({ message, output: display.slice(0, 18000) + (display.length > 18000 ? '\n[Output truncated]' : '') });
  } catch (error) {
    self.postMessage({ message: 'Execution error. ' + error.message });
  }
};
