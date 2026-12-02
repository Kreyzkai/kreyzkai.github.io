const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { execFileSync } = require('node:child_process');
const { JSDOM, VirtualConsole } = require('jsdom');

const root = path.resolve(__dirname, '..');
function page(filenameOrHtml, isHtml = false, beforeParse = () => {}) {
  const html = isHtml ? filenameOrHtml : fs.readFileSync(path.join(root, filenameOrHtml), 'utf8');
  const errors = [];
  const vc = new VirtualConsole();
  vc.on('jsdomError', error => errors.push(error));
  const dom = new JSDOM(html, {
    url: 'https://example.test/', runScripts: 'dangerously', virtualConsole: vc,
    beforeParse(window) {
      window.alert = message => { window.lastAlert = message; };
      window.confirm = () => true;
      beforeParse(window);
    }
  });
  assert.deepEqual(errors, [], errors.map(e => e.message).join('\n'));
  return dom;
}
function importHTML(win, html) {
  const create = win.document.createElement.bind(win.document);
  let fileInput;
  win.document.createElement = function(tag, ...rest) {
    const el = create(tag, ...rest);
    if (tag === 'input') fileInput = el;
    return el;
  };
  win.FileReader = class { readAsText(file) { this.onload({target: {result: file.contents}}); } };
  win.uploadGame();
  win.document.createElement = create;
  fileInput.onchange({target: {files: [{contents: html}]}});
}

test('multiple choice round trips special content and plays without interpreting HTML', () => {
  const editor = page('001 Multiple Choice Maker (Simple text).html');
  const { window: w } = editor;
  const title = 'Unit "A" $$ $& //%%DATA%% </script><img src=x onerror="window.pwned=1">';
  const question = 'Price $$5 and $& </script><img src=x onerror="window.pwned=1">';
  const data = [{q: question, h: 'Japanese 日本語', img: null, choices: ['Correct', 'Wrong']}];
  const html = w.makeStudentHTML(title, data, null, null);
  assert.equal(html.includes('</script><img'), false);
  const game = page(html, true);
  game.window.document.getElementById('startBtn').click();
  assert.equal(game.window.document.getElementById('mainTitle').textContent, title);
  assert.equal(game.window.document.getElementById('questionText').textContent, question);
  assert.equal(game.window.pwned, undefined);
  const correct = [...game.window.document.querySelectorAll('#choices button')].find(b => b.textContent === 'Correct');
  correct.click();
  assert.equal(game.window.document.getElementById('feedback').textContent, 'Correct!');
  importHTML(w, html);
  assert.match(w.lastAlert, /successfully/);
  assert.equal(w.document.getElementById('titleInput').value, title);
  assert.equal(w.document.querySelector('#rowsContainer textarea').value, question);
  assert.equal(w.document.querySelector('#rowsContainer input[type=text]').value, 'Correct');
  game.window.close(); editor.window.close();
});

test('next-game linking does not treat teacher text as a template marker', () => {
  const editor = page('001 Multiple Choice Maker (Simple text).html');
  const next = '<!doctype html><title>次のゲーム</title>';
  const html = editor.window.makeStudentHTML('//%%NEXTGAME%%', [{q:'//%%NEXTGAME%%',h:'',img:null,choices:['A','B']}], next, 'other');
  const game = page(html, true);
  game.window.document.getElementById('startBtn').click();
  assert.equal(game.window.document.getElementById('mainTitle').textContent, '//%%NEXTGAME%%');
  assert.equal(game.window.document.getElementById('questionText').textContent, '//%%NEXTGAME%%');
  assert.equal(game.window.eval('nextGameData.type'), 'other');
  assert.equal(decodeURIComponent(escape(game.window.atob(game.window.eval('nextGameData.html')))), next);
  game.window.close(); editor.window.close();
});

test('multiple choice rejects missing or duplicate answers in both preview and download', () => {
  const dom = page('001 Multiple Choice Maker (Simple text).html');
  const w = dom.window, doc = w.document;
  const row = doc.querySelector('#rowsContainer .row');
  row.querySelector('textarea').value = 'Question';
  const inputs = row.querySelectorAll('input[type=text]');
  inputs[1].value = 'Distractor';
  w.previewGame(); assert.match(w.lastAlert, /correct choice/i);
  w.generate(); assert.match(w.lastAlert, /correct choice/i);
  inputs[0].value = 'Same'; inputs[1].value = '';
  w.generate(); assert.match(w.lastAlert, /at least one other/i);
  inputs[1].value = 'Same';
  w.previewGame(); assert.match(w.lastAlert, /distinct/i);
  dom.window.close();
});

