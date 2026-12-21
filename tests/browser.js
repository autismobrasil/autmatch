// Opens the app in a real Chrome at 360 px and uses it like a person would:
// every main screen in EN, PT and BM, light and dark, at 100% and 120% text size, and one simulated donation up to the receipt.
// Run from the repository root: npm ci && npm run test:browser
// It uses the Chrome installed on the machine; set CHROME=/path/to/chrome to use another one.
const fs = require('fs');
const http = require('http');
const path = require('path');
const { chromium } = require('playwright-core');

const root = path.join(__dirname, '..');
const MIME = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.json': 'application/json', '.jpg': 'image/jpeg', '.png': 'image/png', '.svg': 'image/svg+xml' };
// Only for the test: a hook to call the app's own functions. The published file does not have it.
const page = fs.readFileSync(path.join(root, 'index.html'), 'utf8').replace('const S={', 'window.__ev=s=>eval(s);const S={');
const server = http.createServer((q, r) => {
  const u = decodeURIComponent(q.url.split('?')[0]);
  if (u === '/' || u === '/index.html') { r.setHeader('content-type', MIME['.html']); return r.end(page); }
  const f = path.join(root, path.normalize(u));
  if (!f.startsWith(root + path.sep) || !fs.existsSync(f) || !fs.statSync(f).isFile()) { r.statusCode = 404; return r.end(); }
  r.setHeader('content-type', MIME[path.extname(f)] || 'application/octet-stream'); fs.createReadStream(f).pipe(r);
});

let failed = 0;
const check = (ok, what) => { console.log((ok ? 'PASS ' : 'FAIL ') + what); if (!ok) failed++; };
const SCREENS = ['v-sponsor', 'v-feed', 'v-ai', 'reels', 'v-adopt', 'v-shelters', 'v-com', 'v-club', 'v-courses', 'v-me', 'v-set'];
const THANKS = { en: 'Thank you!', pt: 'Obrigado!', ms: 'Terima kasih!' };

