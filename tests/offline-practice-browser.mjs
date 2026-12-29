import assert from 'node:assert/strict';
import path from 'node:path';
import { pathToFileURL } from 'node:url';

export async function verifyOfflinePractice(browser, dist) {
  const context = await browser.newContext({ offline: true, viewport: { width: 320, height: 700 } });
  try {
    const page = await context.newPage();
    const external = [];
    page.on('request', request => {
      if (/^https?:/.test(request.url())) external.push(request.url());
    });
    const open = async file => {
      await page.goto(pathToFileURL(path.join(dist, 'downloads', file)).href);
      assert.equal(await page.evaluate(() => document.documentElement.scrollWidth), 320);
    };
    const check = async (id, solution, expected) => {
      await page.getByLabel('Challenge').selectOption(id);
      const editor = page.getByRole('textbox', { name: /Your/ });
      await editor.fill(solution ?? await page.locator('#solution').textContent());
      await page.keyboard.press('Tab');
      await page.keyboard.press('Tab');
      const submit = page.getByRole('button', { name: 'Check answer' });
      assert(await submit.evaluate(element => element === document.activeElement));
      await page.keyboard.press('Enter');
      await page.waitForFunction(() => !document.querySelector('button[value="grade"]').disabled);
      assert.match(await page.getByRole('status').textContent(), expected);
    };

    await open('offline-practice.html');
    assert.equal(await page.locator('optgroup[label="SQL"] option').count(), 45);
    assert.equal(await page.locator('optgroup[label="Excel"] option').count(), 50);
    await check('sql032', null, /All three checks matched/);
    await check('sql032', 'SELECT 1', /0 of 3 checks matched/);
    const formula = await page.locator('optgroup[label="Excel"] option').first().getAttribute('value');
    await check(formula, null, /All three checks matched/);

    await open('offline-python.html');
    assert.equal(await page.locator('optgroup[label="Python"] option').count(), 54);
    await check('py_sales_total', null, /Python checks completed/);
    await check('py_sales_total', 'def total_sales(numbers):\n    return -1', /did not complete the checks/);
    await check('py_average', null, /Python checks completed/);
    await check('py_pandas', null, /Python checks completed/);
    await check('py_extended_46', null, /Python checks completed/);
    assert.deepEqual(external, []);
    console.log('PASS disconnected SQL, Excel-style formulas and Python practice, keyboard execution and 320px reflow');
  } finally {
    await context.close();
  }
}