test('multiple choice rejects malicious image imports without destroying current work', () => {
  const dom = page('001 Multiple Choice Maker (Simple text).html');
  const w = dom.window;
  w.document.querySelector('#rowsContainer textarea').value = 'Existing work';
  const bad = {kind:'multiple-choice', title:'Unsafe', data:[{q:'q',h:'',choices:['A','B'],img:'x" onerror="window.pwned=1'}]};
  importHTML(w, '// GAME_SETUP: ' + JSON.stringify(bad));
  assert.match(w.lastAlert, /invalid question or image/i);
  assert.equal(w.document.querySelector('#rowsContainer textarea').value, 'Existing work');
  assert.equal(w.pwned, undefined);
  dom.window.close();
});

test('legacy JSON game assignments import without executing them', () => {
  const dom = page('001 Multiple Choice Maker (Simple text).html');
  const legacy = 'const gameTitle = "Unit \\"A\\"";\nconst gameData = [{"q":"A ]; B","h":"","img":null,"choices":["a","b"]}];';
  importHTML(dom.window, legacy);
  assert.match(dom.window.lastAlert, /successfully/);
  assert.equal(dom.window.document.getElementById('titleInput').value, 'Unit "A"');
  assert.equal(dom.window.document.querySelector('textarea').value, 'A ]; B');
  dom.window.close();
});

test('word guesser escapes title and script data, supports digits, and re-imports settings', () => {
  const editor = page('003-Word-Guesser.html');
  const { window: w } = editor;
  const title = 'Unit "A" </script><img src=x onerror="window.pwned=1">';
  const data = [{w:"It's 10!", en:'</script><img src=x onerror="window.pwned=1">', jp:'日本語'}];
  const html = w.buildStudentTemplate(title, 6, 'uppercase', data);
  const game = page(html, true), doc = game.window.document;
  assert.equal(doc.title, title);
  assert.equal(doc.querySelector('h1').textContent, title);
  assert.equal(doc.getElementById('clueText').textContent, data[0].en);
  assert.equal(game.window.pwned, undefined);
  for (const letter of ['I', 'T', 'S', '1', '0']) {
    const button = [...doc.querySelectorAll('#keyboard button')].find(b => b.textContent === letter);
    assert.ok(button, `missing key ${letter}`); button.click();
  }
  assert.match(doc.getElementById('status').textContent, /Correct/);
  assert.match(doc.getElementById('wordDisplay').textContent, /1/);
  importHTML(w, html);
  assert.match(w.lastAlert, /successfully/);
  assert.equal(w.document.getElementById('titleInput').value, title);
  assert.equal(w.document.querySelector('#rowsContainer input').value, "It's 10!");
  assert.equal(w.document.getElementById('livesInput').value, '6');
  assert.equal(w.document.getElementById('capModeInput').value, 'uppercase');
  game.window.close(); editor.window.close();
});

test('word guesser imports legacy files and rejects invalid life counts', () => {
  const dom = page('003-Word-Guesser.html');
  const w = dom.window;
  const legacy = 'const gameTitle = "Old Quiz";\nconst maxLives = 4;\nconst capMode = "lowercase";\nconst gameData = [{"w":"cat","en":"clue","jp":""}];';
  importHTML(w, legacy);
  assert.match(w.lastAlert, /successfully/);
  assert.equal(w.document.getElementById('livesInput').value, '4');
  assert.equal(w.document.getElementById('capModeInput').value, 'lowercase');
  w.document.getElementById('livesInput').value = '0';
  w.previewGame(); assert.match(w.lastAlert, /lives from 1 to 10/i);
  w.generate(); assert.match(w.lastAlert, /lives from 1 to 10/i);
  dom.window.close();
});

