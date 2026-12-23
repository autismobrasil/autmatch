// Goes through one simulated gift with the keyboard only, from the welcome screen to the receipt,
// and runs axe-core on every screen of the way: 4 screen sizes, EN, PT and BM, light and dark.
// It opens index.html as it is published, with no test hook, and writes results.json next to this file.
//
// axe-core is not part of this repository (its license is MPL-2.0). Install it anywhere outside the repository:
//   npm install axe-core@4.14.1 --prefix /some/folder
// Then, from the repository root, after npm ci:
//   AXE=/some/folder/node_modules/axe-core/axe.min.js node docs/accessibility/axe-donation.js
// It uses the Chrome installed on the machine; set CHROME=/path/to/chrome to use another one.
const fs = require('fs');
const http = require('http');
const path = require('path');
const { execSync } = require('child_process');
const { chromium } = require('playwright-core');

const root = path.join(__dirname, '..', '..');
if (!process.env.AXE) { console.error('Set AXE to the path of axe.min.js (see the top of this file).'); process.exit(2); }
const AXE = fs.readFileSync(process.env.AXE, 'utf8');
const MIME = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.json': 'application/json', '.jpg': 'image/jpeg', '.png': 'image/png', '.svg': 'image/svg+xml' };
const server = http.createServer((q, r) => {
  const u = decodeURIComponent(q.url.split('?')[0]), f = path.join(root, path.normalize(u === '/' ? '/index.html' : u));
  if (!f.startsWith(root + path.sep) || !fs.existsSync(f) || !fs.statSync(f).isFile()) { r.statusCode = 404; return r.end(); }
  r.setHeader('content-type', MIME[path.extname(f)] || 'application/octet-stream'); fs.createReadStream(f).pipe(r);
});

const SIZES = [[320, 568], [327, 610], [360, 740], [1350, 600]];
// Every rule axe-core turns on by default, plus the size of touch targets (WCAG 2.2 AA), which it leaves off.
// Results of that extra rule are kept apart, in "extra", because a control half behind a fixed bar is counted before the panel is scrolled.
const EXTRA = 'target-size';
const OPTIONS = { rules: { 'target-size': { enabled: true } } };

