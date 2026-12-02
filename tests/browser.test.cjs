const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const http = require('node:http');
const { chromium } = require('playwright');

const root = path.resolve(__dirname, '..');

test('browser: export, play, and re-import both games', async () => {
  const server = http.createServer((req, res) => {
    const filename = decodeURIComponent(new URL(req.url, 'http://localhost').pathname.slice(1));
    const allowed = ['001 Multiple Choice Maker (Simple text).html', '003-Word-Guesser.html'];
    if (!allowed.includes(filename)) { res.writeHead(404).end(); return; }
    res.writeHead(200, {'Content-Type': 'text/html; charset=utf-8'});
    fs.createReadStream(path.join(root, filename)).pipe(res);
  });
  await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
  let browser;
  try {
    browser = await chromium.launch({
      headless: true,
      ...(process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH ? {executablePath: process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH} : {}),
      args: ['--no-sandbox']
    });
    const context = await browser.newContext({acceptDownloads:true});
    const base = `http://127.0.0.1:${server.address().port}`;
    // Block external fonts/images: the exported games must not depend on them.
    await context.route('**/*', route => route.request().url().startsWith(base) ? route.continue() : route.abort());
    const page = await context.newPage();
    const errors = [];
    page.on('pageerror', e => errors.push(e.message));

    await page.goto(base + '/001%20Multiple%20Choice%20Maker%20(Simple%20text).html');
    const title = 'Unit "A" $$ $& //%%DATA%% </script><img src=x onerror="window.pwned=1">';
    const question = 'Question $$ $& </script><img src=x onerror="window.pwned=1">';
    await page.locator('#titleInput').fill(title);
    await page.locator('#rowsContainer .row').first().locator('textarea').first().fill(question);
    const options = page.locator('#rowsContainer .row').first().locator('input[type=text]');
    await options.nth(0).fill('Correct'); await options.nth(1).fill('Wrong');
    let downloadPromise = page.waitForEvent('download');
    await page.getByRole('button', {name:'💾 Generate Student Game'}).click();
    let download = await downloadPromise;
    let exported = fs.readFileSync(await download.path(), 'utf8');
    const student = await context.newPage();
    student.on('pageerror', e => errors.push(e.message));
    await student.setContent(exported);
    await student.locator('#startBtn').click();
    assert.equal(await student.locator('#mainTitle').textContent(), title);
    assert.equal(await student.locator('#questionText').textContent(), question);
    await student.locator('#choices button', {hasText:'Correct'}).click();
    assert.equal(await student.locator('#feedback').textContent(), 'Correct!');
    assert.equal(await student.evaluate(() => window.pwned), undefined);
    await page.locator('#titleInput').fill('');
    await page.locator('#rowsContainer textarea').first().fill('');
    const chooserPromise = page.waitForEvent('filechooser');
    await page.getByRole('button', {name:'📤 Upload Game'}).click();
    const chooser = await chooserPromise;
    page.once('dialog', dialog => dialog.accept());
    await chooser.setFiles({name:'game.html', mimeType:'text/html', buffer:Buffer.from(exported)});
    await page.waitForFunction(expected => document.getElementById('titleInput').value === expected, title);
    assert.equal(await page.locator('#rowsContainer textarea').first().inputValue(), question);

    await page.goto(base + '/003-Word-Guesser.html');
    await page.locator('#titleInput').fill(title);
    await page.locator('#rowsContainer input').first().fill("It's 10!");
    await page.locator('#rowsContainer textarea').first().fill(question);
    downloadPromise = page.waitForEvent('download');
    await page.getByRole('button', {name:'💾 Download Student Game'}).click();
    download = await downloadPromise;
    exported = fs.readFileSync(await download.path(), 'utf8');
    const wordStudent = await context.newPage();
    wordStudent.on('pageerror', e => errors.push(e.message));
    await wordStudent.setContent(exported);
    assert.equal(await wordStudent.locator('h1').first().textContent(), title);
    for (const key of ['I','T','S','1','0']) await wordStudent.locator('#keyboard button', {hasText:key}).click();
    assert.match(await wordStudent.locator('#status').textContent(), /Correct/);
    assert.equal(await wordStudent.evaluate(() => window.pwned), undefined);
    await page.locator('#titleInput').fill('');
    await page.locator('#rowsContainer input').first().fill('');
    const wordChooserPromise = page.waitForEvent('filechooser');
    await page.getByRole('button', {name:'📤 Upload Game'}).click();
    const wordChooser = await wordChooserPromise;
    page.once('dialog', dialog => dialog.accept());
    await wordChooser.setFiles({name:'game.html', mimeType:'text/html', buffer:Buffer.from(exported)});
    await page.waitForFunction(expected => document.getElementById('titleInput').value === expected, title);
    assert.equal(await page.locator('#rowsContainer input').first().inputValue(), "It's 10!");
    assert.deepEqual(errors, []);
    await context.close();
  } finally {
    if (browser) await browser.close();
    await new Promise(resolve => server.close(resolve));
  }
});