test('multiple choice round trips data images', () => {
  const dom = page('001 Multiple Choice Maker (Simple text).html');
  const w = dom.window;
  const image = 'data:image/svg+xml;base64,PHN2Zy8+';
  const html = w.makeStudentHTML('Images', [{q:'Question',h:'',img:image,choices:['A','B']}], null, null);
  importHTML(w, html);
  assert.match(w.lastAlert, /successfully/);
  assert.equal(w.document.querySelector('#rowsContainer img.img-preview').src, image);
  dom.window.close();
});

test('word display treats punctuation as text and completes punctuation-only words', () => {
  const editor = page('003-Word-Guesser.html');
  const html = editor.window.buildStudentTemplate('Test', 6, 'uppercase', [{w:'<>',en:'',jp:''}]);
  const game = page(html, true);
  assert.match(game.window.document.getElementById('status').textContent, /Correct/);
  assert.equal(game.window.document.getElementById('wordDisplay').children.length, 0);
  game.window.close(); editor.window.close();
});

test('Fish Audio verification fails closed and sends requests directly', async () => {
  const pending = [];
  const dom = page('021 TTS Voice Clone.html', false, w => {
    w.HTMLCanvasElement.prototype.getContext = () => ({});
    w.fetch = (url, options) => new Promise(resolve => pending.push({url, options, resolve}));
  });
  const w = dom.window, doc = w.document, input = doc.getElementById('apiKey');
  input.value = 'first-key'; input.dispatchEvent(new w.Event('input'));
  const first = w.verifyKey();
  assert.equal(pending[0].url, 'https://api.fish.audio/wallet/self/api-credit');
  assert.equal(pending[0].options.headers.Authorization, 'Bearer first-key');
  pending[0].resolve({ok:false,status:500}); await first;
  assert.match(doc.getElementById('keyStatus').textContent, /HTTP 500/);
  assert.equal(doc.getElementById('cloneBtn').disabled, true);
  const second = w.verifyKey();
  input.value = 'changed-key'; input.dispatchEvent(new w.Event('input'));
  pending[1].resolve({ok:true,status:200,json:async()=>({credit:10})}); await second;
  assert.equal(doc.getElementById('cloneBtn').disabled, true);
  assert.notEqual(doc.getElementById('keyBtnText').textContent, '✓ Verified');
  const third = w.verifyKey();
  pending[2].resolve({ok:true,status:200,json:async()=>({credit:10})}); await third;
  assert.equal(doc.getElementById('keyBtnText').textContent, '✓ Verified');
  assert.equal(pending[3].url, 'https://api.fish.audio/model?self=true&page_size=50');
  input.value = 'another-key'; input.dispatchEvent(new w.Event('input'));
  pending[3].resolve({ok:true,status:200,json:async()=>({items:[{_id:'old',title:'Old Voice'}]})});
  await new Promise(resolve => setImmediate(resolve));
  assert.match(doc.getElementById('voiceList').textContent, /verify/i);
  assert.equal(doc.getElementById('speakBtn').disabled, true);
  dom.window.close();
});

test('launcher local links point to repository files', () => {
  const dom = page('index.html');
  const links = [...dom.window.document.querySelectorAll('a[href]')].map(a => a.getAttribute('href'));
  for (const href of links.filter(h => h && !h.startsWith('#') && !/^[a-z]+:/i.test(h))) {
    const file = decodeURIComponent(href.split(/[?#]/)[0]);
    assert.ok(fs.existsSync(path.join(root, file)), `Missing launcher target: ${href}`);
  }
  dom.window.close();
});

test('IELTS offline ZIP assets match their checked-in copies', () => {
  const archive = path.join(root, 'IELTS-Reviewer-Offline.zip');
  const files = execFileSync('unzip', ['-Z1', archive], {encoding:'utf8'}).trim().split('\n');
  for (const name of files) {
    const local = path.join(root, name);
    if (name === 'README-OFFLINE.txt' || name.endsWith('/')) continue;
    assert.ok(fs.existsSync(local) && fs.statSync(local).isFile(), `${name} is missing from the repository`);
    const archived = execFileSync('unzip', ['-p', archive, name], {maxBuffer: 8 * 1024 * 1024});
    assert.deepEqual(archived, fs.readFileSync(local), `${name} differs from offline ZIP`);
  }
});