async function gift(browser, base, w, h, lang, dark) {
  const phone = w < 1024, out = { size: `${w}x${h}`, lang, theme: dark ? 'dark' : 'light', screens: {}, keyboard: false };
  const c = await browser.newContext({ viewport: { width: w, height: h }, isMobile: phone, hasTouch: phone, reducedMotion: 'reduce' });
  await c.addInitScript(l => { for (const k in l) localStorage.setItem(k, l[k]); }, { 'autmatch.lang': lang, 'autmatch.theme': dark ? 'dark' : 'light' });
  const p = await c.newPage(), errors = [];
  p.on('pageerror', e => errors.push(String(e).slice(0, 200)));
  await p.goto(base + '/'); await p.waitForTimeout(700);

  // The whole page is checked each time, not only the open panel.
  const scan = async name => {
    await p.waitForTimeout(500);
    if (!await p.evaluate(() => !!window.axe)) await p.evaluate(AXE + ';0');
    const r = await p.evaluate(o => axe.run(document, o).then(r => ({
      engine: r.testEngine.version, passes: r.passes.length, rules: r.passes.length + r.violations.length + r.incomplete.length + r.inapplicable.length,
      found: r.violations.map(v => ({ rule: v.id, impact: v.impact, elements: v.nodes.map(n => n.target.join(' ')) })),
      incomplete: r.incomplete.map(v => ({ rule: v.id, impact: v.impact, elements: v.nodes.map(n => n.target.join(' ')), why: [...new Set(v.nodes.flatMap(n => [...n.any, ...n.all, ...n.none].map(x => (x.data && x.data.messageKey) || x.id)))] })) })), OPTIONS);
    out.engine = r.engine; out.rules = r.rules; out.screens[name] = { passes: r.passes, violations: r.found.filter(v => v.rule !== EXTRA), extra: r.found.filter(v => v.rule === EXTRA), incomplete: r.incomplete };
  };
  // Tab until the control has the focus, then press the key. No click and no script presses anything.
  const press = async (sel, key = 'Enter') => {
    for (let i = 0; i < 60; i++) {
      if (await p.evaluate(s => !!document.activeElement && document.activeElement.matches(s), sel)) { if (key) await p.keyboard.press(key); return; }
      await p.keyboard.press('Tab');
    }
    throw new Error(`the keyboard does not reach ${sel}`);
  };
  const sum = () => p.evaluate(() => document.querySelector('#hqQ').textContent.match(/\d+/g).reduce((a, b) => a + +b, 0));

  try {
    await scan('welcome');
    await press('[data-ob="donate"]'); await p.locator('#sheetIn [data-amt="10"]').waitFor(); await scan('amount');
    await press('[data-amt="10"]'); await p.locator('#sheetIn [data-donok]').waitFor(); await scan('review');
    await press('[data-donok]'); await p.locator('#em').waitFor({ timeout: 8000 }); await scan('check: email');
    await p.waitForTimeout(1600); await press('#em', ''); await p.keyboard.type('guest@example.test'); await p.keyboard.press('Enter'); await p.locator('#cd').waitFor(); await scan('check: code');
    await press('#cd', ''); await p.keyboard.type(await p.locator('.inbox b').nth(1).textContent()); await p.keyboard.press('Enter'); await p.locator('#hqQ').waitFor(); await scan('check: sum');
    await press(`[data-pick]:not([data-pick="${await sum()}"])`); await scan('check: wrong sum');
    await press(`[data-pick="${await sum()}"]`); await p.waitForFunction(() => /DEMO-0001/.test(document.querySelector('#sheetIn').innerText), null, { timeout: 8000 }); await scan('receipt');
    out.keyboard = true;
  } catch (e) { out.stopped = e.message.split('\n')[0]; }
  out.errors = errors; await c.close(); return out;
}

(async () => {
  await new Promise(r => server.listen(0, '127.0.0.1', r));
  const base = 'http://127.0.0.1:' + server.address().port;
  const browser = await chromium.launch(process.env.CHROME ? { executablePath: process.env.CHROME, args: ['--no-sandbox'] } : { channel: 'chrome' });
  const runs = [];
  for (const [w, h] of SIZES) for (const lang of ['en', 'pt', 'ms']) for (const dark of [false, true]) {
    const r = await gift(browser, base, w, h, lang, dark); runs.push(r);
    const n = k => Object.values(r.screens).reduce((a, s) => a + s[k].length, 0);
    console.log(`${r.size} ${lang} ${r.theme}: ${Object.keys(r.screens).length} screens, ${n('violations')} violations, ${n('incomplete')} to review by hand, keyboard ${r.keyboard ? 'ok' : 'STOPPED: ' + r.stopped}${r.errors.length ? ', errors ' + r.errors.join(' | ') : ''}`);
  }
  let commit = ''; try { commit = execSync('git log -1 --format=%h -- index.html', { cwd: root }).toString().trim(); } catch (e) { /* not a git copy */ }
  const app = JSON.parse(fs.readFileSync(path.join(root, 'package.json'), 'utf8')).version;
  const head = { app, commit, date: new Date().toISOString().slice(0, 10), axe_core: runs[0].engine, rules: runs[0].rules, browser: browser.version(), options: OPTIONS };
  fs.writeFileSync(process.env.OUT || path.join(__dirname, 'results.json'), JSON.stringify(head).slice(0, -1) + ',"runs":[\n' + runs.map(({ engine, rules, ...r }) => JSON.stringify(r)).join(',\n') + '\n]}\n');
  await browser.close(); server.close();
  process.exit(runs.every(r => r.keyboard && Object.values(r.screens).every(s => !s.violations.length)) ? 0 : 1);
})();