async function run(browser, base, lang, dark, big) {
  const tag = `${lang} ${dark ? 'dark' : 'light'} ${big ? '120%' : '100%'}`;
  const errors = [], outside = [];
  const c = await browser.newContext({ viewport: { width: 360, height: 740 }, isMobile: true, hasTouch: true });
  await c.addInitScript(l => { for (const k in l) localStorage.setItem(k, l[k]); }, { 'autmatch.lang': lang, 'autmatch.theme': dark ? 'dark' : 'light', 'autmatch.a11y': JSON.stringify(big ? { ts: 3 } : {}) });
  const p = await c.newPage();
  p.on('pageerror', e => errors.push(String(e).slice(0, 200)));
  p.on('console', m => { if (m.type() === 'error') errors.push(m.text().slice(0, 200)); });
  p.on('request', r => { if (!r.url().startsWith(base) && !/^(data|blob):/.test(r.url())) outside.push(r.url().slice(0, 120)); });
  const ev = s => p.evaluate(s => { const r = window.__ev(s); return r === undefined || r instanceof Element ? null : r; }, s);
  const tap = async s => { await p.locator(s).first().click(); await p.waitForTimeout(350); };

  await p.goto(base + '/'); await p.waitForTimeout(500);
  check(await p.locator('#splash').isVisible(), `${tag}: the app opens on the welcome screen`);
  await ev('skipToApp(),0'); await p.waitForTimeout(400);
  check(await p.evaluate(d => document.documentElement.classList.contains('dark') === d, dark), `${tag}: the chosen theme is on`);
  check(await p.evaluate(b => document.documentElement.classList.contains('ts3') === b, big), `${tag}: the chosen text size is on`);

  const wide = [];
  for (const v of SCREENS) {
    await ev(`show('${v}'),0`); await p.waitForTimeout(120);
    const r = await p.evaluate(v => {
      const e = document.getElementById(v);
      return { shown: !!e && !e.hidden && e.innerText.trim().length > 20, page: document.documentElement.scrollWidth, own: e ? e.scrollWidth - e.clientWidth : 0, by: e ? [...e.querySelectorAll('*')].filter(x => { const g = document.createRange(); g.selectNodeContents(x); return x.getClientRects().length && g.getBoundingClientRect().right > 360; }).slice(-3).map(x => x.tagName + '.' + x.className + ' ' + x.textContent.trim().slice(0, 40)).join(' < ') : '' };
    }, v);
    if (!r.shown || r.page > 360 || r.own > 1) wide.push(v + ' ' + JSON.stringify(r));
  }
  check(!wide.length, `${tag}: ${SCREENS.length} screens open and fit 360 px` + (wide.length ? ': ' + wide.join('; ') : ''));

  // One simulated donation: review, three-step human check, receipt.
  await ev("donateSheet('hp'),0"); await p.waitForTimeout(250);
  await tap('#sheetIn [data-amt="5"]'); await tap('#sheetIn [data-donok]'); await p.waitForTimeout(1200);
  await p.fill('#em', 'guest@example.test'); await tap('#emF button');
  await p.fill('#cd', await p.locator('.inbox b').nth(1).textContent()); await tap('#cdF button');
  await p.evaluate(() => { document.querySelector('#hc details').open = true; });
  const n = (await p.locator('#hc details form label').textContent()).match(/\d+/g);
  await p.fill('#qA', String(+n[0] + +n[1])); await tap('#qF button'); await p.waitForTimeout(300);
  const receipt = await p.locator('#sheetIn').innerText();
  check(receipt.includes(THANKS[lang]) && /RM\s21\b/.test(receipt) && /US\$\s5\b/.test(receipt), `${tag}: a simulated donation of US$ 5 ends in a receipt for RM 21`);
  const parts = [...receipt.matchAll(/^RM\s(\d+)$/gm)].map(m => +m[1]);
  check(parts.length === 4 && parts[1] + parts[2] + parts[3] === parts[0], `${tag}: the parts on the receipt add up to the total (${parts.join(', ')})`);


  // Phone fixes on 21 December, at the size a phone really shows (327 px wide, 610 px high) and at 360 px.
  await ev('close(),0');
  for (const [w, h] of [[327, 610], [360, 670]]) {
    await p.setViewportSize({ width: w, height: h }); await p.waitForTimeout(150);
    await ev("S.plan=3,openCourse('walks'),0"); await p.waitForTimeout(250);
    const les = await p.evaluate(() => { const e = document.querySelector('#sheetIn'); return [document.querySelector('#stageWrap') ? e.scrollHeight - e.clientHeight : 999, [...e.querySelectorAll('.capt')].some(x => x.scrollHeight > x.clientHeight + 1)]; });
    check((big || les[0] <= 0) && !les[1], `${tag}, ${w} x ${h}: a lesson fits without scrolling${big ? ' (120% may scroll)' : ''} and its caption is whole (${les})`);
    await ev('close(),0'); await ev("S.qd=-1,show('reels'),0"); await p.waitForTimeout(150);
    await p.locator('#reels [data-qd]').first().click(); await p.waitForTimeout(150);
    const q = await p.evaluate(() => { const r = s => document.querySelector('#reels .reel ' + s).getBoundingClientRect(), b = r('.qpop'), o = r('.qpop .pill'); return { who: r('.who').top - b.bottom, side: r('.side').left - b.right, top: b.top - document.querySelector('#reels').getBoundingClientRect().top, l: Math.abs(o.left - r('.qpop .c0').left), r: Math.abs(o.right - r('.qpop .c1').right) }; });
    check(q.who >= 0 && q.side >= 0 && q.top >= 50 && q.l < 1.5 && q.r < 1.5, `${tag}, ${w} x ${h}: the quick donation box covers no name, caption or icon, and Other amount is as wide as the two values`);
    await ev("S.qd=-1,showChat(S.threads.findIndex(t=>t.id==='hp')),0"); await p.waitForTimeout(150);
    const cb = await p.evaluate(() => [...document.querySelectorAll('.chatacts button')].map(b => { const r = b.getBoundingClientRect(); return { w: Math.round(r.width), h: r.height, cut: b.scrollWidth > b.clientWidth }; }));
    check(cb.length === 4 && cb.every(b => b.w === cb[0].w && b.h >= 44 && !b.cut), `${tag}, ${w} x ${h}: the 4 buttons of a shelter chat have the same size and nothing is cut`);
    await ev('close(),0');
    await ev("meetPet(pets.find(p=>p.Name==='Bramble').id),0"); await p.waitForTimeout(150);
    const im = await p.evaluate(() => {
      const c = document.querySelector('#sheetIn .imp'), f = c.querySelector('form'), box = c.getBoundingClientRect();
      f.elements.ph.value = '3'; f.elements.vid.checked = f.elements.desc.checked = true; f.dispatchEvent(new Event('change', { bubbles: true })); f.elements.vid.dispatchEvent(new Event('change', { bubbles: true }));
      const txt = e => { const r = document.createRange(); r.selectNodeContents(e); return r.getBoundingClientRect(); };
      const ck = [...c.querySelectorAll('.ck')].map(l => { const q = l.getBoundingClientRect(), t = txt(l.lastChild); return { h: q.height, d: Math.abs((t.top - q.top) - (q.bottom - t.bottom)) }; });
      return { ck, rows: [...c.querySelectorAll('.impr .ba')].map(e => { const t = txt(e); return { one: getComputedStyle(e).whiteSpace === 'nowrap' && t.height < (e.querySelector('.mny') ? 50 : 30), fit: t.right <= box.right - 10 }; }), par: /\(US\$/.test(c.innerText) };
    });
    check(im.ck.length === 2 && im.ck.every(k => k.h >= 44 && k.d <= 3), `${tag}, ${w} x ${h}: "Try a better listing" has the same space around each option (${JSON.stringify(im.ck)})`);
    check(im.rows.length === 3 && im.rows.every(r => r.one && r.fit) && !im.par, `${tag}, ${w} x ${h}: its results never split and fit the card`);
    await ev('close(),0');
  }

  check(!outside.length, `${tag}: nothing was loaded from another site` + (outside.length ? ': ' + outside.join(' ') : ''));
  check(!errors.length, `${tag}: no errors` + (errors.length ? ': ' + errors.join(' | ') : ''));
  await c.close();
}

(async () => {
  await new Promise(r => server.listen(0, '127.0.0.1', r));
  const base = 'http://127.0.0.1:' + server.address().port;
  const browser = await chromium.launch(process.env.CHROME ? { executablePath: process.env.CHROME, args: ['--no-sandbox'] } : { channel: 'chrome' });
  try {
    const jobs = [];
    for (const lang of ['en', 'pt', 'ms']) for (const [dark, big] of [[false, false], [true, true]]) jobs.push([lang, dark, big]);
    const one = async ([l, d, b]) => { try { await run(browser, base, l, d, b); } catch (e) { check(false, `${l} ${d ? 'dark' : 'light'}: stopped: ${String(e.message).slice(0, 300)}`); } };
    await Promise.all([jobs.slice(0, 2), jobs.slice(2, 4), jobs.slice(4)].map(async list => { for (const j of list) await one(j); }));
  } finally { await browser.close(); server.close(); }
  console.log(failed ? `${failed} FAILED` : 'All browser checks passed');
  process.exit(failed ? 1 : 0);
})();
