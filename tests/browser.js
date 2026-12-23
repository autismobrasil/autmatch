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

/* the answer to the simple sum of the check, read from the words a screen reader gets */
const sumOf = async p => (await p.locator('#hqQ').textContent()).match(/\d+/g).reduce((a, b) => a + +b, 0);

/* goes through "Are you a human?" as a person does: email, code and sum the first time, only the sum after that */
const passHuman = async p => {
  await p.locator('#hc').waitFor({ timeout: 8000 });
  if (await p.locator('#em').count()) {
    await p.waitForTimeout(1600); await p.fill('#em', 'guest@example.test'); await p.locator('#emF button').click();
    await p.fill('#cd', await p.locator('.inbox b').nth(1).textContent()); await p.locator('#cdF button').click(); await p.locator('#hq').waitFor({ timeout: 8000 });
  } else await p.waitForTimeout(800);
  await p.locator(`#hc [data-pick="${await sumOf(p)}"]`).click(); await p.waitForTimeout(400);
};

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

  // One simulated donation: review, human check, receipt.
  await ev("donateSheet('hp'),0"); await p.waitForTimeout(250);
  await tap('#sheetIn [data-amt="5"]'); await tap('#sheetIn [data-donok]'); await passHuman(p);
  const receipt = await p.locator('#sheetIn').innerText();
  check(receipt.includes(THANKS[lang]) && /^RM\s21$/m.test(receipt) && (receipt.match(/US\$/g) || []).length === 1, `${tag}: a simulated donation of US$ 5 ends in a receipt for RM 21`);
  const parts = [...receipt.matchAll(/^RM\s(\d+(?:[.,]\d\d)?)$/gm)].map(m => +m[1].replace(',', '.'));
  check(parts.length === 3 && parts.join() === '21,19.37,1.63', `${tag}: the parts on the receipt add up to the total (${parts.join(', ')})`);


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

// Second round of phone fixes (22 December), at the size of the phone they were found on: 327 px wide, 610 px high.
async function phone(browser, base, lang) {
  const tag = `${lang}, 327 x 610`, errors = [];
  const c = await browser.newContext({ viewport: { width: 327, height: 610 }, isMobile: true, hasTouch: true });
  await c.addInitScript(l => { if (!sessionStorage.k) { sessionStorage.k = 1; localStorage.setItem('autmatch.lang', l); } }, lang);
  const p = await c.newPage(); p.on('pageerror', e => errors.push(String(e).slice(0, 200)));
  const ev = s => p.evaluate(s => { const r = window.__ev(s); return r === undefined || r instanceof Element ? null : r; }, s);
  const hit = async s => { await p.evaluate(s => { const e = [...document.querySelectorAll(s)].find(x => x.getClientRects().length); e.scrollIntoView({ block: 'center', behavior: 'instant' }); e.click(); }, s); await p.waitForTimeout(250); };
  await p.goto(base + '/'); await p.waitForTimeout(500); await ev('enterJudge(),0'); await p.waitForTimeout(300); await ev('close(),0'); await p.waitForTimeout(500);

  // Test machines without the fonts of a phone draw letters about 15% wider, so a few lines break once more. Those get a little room; a phone gets none.
  const wide = await p.evaluate(() => { const c = document.createElement('canvas').getContext('2d'); c.font = '16px ' + getComputedStyle(document.body).fontFamily; return c.measureText('A whole receipt fits on the phone').width > 262; });

  // Feed: a whole post fits between the two bars.
  const posts = await p.evaluate(() => { const room = document.querySelector('nav').getBoundingClientRect().top - document.querySelector('header').getBoundingClientRect().bottom; return { room, h: [...document.querySelectorAll('#v-feed .post.sp')].map(a => Math.round(a.getBoundingClientRect().height)) }; });
  check(posts.h.length > 3 && posts.h.every(h => h <= posts.room + (wide ? 6 : 0)), `${tag}: every pet post fits between the top and bottom bars (${Math.max(...posts.h)} of ${Math.round(posts.room)} px)`);

  // Stories: a tap on the left goes back, also to the shelter before.
  const story = () => p.evaluate(() => { const f = document.getElementById('fs'); return { n: f.querySelector('.tx').firstChild.textContent, on: [...f.querySelectorAll('.bars i')].filter(i => i.style.width === '100%').length, of: f.querySelectorAll('.bars i').length }; });
  const first = await (await ev('openStory(0),0'), story()); await ev('openStory(1),0'); await p.waitForTimeout(100);
  await p.touchscreen.tap(50, 300); await p.waitForTimeout(200); const back = await story();
  check(back.n === first.n && back.on === back.of - 1, `${tag}: a tap on the left of the first picture opens the last picture of the story before`);
  await ev('closeFs(),0');

  // Every screen opened from another one has a 44 px back arrow, and the phone's own back does the same.
  for (const how of ['arrow', 'phone']) {
    await hit('#t-me'); await hit('#t-more'); await hit('#sheetIn [data-go="v-club"]');
    const a = await p.evaluate(() => { const b = document.querySelector('#v-club [data-navback]'), r = b && b.getBoundingClientRect(); return r ? [r.width, r.height] : [0, 0]; });
    if (how === 'arrow') await hit('#v-club [data-navback]'); else { await p.goBack(); await p.waitForTimeout(250); }
    check(a[0] >= 44 && a[1] >= 44 && await ev('cur()') === 'v-me', `${tag}: the Club has a back arrow, and going back with the ${how} returns to Profile`);
  }
  await hit('#t-me');

  // Profile: no cover, four numbers on one line, labels on one line.
  const top = await p.evaluate(() => { const v = document.querySelector('#v-me'); v.scrollTop = 0; const y = s => [...v.querySelectorAll(s)].map(e => Math.round(e.getBoundingClientRect().top)); const n = y('.pfst > * > b, .pfst > * b'); return { cover: !!v.querySelector('.cover'), n: Math.max(...n) - Math.min(...n) }; });
  check(!top.cover && top.n <= 2, `${tag}: the profile has no cover and its numbers share one line`);

  // The receipt shows what the fund went up by; points have no card fee; spending points never lowers the level.
  for (const pts of [false, true]) {
    const b = await ev("shOf('kc').raised"); await ev(`giveNow(${pts ? 1 : 10},'kc',undefined,'',${pts}),0`); await p.waitForTimeout(300);
    const up = Math.round((await ev("shOf('kc').raised") - b) * 420) / 100;
    const r = await p.evaluate(() => { const s = document.querySelector('#sheetIn'), b = [...s.querySelectorAll('.stkb .btn')].pop().getBoundingClientRect(); return { rows: [...s.querySelectorAll('.spl li')].map(l => +l.querySelector('.mny b').textContent.replace(/\D/g, '') / 100), seen: b.bottom <= innerHeight, over: s.scrollHeight - s.clientHeight }; });
    check(r.rows.length === (pts ? 1 : 2) && r.rows[0] === up, `${tag}: ${pts ? 'the points receipt has no card fee and' : 'the receipt'} shows the RM ${up} the shelter got (${r.rows.join(' + ')})`);
    check(r.seen && r.over <= (wide ? 40 : 0), `${tag}: the ${pts ? 'points ' : ''}receipt fits whole${wide ? ' (wide letters: may scroll one line)' : ''}, with its button in view`);
    await ev('close(),0');
  }
  await ev("S.points=620,S.earned=620,show('v-club'),0"); const l1 = await p.locator('#v-club .cllvn').innerText();
  await ev('S.earned=earned(),S.points-=600,renderClub(),0'); const l2 = await p.locator('#v-club .cllvn').innerText();
  check(l1 === l2, `${tag}: spending points does not lower the level (${l2.trim().replace(/\s+/g, ' ')})`);

  // The main button of a tall sheet is always in view.
  const lost = [];
  for (const big of [false, true]) {
    await p.evaluate(b => document.documentElement.classList.toggle('ts3', b), big);
    for (const [n, f] of [['review', "reviewDon(10,'hp','kopi','')"], ['receipt', "giveNow(10,'hp')"], ['register', 'openShelterReg()'], ['pet', "meetPet('kopi')"], ['visit', "requestVisit('kopi')"]]) {
      await ev(f + ',0'); await p.waitForTimeout(200);
      const out = await p.evaluate(() => { const s = document.querySelector('#sheetIn'), b = [...s.querySelectorAll('.btn.hot,button[type=submit]')].filter(x => x.getClientRects().length).pop(); return { b: b ? Math.round(b.getBoundingClientRect().bottom - innerHeight) : 99, w: s.scrollWidth - s.clientWidth }; });
      if (n !== 'receipt' ? out.b > 0 || out.w > 1 : out.w > 1) lost.push(`${n}${big ? ' 120%' : ''} ${JSON.stringify(out)}`);
      await ev('close(),0'); await p.waitForTimeout(80);
    }
  }
  await p.evaluate(() => document.documentElement.classList.remove('ts3'));
  check(!lost.length, `${tag}: the main button of the tall sheets is always in view, at 100% and 120%` + (lost.length ? ': ' + lost.join('; ') : ''));

  // Impact links to the partner shelters instead of repeating them.
  await ev("S.meView='impact',show('v-me'),0"); await hit('#v-me [data-gopsh]');
  check(await p.evaluate(() => { const h = document.querySelector('#v-adopt .shsec').getBoundingClientRect().top - document.querySelector('header').getBoundingClientRect().bottom; return h > -5 && h < 60; }), `${tag}: "See partner shelters" opens the list itself`);
  check(!errors.length, `${tag}: no errors in the second round` + (errors.length ? ': ' + errors.join(' | ') : ''));
  await c.close();
}

// Third round (22 December): first visit by real taps, data saved by an older version, short shelter names, donations, videos.
const FULL = /Harbour Paws|Kampung Cats|Sunny Tails|Little Whiskers|Second Chance/;
const INTRO = { en: 'AI-generated image', pt: 'imagem gerada por IA', ms: 'imej dijana AI' };
async function third(browser, base, lang) {
  const tag = `${lang}, 327 x 610`, errors = [];
  const open = async store => {
    const c = await browser.newContext({ viewport: { width: 327, height: 610 }, isMobile: true, hasTouch: true });
    await c.addInitScript(l => { if (!sessionStorage.k) { sessionStorage.k = 1; for (const k in l) localStorage.setItem(k, l[k]); } }, store || {});
    const p = await c.newPage(); p.on('pageerror', e => errors.push(String(e).slice(0, 200)));
    await p.goto(base + '/'); await p.waitForTimeout(500);
    return { c, p, tap: async s => { await p.locator(s).first().tap({ timeout: 8000 }); await p.waitForTimeout(350); }, ev: s => p.evaluate(s => { const r = window.__ev(s); return r === undefined || r instanceof Element ? null : r; }, s) };
  };
  // Names a person can see: screen-reader text and the names of the shelters' own pages are not counted.
  const names = p => p.evaluate(src => { const re = new RegExp(src), out = []; const w = document.createTreeWalker(document.querySelector('.app') || document.body, NodeFilter.SHOW_TEXT); for (let n; (n = w.nextNode());) { const e = n.parentElement; if (!re.test(n.nodeValue) || !e.getClientRects().length) continue; const b = e.getBoundingClientRect(); if (b.width > 2 && b.height > 2 && !e.closest('.sr,script,style')) out.push(n.nodeValue.trim().slice(0, 50)); } return out; }, FULL.source);

  // 1. First visit, nothing saved, only taps.
  let { c, p, tap, ev } = await open();
  await tap(`[data-oblang="${lang}"]`);
  const fits = [];
  for (let i = 0; i < 3; i++) { fits.push(await p.evaluate(() => { const e = document.querySelector('#splash'); return e.scrollHeight - e.clientHeight; })); if (i < 2) await tap('[data-ob="next"]'); }
  const wide = await p.evaluate(() => { const c = document.createElement('canvas').getContext('2d'); c.font = '16px ' + getComputedStyle(document.body).fontFamily; return c.measureText('A whole receipt fits on the phone').width > 262; });
  check(fits.every(x => x <= (wide ? 60 : 0)), `${tag}: the three welcome screens fit without scrolling (${fits})`);
  await tap('[data-ob="skip"]'); await tap('#t-match'); await tap('#no'); await tap('#yes');
  check((await ev('[...S.liked].length')) === 1, `${tag}: first visit: Pass and Like work by touch in Match`);
  await tap('#t-home'); await tap('#v-feed [data-sponsor]'); await tap('#sheetIn [data-amt="5"]');
  const rows = () => p.evaluate(() => [...document.querySelectorAll('#sheetIn .spl li')].map(l => (l.querySelector('span:not(.dot)') || l).textContent.trim().replace(/~?\d+%|RM.*$/g, '').trim()));
  const rv = await rows(); await tap('#sheetIn [data-donok]'); await passHuman(p);
  const rc = await rows(), txt = await p.locator('#sheetIn').innerText();
  check(txt.includes(THANKS[lang]) && rv.length === 2 && rv.join() === rc.join(), `${tag}: first visit: a gift from the home screen ends, after the check, in a receipt with the same two names as the review (${rc})`);
  await tap('#sheetIn [data-close], #sheetIn .x'); await p.getByText({ en: 'For judges', pt: 'Para jurados', ms: 'Untuk juri' }[lang]).first().tap(); await p.waitForTimeout(300);
  check(await p.locator('#sheetIn').isVisible() && (await p.locator('#sheetIn').innerText()).length > 200, `${tag}: first visit: "For judges" opens`);
  check(await p.evaluate(() => /interactive-widget=resizes-content/.test(document.querySelector('meta[name=viewport]').content)), `${tag}: the phone keyboard shrinks the page, so a field is not covered`);
  await ev('close(),0');

  // 2. Short names with the badge, and the shelters' own entry.
  const long = [];
  for (const v of ['v-feed', 'v-ai', 'reels', 'v-adopt', 'v-shelters', 'v-com', 'v-club', 'v-me']) { await ev(`show('${v}'),0`); await p.waitForTimeout(100); long.push(...(await names(p)).map(x => v + ': ' + x)); }
  for (const s of ["donateSheet('hp')", "donateSheet('sc','bramble')", "meetPet('kopi')", 'openSearch("")', "menuSheet('r:0')"]) { await ev(s + ',0'); await p.waitForTimeout(150); long.push(...(await names(p)).map(x => s + ': ' + x)); await ev('close(),0'); }
  /* the review and the receipt are the exception, since 2.8.3: there the full name says who gets the money */
  for (const s of ["reviewDon(10,'kc')", "giveNow(10,'kc')"]) { await ev(s + ',0'); await p.waitForTimeout(150); if (!(await names(p)).includes('Kampung Cats')) long.push(s + ': not the full name'); await ev('close(),0'); }
  check(!long.length, `${tag}: shelters show their first name and the badge everywhere, and the full name in the review and the receipt` + (long.length ? ': ' + long.slice(0, 5).join(' | ') : ''));
  await ev("show('v-shelters'),0");
  check(await p.evaluate(() => { const a = document.querySelector('#v-shelters [data-shreg]'), r = a.getBoundingClientRect(); return r.height >= 44 && r.bottom < document.querySelector('nav').getBoundingClientRect().top; }), `${tag}: "I'm a shelter" is seen at the top of Partner shelters without scrolling`);

  // 3. Videos and their menu.
  await ev("show('reels'),0"); await p.waitForTimeout(200);
  const v = await p.evaluate(() => { const r = document.querySelector('#reels .reel'), m = r.querySelector('.cmore,[data-rabout],.who .more'), side = [...r.querySelectorAll('.side button:not(.rdol):not(.cc)')]; return { side: side.length && side.every(b => { const q = b.getBoundingClientRect(); return q.right <= innerWidth && q.width >= 40 && q.height >= 44; }), menu: !!r.querySelector('.side [data-rmenu]').textContent.trim() }; });
  check(v.side && v.menu, `${tag}: every icon beside a video can be touched, and the menu has its label`);
  await ev("menuSheet('r:0'),0"); await p.waitForTimeout(200);
  const o = await p.evaluate(() => { const s = [...document.querySelectorAll('#sheetIn [data-spd]')].map(b => b.getBoundingClientRect()); return { n: s.length, same: s.every(q => Math.abs(q.width - s[0].width) < 1.5 && Math.abs(q.top - s[0].top) < 1 && q.height >= 40), t: document.querySelector('#sheetIn').innerText }; });
  check(o.n === 4 && o.same && o.t.includes(INTRO[lang]), `${tag}: the video options show 4 equal speeds and say the picture is AI-generated`);
  check(lang === 'en' || !/\b(the|with|looking for|years old|house-trained)\b/i.test(o.t), `${tag}: the video options have no English left`);
  await c.close();

  // 4. What version 2.6.6 saved on the phone opens in this one.
  const old = { v: 1, user: { n: 'Ana', h: '@ana', google: false }, email: 'ana@example.test', plan: 3, trial: null, trialUsed: false, donated: 25, donations: [{ amt: 5, sh: 'Kampung Cats Rescue', toSh: 3.25, pet: 'Nutmeg', item: '' }, { amt: 20, sh: 'Second Chance Dogs', toSh: 13.01, pet: 'Bramble', item: '' }], petRaised: { bramble: 238.01 }, itemGift: {}, shRaised: [['kc', 1843.25], ['sc', 4423.01]], liked: ['kopi', 'taro'], requested: ['clover'], interest: { clover: 1 }, points: 340, pointLog: [], pointKeys: [], certs: { first30: { d: '2026-12-10' } }, cp: {}, prefs: { species: 'any', home: 'apartment', away: 'mid', size: 'any', age: 'any', region: 'any', energy: 'any' }, myPosts: [], seen: [] };
  ({ c, p, tap, ev } = await open({ 'autmatch.lang': lang, 'autmatch.demo.v2': JSON.stringify(old), 'autmatch.mycom': JSON.stringify([{ id: 'my1797909424467', n: 'Amigos do Kopi', cat: 'For you', pet: 'clover', mine: 1, bg: 'linear-gradient(135deg,#047857,#2563EB)', m: 1, f: 0, d: 'Amigos do Kopi', topics: [{ t: 'Welcome! Say hi', posts: [] }] }]) }));
  check(!await p.locator('#splash').isVisible() && await ev('S.points') === 340 && await ev('S.liked.size||S.liked.length') === 2, `${tag}: data saved by 2.6.6 opens with its points and saved pets`);
  const dn = await ev("(()=>{const b=document.createElement('div');b.innerHTML=donHTML(false);return S.donations.map(x=>x.sh).join()})()");
  check(!/Second Chance/.test(dn) && /Sunny Tails Rescue/.test(dn), `${tag}: an old gift shows the shelter's name of today`);
  await ev("S.setPage='activity',show('v-set'),0"); const at = await p.locator('#v-set').innerText();
  check(lang === 'en' || !/Certificate earned|lessons? done|Not started/.test(at), `${tag}: the activity page has no English left`);
  await ev("show('v-com'),0");
  check(await p.evaluate(() => { const e = [...document.querySelectorAll('#v-com .comb .cbf64')].find(x => x.querySelector('text')); return !!e && getComputedStyle(e.querySelector('svg')).backgroundColor === 'rgba(0, 0, 0, 0)'; }), `${tag}: a community made by the person shows its letter on colour`);
  await c.close();
  check(!errors.length, `${tag}: no errors in the third round` + (errors.length ? ': ' + errors.join(' | ') : ''));
}

// Fourth round (22 December): the bar with six items, donating from the top of Home, messages and communities.
const MSG = { en: 'Messages', pt: 'Mensagens', ms: 'Mesej' };
async function fourth(browser, base, lang) {
  const tag = `${lang}, 327 x 610`, errors = [];
  const c = await browser.newContext({ viewport: { width: 327, height: 610 }, isMobile: true, hasTouch: true });
  await c.addInitScript(l => { if (!sessionStorage.k) { sessionStorage.k = 1; localStorage.setItem('autmatch.lang', l); } }, lang);
  const p = await c.newPage(); p.on('pageerror', e => errors.push(String(e).slice(0, 200)));
  const ev = s => p.evaluate(s => { const r = window.__ev(s); return r === undefined || r instanceof Element ? null : r; }, s);
  const hit = async s => { await p.evaluate(s => { const e = [...document.querySelectorAll(s)].find(x => x.getClientRects().length); e.scrollIntoView({ block: 'center', behavior: 'instant' }); e.click(); }, s); await p.waitForTimeout(250); };
  await p.goto(base + '/'); await p.waitForTimeout(500); await ev('enterJudge(),0'); await p.waitForTimeout(300); await ev('close(),0'); await p.waitForTimeout(500);

  for (const big of [false, true]) {
    await ev(`tsSet(${big ? 3 : 1}),0`); await ev("show('v-feed'),0"); await p.waitForTimeout(200);
    const r = await p.evaluate(() => {
      document.querySelector('#v-feed').scrollTop = 0;
      const m = document.createElement('canvas').getContext('2d'); m.font = '16px ' + getComputedStyle(document.body).fontFamily; const gap = m.measureText('A whole receipt fits on the phone').width > 262 ? -3 : 1;
      const t = [...document.querySelectorAll('nav button')].filter(b => b.getClientRects().length).map(b => ({ id: b.id, q: b.getBoundingClientRect(), w: (() => { const g = document.createRange(); g.selectNodeContents(b.querySelector('b')); return g.getBoundingClientRect(); })() }));
      const at = id => t.find(x => x.id === id).q, card = document.querySelector('.hdo');
      return { ids: t.map(x => x.id).join(), same: t.every(x => Math.abs(x.q.width - t[0].q.width) < 1 && x.q.height >= 44), cut: t.filter((x, i) => x.w.left < 1 || x.w.right > innerWidth - 1 || (i && x.w.left - t[i - 1].w.right < gap) || getComputedStyle(document.querySelector('nav b')).overflowX !== 'visible').map(x => x.id), mid: Math.abs((at('t-don').right + at('t-adopt').left) / 2 - innerWidth / 2), card: Math.round(card.getBoundingClientRect().bottom - document.querySelector('nav').getBoundingClientRect().top), low: [...card.querySelectorAll('.btn')].some(b => Math.max(b.getBoundingClientRect().height, parseFloat(getComputedStyle(b, '::after').height) || 0) < 43.5) };
    });
    check(r.ids === 't-home,t-match,t-don,t-adopt,t-more,t-me' && r.same && !r.cut.length && r.mid <= 1, `${tag}${big ? ', 120%' : ''}: the bar has 6 equal items, with Donate and Adopt in the middle and no cut label (${JSON.stringify([r.cut, r.mid])})`);
    check(r.card <= 0 && !r.low, `${tag}${big ? ', 120%' : ''}: donate and see shelters are in view on Home without scrolling (${r.card})`);
  }
  await ev('tsSet(1),0');
  const lit = {};
  for (const [v, id] of [['v-sponsor', 't-don'], ['v-shelters', 't-more'], ['reels', 't-more'], ['v-courses', 't-more'], ['v-com', 't-more'], ['v-club', 't-more'], ['v-set', 't-me']]) { await ev(`show('${v}'),0`); await p.waitForTimeout(60); const on = await p.evaluate(() => [...document.querySelectorAll('nav :is([aria-selected=true],[aria-current=true])')].filter(b => b.getClientRects().length).map(b => b.id).join()); if (on !== id) lit[v] = on; }
  check(!Object.keys(lit).length, `${tag}: each screen lights its item in the bar ` + (Object.keys(lit).length ? JSON.stringify(lit) : ''));

  // Messages: the dot counts what was not opened, and opening the list does not clear it.
  await ev("show('v-feed'),0"); const dot = () => p.evaluate(() => { const d = document.querySelector('#msgDot'); return d.hidden ? 0 : +d.textContent; });
  const d0 = await dot(); await hit('#msgBtn'); const title = await p.locator('#shT').innerText(), d1 = await dot(); await hit('#sheetIn [data-chat="0"]'); const d2 = await dot(); await ev('close(),0');
  check(title.trim() === MSG[lang] && d0 > 0 && d1 === d0 && d2 === d0 - 1, `${tag}: "${title.trim()}" keeps its dot until a chat is opened (${d0}, ${d1}, ${d2})`);

  // Communities: a post lands once, only where it was written, even after opening several.
  await ev("S.joined.delete('first'),show('v-com'),0");
  for (const id of ['first', 'walk', 'first']) { await ev(`openCommunity('${id}'),0`); await ev('close(),0'); }
  const count = () => ev("communities.map(c=>[c.id,c.topics.length,c.topics.reduce((a,t)=>a+t.posts.length,0)].join(':')).join(' ')");
  await ev("openCommunity('first'),0"); await hit('#sheetIn [data-cjoin]'); const a = (await count()).split(' ');
  for (const [s, t] of [['#r0', 'A kind reply written by the browser test'], ['#cNew', 'A new post written by the browser test']]) { await p.fill(s, t); await p.evaluate(s => document.querySelector(s).closest('form').requestSubmit(), s); await p.waitForTimeout(200); }
  const b = (await count()).split(' '), moved = b.filter((x, i) => x !== a[i]), n0 = a.find(x => x.startsWith('first:')).split(':').map(Number), n1 = b.find(x => x.startsWith('first:')).split(':').map(Number);
  check(moved.length === 1 && n1[1] === n0[1] + 1 && n1[2] === n0[2] + 1, `${tag}: a reply and a post are saved once, only in their community (${moved})`);
  await hit('#sheetIn [data-tdel]'); await hit('#sheetIn [data-cleave]');
  check(!await ev("S.joined.has('first')") && (await count()).split(' ').find(x => x.startsWith('first:')).split(':')[1] === String(n0[1]), `${tag}: the person can delete the post and leave the community`);
  check(!errors.length, `${tag}: no errors in the fourth round` + (errors.length ? ': ' + errors.join(' | ') : ''));
  await c.close();
}

// The computer version at three common sizes.
// 327 x 610 again: the Adopt card, the donation card on Home and the cities of Shelters, at three text sizes.
async function fifth(browser, base, lang) {
  const tag = `${lang}, 327 x 610`, errors = [];
  const c = await browser.newContext({ viewport: { width: 327, height: 610 }, isMobile: true, hasTouch: true });
  await c.addInitScript(l => { if (!sessionStorage.k) { sessionStorage.k = 1; localStorage.setItem('autmatch.lang', l); } }, lang);
  const p = await c.newPage(); p.on('pageerror', e => errors.push(String(e).slice(0, 200)));
  const ev = s => p.evaluate(s => { const r = window.__ev(s); return r === undefined || r instanceof Element ? null : r; }, s);
  await p.goto(base + '/'); await p.waitForTimeout(500); await ev('enterJudge(),0'); await p.waitForTimeout(300); await ev('close(),0'); await p.waitForTimeout(400);
  // The text itself has to stay inside its button. A phone's font is narrower than the one some computers fall back to, where the tags may take a second line.
  await p.evaluate(() => { window.spill = e => { const r = e.getBoundingClientRect(), w = document.createTreeWalker(e, NodeFilter.SHOW_TEXT); for (let n; (n = w.nextNode());) { if (n.parentElement.closest('.sr')) continue; const g = document.createRange(); g.selectNodeContents(n); const t = g.getBoundingClientRect(); if (t.width && (t.left < r.left - .5 || t.right > r.right + .5 || t.bottom > r.bottom + .5)) return true; } return false; }; });
  const wide = await p.evaluate(() => { const c = document.createElement('canvas').getContext('2d'); c.font = '16px ' + getComputedStyle(document.body).fontFamily; return c.measureText('A whole receipt fits on the phone').width > 262; });
  for (const [fs, pc] of [[0, 90], [1, 100], [3, 120]]) {
    await ev(`tsSet(${fs}),0`); await ev("S.adoptView='pets',renderAdopt(),show('v-adopt'),0"); await p.waitForTimeout(250);
    const r = await p.evaluate(([pc, wide]) => {
      const bad = [], tall = [], lines = l => new Set([...l].map(e => Math.round(e.getBoundingClientRect().top))).size;
      const cards = [...document.querySelectorAll('#v-adopt .pcard')];
      for (const k of cards) {
        const q = s => k.querySelector(s), n = q('.pcn').textContent.trim(), R = k.getBoundingClientRect(), a = q('.pcn').getBoundingClientRect(), b = q('.pcsh').getBoundingClientRect();
        if (b.top >= a.bottom || b.bottom <= a.top) bad.push(n + ': shelter on another line');
        if (pc <= 100 && !wide && lines(k.querySelectorAll('.pcc .chip')) !== 1) bad.push(n + ': tags on two lines');
        if (parseFloat(getComputedStyle(q('.pcc .chip')).fontSize) < 12) bad.push(n + ': tags under 12 px');
        if (lines(k.querySelectorAll('.pmain > *')) + lines(k.querySelectorAll('.psm > *')) !== 2) bad.push(n + ': more than two rows of buttons');
        for (const e of k.querySelectorAll('.pact button,.chip')) { const x = e.getBoundingClientRect(); if (x.right > R.right || x.left < R.left || spill(e)) bad.push(n + ': cut ' + e.textContent.trim()); }
        for (const e of k.querySelectorAll('.pact button')) { const g = getComputedStyle(e, '::after'); if (Math.max(e.offsetHeight, parseFloat(g.height) || 0) < 43.5 || Math.max(e.offsetWidth, parseFloat(g.width) || 0) < 43.5) bad.push(n + ': small touch area'); }
        tall.push(Math.round(R.height));
      }
      return { n: cards.length, bad: bad.slice(0, 6), max: Math.max(...tall) };
    }, [pc, wide]);
    check(r.n === 12 && !r.bad.length && (pc > 100 || r.max < 560), `${tag}, ${pc}%: all 12 Adopt cards have the shelter beside the name, one line of tags and two rows of buttons (${r.max} px${r.bad.length ? '; ' + r.bad.join('; ') : ''})`);
    await ev("show('v-feed'),0"); await p.waitForTimeout(200);
    const h = await p.evaluate(() => { const f = document.querySelector('#v-feed'); f.scrollTop = 0; const k = document.querySelector('.hdo').getBoundingClientRect(), t = [...document.querySelectorAll('#cbFab,.cbfab,[data-cbopen]')].find(e => e.getClientRects().length), q = t && t.getBoundingClientRect(), b = [...document.querySelectorAll('.hdl .btn')]; return { hit: !!q && q.left < k.right && q.top < k.bottom && q.bottom > k.top, w: b.map(e => Math.round(e.getBoundingClientRect().width)), cut: b.some(spill) }; });
    check(!h.hit && !h.cut && h.w.length === 2 && Math.abs(h.w[0] - h.w[1]) <= 1, `${tag}, ${pc}%: the donation card on Home has two equal buttons and the chat tab is off it (${h.w})`);
    await ev("renderShelters(),show('v-shelters'),0"); await p.waitForTimeout(150);
    const s = await p.evaluate(() => { const e = document.querySelector('.shcs'), r = e.getBoundingClientRect(); return { h: Math.round(r.height), out: r.right > innerWidth, sel: e.querySelector('select').offsetHeight }; });
    check(s.h < 60 && !s.out && s.sel >= 44, `${tag}, ${pc}%: the cities of Shelters take one line (${s.h} px)`);
  }
  /* The two menus: every item closes the menu over the page it opens, and going back returns to where the person was. */
  await ev('tsSet(1),0');
  const state = () => p.evaluate(() => ({ menu: !document.querySelector('#sheet').hidden && !!document.querySelector('#sheetIn [data-tst]'), sheet: !document.querySelector('#sheet').hidden, view: [...document.querySelectorAll('.view')].filter(e => !e.hidden).map(e => e.id).join() }));
  for (const [name, from, opener] of [['Profile menu', 'v-me', '[data-memenu]'], ['More menu', 'v-feed', '#t-more']]) {
    const bad = []; let n = 1, arrow = 0;
    for (let i = 0; i < n; i++) {
      await ev(`close(),S.setPage='main',show('${from}'),0`); await p.waitForTimeout(150);
      await p.evaluate(o => document.querySelector(o).click(), opener); await p.waitForTimeout(250);
      const it = await p.evaluate(i => { const l = [...document.querySelectorAll('#sheetIn button:not([data-close]):not([data-signout])')].filter(b => b.getClientRects().length); l[i].dataset.tst = 1; const t = l[i].textContent.trim().slice(0, 24); l[i].click(); return [l.length, t]; }, i);
      n = it[0]; await p.waitForTimeout(350);
      const a = await state();
      if (a.menu) { bad.push(it[1] + ': the menu stays open'); continue; }
      if (a.sheet) continue;
      if (a.view === from) bad.push(it[1] + ': nothing opened');
      const back = i % 2 ? null : await p.evaluate(v => { const b = [...document.querySelectorAll('#' + v + ' [data-setback],#' + v + ' [data-back]')].find(e => e.getClientRects().length); if (b) b.click(); return !!b; }, a.view);
      if (back) arrow++; else await p.goBack();
      await p.waitForTimeout(350);
      const z = await state(); if (z.view !== from || z.sheet) bad.push(`${it[1]}: back leads to ${z.view}`);
    }
    check(n > 2 && !bad.length, `${tag}: the ${n} items of the ${name} close it and going back returns` + (bad.length ? ': ' + bad.join('; ') : ''));
  }
  check(!errors.length, `${tag}: fifth round without errors` + (errors.length ? ': ' + errors.join(' | ') : ''));
  await c.close();
}

// The shelter account, the switch of profile, the first visit in 3 steps and the judges' tour, at the size of a small phone.
async function sixth(browser, base, lang) {
  const tag = `${lang}, shelter account`, errors = [];
  const open = async () => {
    const c = await browser.newContext({ viewport: { width: 327, height: 610 }, isMobile: true, hasTouch: true });
    await c.addInitScript(l => { if (!sessionStorage.k) { sessionStorage.k = 1; localStorage.setItem('autmatch.lang', l); } }, lang);
    const p = await c.newPage(); p.on('pageerror', e => errors.push(String(e).slice(0, 200)));
    p.ev = s => p.evaluate(s => { const r = window.__ev(s); return r === undefined || r instanceof Element ? null : r; }, s);
    p.tap = async s => { await p.locator(s).first().click(); await p.waitForTimeout(300); };
    p.fits = () => p.evaluate(() => { const root = document.getElementById('sheet').hidden ? document.querySelector('.view:not([hidden])') : document.getElementById('sheet'), bad = []; if (document.documentElement.scrollWidth > innerWidth) bad.push('page wider than the phone'); for (const e of root.querySelectorAll('.shb3 button,.shseg button,.spc *,.tourl *,.fvs *,.spst *,.spph *,.jlk a,.jgo *,.stkb button')) { const r = e.getBoundingClientRect(); if (r.width && (r.right > innerWidth + 1 || r.left < -1 || (e.matches('button,a') && e.scrollWidth > e.clientWidth + 1))) bad.push(e.textContent.trim().slice(0, 25)); } return bad; });
    await p.goto(base + '/'); await p.waitForTimeout(500); return [c, p];
  };

  // First visit: a strip on Home only, three steps, never again after that.
  let [c, p] = await open();
  await p.ev('skipToApp(),0'); await p.waitForTimeout(400);
  const seen = await p.evaluate(() => { const b = document.querySelector('.hdo .btn.hot').getBoundingClientRect(), s = document.querySelector('#v-feed .fvs').getBoundingClientRect(), nav = document.querySelector('[data-tab]').closest('nav,[role=tablist]').getBoundingClientRect(); const on = document.elementFromPoint(b.left + b.width / 2, b.top + b.height / 2); return !!on.closest('.hdo .btn.hot') && s.top >= b.bottom && s.bottom <= nav.top; });
  check(seen, `${tag}: on a first visit Home shows the donate button and, below it, the 3-step strip`);
  await p.ev("show('v-sponsor'),0"); await p.waitForTimeout(200);
  check(!await p.locator('#v-sponsor .fvs').isVisible().catch(() => false), `${tag}: the strip does not get in the way of someone who goes straight to Donate`);
  await p.ev("show('v-feed'),0"); await p.waitForTimeout(200);
  const steps = [];
  await p.tap('#v-feed .fvs [data-tour="visit"]');
  for (let i = 0; i < 3; i++) { steps.push(await p.locator('#sheet .tourl small').textContent(), ...(await p.fits())); await p.tap('#sheet .tourl button'); }
  check(steps.length === 3 && steps.every((s, i) => s.includes(String(i + 1))) && await p.locator('#sheet').isHidden() && !await p.locator('.fvs').count(), `${tag}: the 3 steps open one after the other, fit the phone and end on the page (${steps.join(' | ')})`);
  await p.reload(); await p.waitForTimeout(600); await p.ev("$('#splash').hidden||skipToApp(),0"); await p.waitForTimeout(300);
  check(!await p.locator('.fvs').count(), `${tag}: the strip does not come back on the next visit`);
  await p.ev("show('v-set'),0"); await p.waitForTimeout(200);
  check(await p.evaluate(() => { const r = document.querySelector('#v-set [data-setpg="lang"]').getBoundingClientRect(); return r.top > 0 && r.bottom < innerHeight - 80; }), `${tag}: Settings opens with the language in sight`);

  // Personal and shelter in the same login. The personal side stays as it was.
  await p.ev("S.liked.add('kopi'),0"); const me = await p.ev("[S.user.n,S.points,S.plan,S.liked.size].join()");
  await p.ev("show('v-me'),0"); await p.waitForTimeout(200); await p.tap('#v-me .acn'); await p.tap('#sheet [data-acctset="sc"]');
  check(await p.locator('#sheet').isHidden() && await p.locator('#v-me .spc').count() === 3 && !(await p.fits()).length, `${tag}: the profile switches to the example shelter with its 3 pets`);
  await p.tap('#v-me [data-spnew]'); await p.fill('#spF [name="Name"]', 'Zé'); await p.waitForTimeout(200);
  const live = await p.locator('#sheet .spst .rpt').textContent(), bad = await p.fits();
  await p.tap('#spF button.hot, #sheet .spst .btn.hot');
  const done = await p.evaluate(() => document.querySelector('#sheet .tpr').textContent), id = await p.ev('S.myPets[0].id');
  check(/\d+%/.test(live) && done.includes(live.match(/\d+%/)[0]) && !bad.length && !(await p.fits()).length, `${tag}: registering a pet shows the same risk before and after saving (${live.trim()})`);
  await p.tap('#sheet .stkb [data-close]');
  check(await p.locator('#v-me .spc').count() === 4, `${tag}: the new pet is in My pets`);
  await p.ev("S.adoptView='pets',show('v-adopt'),renderAdopt(),0"); await p.waitForTimeout(200);
  check(await p.locator('#v-adopt .pcard').count() === 13 && /Zé/.test(await p.locator('#v-adopt').textContent()), `${tag}: the new pet is in Adopt`);
  await p.reload(); await p.waitForTimeout(700);
  check(await p.ev("[S.acct,S.myPets.length,S.myPets[0].Name].join()") === 'sc,1,Zé', `${tag}: the shelter and its pet are still there after closing the app`);
  const r0 = await p.ev("AI.predictLongStay(petOf('bramble'))");
  await p.ev("spSheet('bramble'),0"); await p.waitForTimeout(300); await p.fill('#spF [name="Description"]', 'Bramble is a calm senior dog who loves naps and slow walks in the park. '.repeat(7)); await p.ev("$('#spF').requestSubmit(),0"); await p.waitForTimeout(300);
  const r1 = await p.ev("AI.predictLongStay(petOf('bramble'))"); await p.ev("close(),spSheet('bramble'),0"); await p.waitForTimeout(300); await p.tap('#sheet [data-spundo]');
  check(r1 < r0 - .05 && Math.abs(await p.ev("AI.predictLongStay(petOf('bramble'))") - r0) < 1e-9, `${tag}: a longer text lowers the risk of a listed pet and Undo brings it back (${Math.round(r0 * 100)}% to ${Math.round(r1 * 100)}%)`);
  await p.ev(`close(),spDel('${id}'),0`); await p.waitForTimeout(250); await p.tap('#sheet [data-spdelok]');
  check(await p.locator('#sheet').isHidden() && await p.ev('S.myPets.length') === 0 && await p.ev("S.adoptView='pets',show('v-adopt'),renderAdopt(),document.querySelectorAll('#v-adopt .pcard').length") === 12, `${tag}: a pet of your own can be removed`);
  await p.ev("setAcct('me'),0"); await p.waitForTimeout(200);
  check(await p.ev("[S.user.n,S.points,S.plan,S.liked.size].join()") === me, `${tag}: back in the personal profile nothing was lost`);
  await c.close();

  // Judges: start in the personal profile with the top plan, see 4 steps and end where they started.
  [c, p] = await open();
  await p.ev('enterJudge(),0'); await p.waitForTimeout(500);
  const links = await p.evaluate(() => [...document.querySelectorAll('#sheet .jlk a')].map(a => a.getAttribute('href')));
  check(await p.ev("[S.acct,S.plan].join()") === 'me,3' && await p.locator('#sheet .jgo [data-tour]').count() === 4 && !await p.locator('#toast.on').count() && !(await p.fits()).length, `${tag}: judges start in the personal profile, with the top plan and 4 steps`);
  check(links.length >= 3 && links.every(h => /^https:\/\/(youtu\.be|www\.kaggle\.com|github\.com)\/\S+$/.test(h)), `${tag}: the project links are together and none is empty (${links.length})`);
  await p.tap('#sheet .jgo [data-tour="1"]'); const wrong = [];
  for (let i = 1; i < 4; i++) { if (!(await p.locator('#sheet .tourl small').textContent()).includes(String(i))) wrong.push(i); wrong.push(...await p.fits()); await p.tap('#sheet .tourl button'); }
  check(!wrong.length && await p.locator('#sheet').isHidden() && await p.ev('S.acct') === 'sc' && await p.locator('#v-me .tcd [data-tour="end"]').isVisible(), `${tag}: step 4 is the shelter's side${wrong.length ? ': ' + wrong.join(', ') : ''}`);
  await p.tap('#v-me .tcd [data-tour="end"]');
  check(await p.ev("[S.acct,S.plan,S.tour].join()") === 'me,3,', `${tag}: the tour ends back in the personal profile`);
  await c.close();
  check(!errors.length, `${tag}: no script error` + (errors.length ? ': ' + errors.join(' | ') : ''));
}

async function desktop(browser, base, lang, w, h, dark) {
  const tag = `${lang}, computer ${w} x ${h} ${dark ? 'dark' : 'light'}`, errors = [];
  const c = await browser.newContext({ viewport: { width: w, height: h } });
  await c.addInitScript(l => { for (const k in l) localStorage.setItem(k, l[k]); }, { 'autmatch.lang': lang, 'autmatch.theme': dark ? 'dark' : 'light' });
  const p = await c.newPage(); p.on('pageerror', e => errors.push(String(e).slice(0, 200)));
  const ev = s => p.evaluate(s => { const r = window.__ev(s); return r === undefined || r instanceof Element ? null : r; }, s);
  await p.goto(base + '/'); await p.waitForTimeout(500); await ev('enterJudge(),0'); await p.waitForTimeout(300); await ev('close(),0'); await p.waitForTimeout(300);
  const bad = [];
  for (const v of SCREENS) {
    await ev(`show('${v}'),0`); await p.waitForTimeout(150);
    const r = await p.evaluate(v => { const e = document.getElementById(v); return !!e && !e.hidden && document.documentElement.scrollWidth <= innerWidth && e.scrollWidth - e.clientWidth <= 1; }, v);
    if (!r) bad.push(v);
  }
  check(!bad.length, `${tag}: ${SCREENS.length} screens open and fit the window` + (bad.length ? ': ' + bad.join() : ''));
  await ev("show('v-feed'),0"); await p.waitForTimeout(200);
  check(await p.evaluate(() => { const f = document.querySelector('#cbFab').getBoundingClientRect(), e = document.elementFromPoint(f.x + f.width / 2, f.y + f.height / 2); return f.width > 0 && !!e && !!e.closest('#cbFab'); }), `${tag}: the chat button is in view and nothing covers it`);
  await ev("show('reels'),0"); await p.waitForTimeout(300);
  const y = () => p.evaluate(() => document.querySelector('#reels').scrollTop), a = await y();
  await p.locator('.rnv [data-rnv="1"]:visible').first().click(); await p.waitForTimeout(900);
  check(await y() > a + 100, `${tag}: the arrows beside the video open the next one`);
  /* 2.7.1: what looked wrong on a computer */
  const layout = [];
  const lines = () => { window.__ln = e => { const r = document.createRange(); r.selectNodeContents(e); const t = []; for (const q of r.getClientRects()) if (q.width > 1 && !t.some(y => Math.abs(y - q.top) < 6)) t.push(q.top); return t.length; }; window.__mid = (e, box) => { const a = e.getBoundingClientRect(), b = box.getBoundingClientRect(); return Math.abs((a.left + a.right) / 2 - (b.left + b.right) / 2); }; };
  await p.evaluate(lines);
  await ev("show('v-feed'),0"); await p.waitForTimeout(250);
  layout.push(...await p.evaluate(() => {
    const bad = [], h = document.querySelector('header'), ids = ['#planBtn', '#accBtn'].map(q => document.querySelector(q).getBoundingClientRect());
    document.querySelectorAll('.hspl .hspc').forEach(k => k.querySelectorAll('small,b,.btn').forEach(e => { if (window.__ln(e) > 1) bad.push('home pet card, two lines: ' + e.textContent); }));
    if (ids[1].left < ids[0].right || ids[1].left - ids[0].right > 16 || Math.abs(ids[1].top - ids[0].top) > 1) bad.push('accessibility button apart from the others');
    if (h.scrollWidth > h.clientWidth) bad.push('header overflows');
    return bad;
  }));
  await ev("show('v-me'),0"); await p.waitForTimeout(250);
  await ev("S.personId='p:priya';show('v-person'),0"); await p.waitForTimeout(250);
  layout.push(...await p.evaluate(() => { const v = document.querySelector('#v-person'); return [...v.querySelectorAll(':scope > .btn.full')].filter(b => window.__mid(b, v) > 3).map(b => 'off centre: ' + b.textContent); }));
  await ev("show('v-com'),0"); await p.waitForTimeout(250);
  layout.push(...await p.evaluate(() => [...document.querySelectorAll('#v-com .trend > *')].filter(e => { const r = e.getBoundingClientRect(), b = document.querySelector('#v-com').getBoundingClientRect(); return r.right > b.right + 1 || r.left < b.left - 1; }).map(e => 'topic out of view: ' + e.textContent.slice(0, 30))));
  await ev('showPlans(),0'); await p.waitForTimeout(400);
  layout.push(...await p.evaluate(() => [...document.querySelectorAll('#sheet .btn')].filter(b => window.__ln(b) > 1).map(b => 'plan button in two lines: ' + b.textContent)));
  await ev('close(),0'); await p.waitForTimeout(300);
  await ev('openCommunity(communities[0].id),0'); await p.waitForTimeout(400);
  layout.push(...await p.evaluate(() => { const s = document.querySelector('#sheet'), R = s.getBoundingClientRect(); return [...s.querySelectorAll('*')].filter(e => { const r = e.getBoundingClientRect(); return r.width > 1 && !e.closest('svg,.sr') && r.right > R.right + 1; }).slice(0, 3).map(e => 'community reply out of view: ' + e.textContent.slice(0, 30)); }));
  await ev('close(),0'); await p.waitForTimeout(300);
  check(!layout.length, `${tag}: cards in one line, buttons centred, topics and replies whole` + (layout.length ? ': ' + layout.slice(0, 5).join(' / ') : ''));
  await ev("S.setPage='theme';show('v-set'),0"); await p.waitForTimeout(200);
  check(await p.evaluate(t => document.querySelector('#v-set').textContent.includes(t), { en: 'Follows your computer', pt: 'Segue o computador', ms: 'Ikut komputer anda' }[lang]), `${tag}: the automatic theme says it follows the computer`);
  await ev("show('v-feed'),0"); await p.waitForTimeout(200);
  await p.locator('#accBtn').focus(); await p.keyboard.press('Enter'); await p.waitForTimeout(400);
  const opened = await p.evaluate(() => !!document.querySelector('#sheet:not([hidden]) #qAcc'));
  await p.keyboard.press('Escape'); await p.waitForTimeout(400);
  check(opened && await p.evaluate(() => document.querySelector('#sheet').hidden && document.activeElement.id === 'accBtn'), `${tag}: the accessibility panel opens with Enter, closes with Esc and gives the focus back`);
  await p.setViewportSize({ width: 1024, height: 600 }); await p.waitForTimeout(250);
  check(await p.evaluate(() => { const a = document.querySelector('#t-me').getBoundingClientRect(), b = document.querySelector('#cbFab').getBoundingClientRect(); return b.top >= a.bottom || b.left >= a.right; }), `${tag}: in a short window the chat button does not touch the menu`);
  check(!errors.length, `${tag}: no errors` + (errors.length ? ': ' + errors.join(' | ') : ''));
  await c.close();
}

/* 2.7.1: the accessibility button in the header and the pet cards of the guide, on a small phone */
async function seventh(browser, base, lang) {
  const tag = `${lang}, 327 x 610, accessibility`, errors = [];
  const c = await browser.newContext({ viewport: { width: 327, height: 610 }, isMobile: true, hasTouch: true });
  await c.addInitScript(l => { if (!localStorage.getItem('autmatch.lang')) for (const k in l) localStorage.setItem(k, l[k]); }, { 'autmatch.lang': lang, 'autmatch.theme': 'light' });
  const p = await c.newPage(); p.on('pageerror', e => errors.push(String(e).slice(0, 200)));
  const ev = s => p.evaluate(s => { const r = window.__ev(s); return r === undefined || r instanceof Element ? null : r; }, s);
  await p.goto(base + '/'); await p.waitForTimeout(500); await ev('skipToApp(),0'); await p.waitForTimeout(400);
  const header = () => p.evaluate(() => {
    const bad = [], h = document.querySelector('header'), l = [...h.querySelectorAll('button')].filter(e => e.getClientRects().length).map(e => ({ e, n: e.id || e.className, r: e.getBoundingClientRect() })).sort((a, b) => a.r.left - b.r.left);
    if (l.length !== 7) bad.push(l.length + ' items');
    l.forEach((x, i) => { const cx = x.r.left + x.r.width / 2, cy = x.r.top + x.r.height / 2, hit = (X, Y) => { const e = document.elementFromPoint(X, Y); return !!e && e.closest('button') === x.e; }; if (![-1, 1].every(k => hit(cx, cy + 21 * k) && hit(cx + 21 * k * (x.n === 'brand' ? .9 : 1), cy))) bad.push(x.n + ' small to touch'); if (x.r.left < 0 || x.r.right > innerWidth) bad.push(x.n + ' cut'); if (i && x.r.left < l[i - 1].r.right) bad.push(x.n + ' over ' + l[i - 1].n); });
    const i = q => l.findIndex(x => x.n === q); if (i('accBtn') !== i('planBtn') + 1) bad.push('not after the crown');
    return bad;
  });
  const h1 = await header();
  await p.locator('#accBtn').click(); await p.waitForTimeout(400);
  const name = await p.evaluate(() => document.querySelector('#accBtn').getAttribute('aria-label'));
  check(name === { en: 'Accessibility', pt: 'Acessibilidade', ms: 'Kebolehcapaian' }[lang], `${tag}: the button has a name for screen readers: ${name}`);
  await p.locator('#qAcc [data-ts="1"]').click(); await p.waitForTimeout(150); await p.locator('#qAcc [data-ts="1"]').click(); await p.waitForTimeout(150);
  await p.locator('#qAcc [data-qth="dark"]').click(); await p.waitForTimeout(200);
  const other = lang === 'pt' ? 'ms' : 'pt';
  await p.locator(`#qAcc [data-qlg="${other}"]`).click(); await p.waitForTimeout(300);
  const state = () => p.evaluate(() => [window.__ev('tsGet()'), window.__ev('getTheme()'), window.__ev('I18N.lang'), document.documentElement.classList.contains('dark')].join());
  const s1 = await state(), fit = await p.evaluate(() => { const b = document.querySelector('#qAcc'); return [...b.querySelectorAll('button')].filter(e => e.scrollWidth > e.clientWidth + 1 || e.getBoundingClientRect().height < 44).map(e => e.textContent); });
  await ev('close(),0'); await p.waitForTimeout(300);
  const h2 = await header();
  check(!h1.length && !h2.length, `${tag}: six buttons and the logo fit the top at 100% and with larger text` + (h1.length || h2.length ? ': ' + h1.concat(h2).join(' / ') : ''));
  check(!fit.length, `${tag}: nothing cut in the panel with larger text` + (fit.length ? ': ' + fit.join() : ''));
  await p.reload(); await p.waitForTimeout(600);
  const s2 = await state();
  check(s1 === s2 && s1.endsWith(`dark,${other},true`) && !s1.startsWith('0'), `${tag}: text size, theme and language change and are kept: ${s2}`);
  await ev("skipToApp(),0"); await ev("S.setPage='theme';show('v-set'),0"); await p.waitForTimeout(200);
  check(await p.evaluate(() => { return document.querySelector('#v-set input[name=theme]:checked').value === 'dark'; }), `${tag}: Settings shows the same choice`);
  await ev(`I18N.set('${lang}'),0`); await p.waitForTimeout(300);
  await ev('openCommunity(communities[0].id),0'); await p.waitForTimeout(400);
  const cut = await p.evaluate(() => [...document.querySelectorAll('#sheet *')].filter(e => { const r = e.getBoundingClientRect(); return r.width > 1 && !e.closest('svg,.sr') && r.right > innerWidth + 1; }).map(e => e.textContent.slice(0, 30)));
  check(!cut.length, `${tag}: community replies are whole` + (cut.length ? ': ' + cut.slice(0, 3).join(' / ') : ''));
  await ev('close(),0'); await p.waitForTimeout(300);
  const cards = await p.evaluate(() => {
    const d = document.createElement('div'); d.className = 'cbm bot'; d.style.width = '270px'; d.innerHTML = window.__ev("pets.map(p=>petCard({p,r:AI.predictLongStay(p)})).join('')"); document.querySelector('.view:not([hidden])').prepend(d);
    return new Promise(ok => setTimeout(() => { const bad = [], l = [...d.querySelectorAll('.pc')]; if (l.length < 12) bad.push(l.length + ' pets');
      l.forEach(k => { const R = k.getBoundingClientRect(), t = k.querySelector('.rpl').textContent; if (!/^(Wait risk|Risco de espera|Risiko menunggu): \d+%$/.test(t)) bad.push(t); if (/·/.test(k.textContent)) bad.push('loose dot'); k.querySelectorAll('.rpl,.chip,.btn').forEach(e => { const r = e.getBoundingClientRect(); if (r.right > R.right + 1 || e.scrollWidth > e.clientWidth + 1) bad.push('cut: ' + e.textContent); }); });
      d.remove(); ok(bad); }, 400));
  });
  check(!cards.length, `${tag}: pet cards in the guide show the risk once, with nothing cut` + (cards.length ? ': ' + cards.slice(0, 4).join(' / ') : ''));
  check(!errors.length, `${tag}: no errors` + (errors.length ? ': ' + errors.join(' | ') : ''));
  await c.close();
}

/* 2.7.2: one currency at a time. Every screen, sheet and story is read in RM and in US$, looking for the other one. */
async function eighth(browser, base, lang) {
  const tag = `${lang}, one currency`, errors = [];
  const c = await browser.newContext({ viewport: { width: 327, height: 610 }, isMobile: true, hasTouch: true });
  await c.addInitScript(l => { if (!localStorage.getItem('autmatch.lang')) for (const k in l) localStorage.setItem(k, l[k]); }, { 'autmatch.lang': lang, 'autmatch.theme': 'light' });
  const p = await c.newPage(); p.on('pageerror', e => errors.push(String(e).slice(0, 200)));
  const ev = s => p.evaluate(s => { const r = window.__ev(s); return r === undefined || r instanceof Element ? null : r; }, s);
  await p.goto(base + '/'); await p.waitForTimeout(500); await ev('enterJudge(),0'); await p.waitForTimeout(400); await ev('close(),0'); await p.waitForTimeout(300);
  const strip = () => p.evaluate(() => {
    const bad = [], b = document.querySelector('.curb'), n = document.querySelector('.notice'), r = b.getBoundingClientRect(), l = [...n.querySelectorAll('button')].map(e => e.getBoundingClientRect());
    if (l.length !== 2 || l[0].right > l[1].left || l.some(q => q.left < 0 || q.right > innerWidth)) bad.push('strip does not fit');
    if (b.innerText.replace(/\s/g, '') !== 'RM⇄US$') bad.push('text: ' + b.innerText);
    if (!b.getAttribute('aria-label')) bad.push('no name');
    if (/US\$|RM/.test(n.innerText.replace(b.innerText, ''))) bad.push('amount left in the strip');
    const hit = (x, y) => { const e = document.elementFromPoint(x, y); return !!e && e.closest('button') === b; };
    if (!hit(r.left + 2, r.top + r.height / 2) || !hit(r.right - 2, r.top + r.height / 2) || !hit(r.left + r.width / 2, r.bottom - 2)) bad.push('covered');
    return bad;
  });
  const s1 = await strip(); await ev("document.documentElement.classList.add('ts3'),0"); const s2 = await strip(); await ev("document.documentElement.classList.remove('ts3'),0");
  check(!s1.length && !s2.length, `${tag}: the RM / US$ button fits the strip at the top, at 100% and 120%` + (s1.length || s2.length ? ': ' + s1.concat(s2).join(' / ') : ''));
  check(await ev('CUR') === 'RM', `${tag}: the app opens in RM`);
  await ev("giveNow(5,pets[0].sh,pets[0].id),close(),giveNow(2,shelters[1].id),close(),giveNow(20,pets[2].sh,pets[2].id,'vet'),close(),giveNow(1,pets[1].sh,pets[1].id,'',true),close(),0");
  const saved = await ev('JSON.stringify(S.donations.map(d=>[d.amt,d.toSh,d.sh,d.pet]))');
  const views = ['v-feed', 'v-ai', 'v-sponsor', 'v-adopt', 'reels', 'v-shelters', 'v-com', 'v-club', 'v-courses', 'v-me', 'v-chats'].map(v => [v, `show('${v}'),0`]);
  const sheets = [['donations tab', "S.adoptView='donate';show('v-adopt'),0"], ['plans tab', "S.adoptView='plans';show('v-adopt'),0"], ['settings', "S.setPage='main';show('v-set'),0"], ['activity', "S.setPage='activity';show('v-set'),0"],
    ['courses, discount', "S.plan=2;renderCourses();show('v-courses'),0"], ['plans', 'S.plan=3;showPlans(),0'], ['plan change', "open('x',subSummary(2,true)),0"], ['notifications', 'showNotifs(),0'], ['a shelter chat', 'showChat(0),0'], ['model card', 'modelCard(),0'],
    ['pet', 'meetPet(pets[0].id),0'], ['item', "itemSheet(pets[0].id,'vet'),0"], ['donate', 'donateSheet(pets[0].sh,pets[0].id),0'], ['donate to a shelter', 'donateSheet(shelters[0].id),0'], ['review', 'reviewDon(21,pets[0].sh,pets[0].id),0'], ['receipt', "giveNow(10,pets[3].sh,pets[3].id,'food'),0"], ['points receipt', "giveNow(1,pets[3].sh,pets[3].id,'',true),0"],
    ['money flow', 'moneyFlow(),0'], ['1,000 users', "moneyFlow('est'),0"], ['shelter page', 'shPage(shelters[0].id),0'], ['test a pet', "tpSheet('new'),$('#tpF').elements.Fee.value='50',tpRun(),0"], ['test a pet, wrong fee', "tpSheet('new'),$('#tpF').elements.Fee.value='99999',tpRun(),0"], ['spreadsheet', "tpSheet('csv'),$('#csvT').value=CSV_EX,csvRun(),0"], ['panel', "tpSheet('panel'),0"],
    ['points', 'redeemPoints(),0'], ['chat', "CB.open(),CB.ask('how much does sponsoring cost'),0"], ['shelter account', 'CB.close(),close(),setAcct(pets[0].sh),0'], ['shelter donations', "S.shTab='dons';rerender(),0"], ['shelter listing', 'spSheet(acctPets()[0].id),0'], ['judges', "close(),setAcct('me'),judgeSheet(),0"]];
  const left = {}, sums = [];
  for (const cur of ['RM', 'US$']) {
    if (cur === 'US$') { await ev("close(),show('v-feed'),0"); await p.waitForTimeout(350); await p.locator('.curb').click(); await p.waitForTimeout(200); }
    for (const [n, js] of views.concat(sheets)) {
      await ev(js); await p.waitForTimeout(40);
      const t = await p.evaluate(cur => {
        const other = cur === 'RM' ? /US\$|\$ ?\d|dollar|dólar/i : /\bRM\b|ringgit/i, out = [], tr = document.createTreeWalker(document.body, 4); let n;
        const seen = e => (e.getClientRects().length || e.closest('details')) && !e.closest('[hidden],.curb,.fxn');
        while ((n = tr.nextNode())) { const e = n.parentElement; if (n.data.trim() && !/SCRIPT|STYLE|TEXTAREA/.test(e.nodeName) && other.test(n.data) && seen(e)) out.push(n.data.trim().slice(0, 80)); }
        document.querySelectorAll('[aria-label],[title],[placeholder]').forEach(e => { if (seen(e)) for (const a of ['aria-label', 'title', 'placeholder']) { const s = e.getAttribute(a); if (s && other.test(s)) out.push(a + ': ' + s.slice(0, 80)); } });
        return out;
      }, cur);
      /* the judges' tour explains the switch, so it names both */
      const l = n === 'judges' ? t.filter(x => /\d/.test(x)) : t;
      if (l.length) (left[cur] = left[cur] || []).push(n + ': ' + l[0]);
      if (n === 'receipt' || n === 'points receipt') sums.push(await p.evaluate(() => [...document.querySelectorAll('#sheetIn .spl li .mny b')].map(b => +b.textContent.replace(/[^\d]/g, ''))));
      if (n === 'chat') await ev('CB.close(),0');
    }
    check(!left[cur], `${tag}: ${views.length + sheets.length} screens in ${cur} with no trace of the other currency` + (left[cur] ? ': ' + left[cur].slice(0, 5).join(' / ') : ''));
  }
  check(sums.length === 4 && sums.map(l => l.reduce((a, b) => a + b, 0)).join() === '4200,420,1000,100', `${tag}: the parts on a receipt add up to the gift in each currency, to the cent (${sums.map(l => l.join(' + ')).join(', ')})`);
  const odd = await ev("['RM','US$'].flatMap(c=>{setCur(c);return Array.from({length:60},(_,i)=>i+1).filter(a=>{const g=giftIn(cv(a));return Math.round((g.pet+g.fee)*100)!==Math.round(g.t*100)||g.fee<0||splitShow(a).reduce((x,y)=>x+y,0)!==Math.max(1,Math.round(cv(a)))}).map(a=>c+' '+a)})");
  check(!odd.length, `${tag}: the split of every gift from US$ 1 to 60 adds up in both currencies` + (odd.length ? ': ' + odd.join() : ''));
  await ev("setCur('US$'),0"); await p.reload(); await p.waitForTimeout(600); await ev('skipToApp(),0'); await p.waitForTimeout(400);
  check(await ev('CUR') === 'US$' && await p.evaluate(() => document.querySelector('.curb .on').textContent) === 'US$' && /^US\$/.test(await ev('money(5)')), `${tag}: the choice is kept after closing the app`);
  check((await ev('JSON.stringify(S.donations.map(d=>[d.amt,d.toSh,d.sh,d.pet]))')).includes(saved.slice(1, -1)), `${tag}: switching does not change donations already saved`);
  const fee = await ev("(()=>{tpSheet('new');const f=$('#tpF');f.elements.Fee.value='50';const a=tpRead(f).Fee;f.elements.Fee.value='99999';tpRun();return [a]})()");
  await p.waitForTimeout(250); fee.push(await p.evaluate(() => document.querySelector('.tperr').textContent)); await ev('close(),0');
  check(fee[0] === 210 && new RegExp({ en: 'Adoption fee \\(US\\$\\): a whole', pt: 'Taxa de adoção \\(US\\$\\): um número', ms: 'Yuran pengambilan \\(US\\$\\): nombor' }[lang]).test(fee[1]), `${tag}: a fee typed in US$ reaches the model in RM (${fee[0]}), and its error is in the app language`);
  await p.waitForTimeout(300); await p.locator('.curb').focus(); await p.keyboard.press('Enter'); await p.waitForTimeout(150);
  check(await ev('CUR') === 'RM' && await p.evaluate(() => document.activeElement.classList.contains('curb')), `${tag}: the keyboard switches it too and the focus stays`);
  check(!errors.length, `${tag}: no errors` + (errors.length ? ': ' + errors.join(' | ') : ''));
  await c.close();
}

/* 2.7.2: the middle column is full at any browser zoom (a zoomed window is a smaller window), Videos have no black bands, the lesson is large. */
async function ninth(browser, base, lang, dark, big) {
  const tag = `${lang}${dark ? ' dark' : ''}${big ? ' 120%' : ''}, computer, zoom`, errors = [];
  const c = await browser.newContext({ viewport: { width: 1360, height: 600 } });
  await c.addInitScript(l => { for (const k in l) localStorage.setItem(k, l[k]); }, { 'autmatch.lang': lang, 'autmatch.theme': dark ? 'dark' : 'light', ...(big ? { 'autmatch.a11y': '{"ts":3}' } : {}) });
  const p = await c.newPage(); p.on('pageerror', e => errors.push(String(e).slice(0, 200)));
  const ev = s => p.evaluate(s => { const r = window.__ev(s); return r === undefined || r instanceof Element ? null : r; }, s);
  await p.goto(base + '/'); await p.waitForTimeout(500); await ev('enterJudge(),0'); await p.waitForTimeout(400); await ev('close(),0');
  const V = ['v-feed', 'v-ai', 'v-sponsor', 'v-adopt', 'v-shelters', 'v-com', 'v-club', 'v-courses', 'v-me', 'v-chats', 'v-set'], gaps = [], cut = [];
  for (const [z, w, h] of [[80, 1700, 750], [90, 1511, 667], [100, 1360, 600], [110, 1236, 545], [125, 1088, 480], [150, 907, 400], [200, 680, 300]]) {
    await p.setViewportSize({ width: w, height: h }); await p.waitForTimeout(150);
    for (const v of V.concat('owners')) {
      if (v === 'owners') { await ev("show('v-ai'),0"); await p.evaluate(() => [...document.querySelectorAll('[data-aimode=owners]')].pop().click()); } else await ev(`${v === 'v-ai' ? "S.aiMode='match';" : ''}S.setPage='main';show('${v}'),0`);
      await p.waitForTimeout(90);
      const r = await p.evaluate(([v, wide]) => {
        const e = document.getElementById(v), out = { gap: '', cut: [] }, cs = getComputedStyle(e), b = e.getBoundingClientRect(), L = b.left + parseFloat(cs.paddingLeft), R = b.left + e.clientWidth - parseFloat(cs.paddingRight);
        const k = [...e.children].map(x => x.getBoundingClientRect()).filter(x => x.width > 0);
        if (wide) { const l = Math.min(...k.map(x => x.left)) - L, q = R - Math.max(...k.map(x => x.right)); if (l > 14 || q > 14) out.gap = Math.round(l) + ' / ' + Math.round(q); }
        if (document.documentElement.scrollWidth > innerWidth || e.scrollWidth > e.clientWidth + 1) out.cut.push('scrolls sideways');
        e.querySelectorAll('.btn,h2,h3,b').forEach(x => { if (!x.getClientRects().length || x.closest('.sr,svg,.hspl,.trend,.stories,.chips')) return; if (x.scrollWidth > x.clientWidth + 1 && getComputedStyle(x).overflowX !== 'visible') out.cut.push(x.textContent.trim().slice(0, 30)); const q = x.getBoundingClientRect(); if (q.right > b.right + 1) out.cut.push('out: ' + x.textContent.trim().slice(0, 30)); });
        return out;
      }, [v === 'owners' ? 'v-ai' : v, w >= 1024]);
      if (r.gap) gaps.push(`${z}% ${v} ${r.gap}`); if (r.cut.length) cut.push(`${z}% ${v} ${r.cut[0]}`);
    }
  }
  check(!gaps.length, `${tag}: ${V.length + 1} tabs fill the middle column from 80% to 125%` + (gaps.length ? ': ' + gaps.slice(0, 5).join(' / ') : ''));
  check(!cut.length, `${tag}: nothing cut and no sideways scroll from 80% to 200%` + (cut.length ? ': ' + cut.slice(0, 5).join(' / ') : ''));
  const vid = [], les = [], card = [];
  for (const [w, h] of [[1340, 594], [1024, 700], [1920, 1000]]) {
    await p.setViewportSize({ width: w, height: h }); await ev("show('v-feed'),0"); await p.waitForTimeout(200);
    card.push(...await p.evaluate(w => { const q = s => document.querySelector('.hdo ' + s).getBoundingClientRect(), a = [...document.querySelectorAll('.hdo button')].map(b => b.getBoundingClientRect()), i = q('.hdi'), n = document.querySelector('#hdoT').getBoundingClientRect(), k = document.querySelector('.hdo [class*=ris],.hdo .rpl'); const bad = []; if (a.slice(1).some(b => b.left < i.right)) bad.push(w + ' a button under the photo'); if (a.slice(-2)[0].top !== a.slice(-1)[0].top) bad.push(w + ' last two not side by side'); if (k && Math.abs((k.getBoundingClientRect().top + k.getBoundingClientRect().bottom) / 2 - (n.top + n.bottom) / 2) > 12) bad.push(w + ' risk not beside the name'); return bad; }, w));
    await ev("show('reels'),0"); await p.waitForTimeout(250);
    vid.push(...await p.evaluate(w => { const r = document.querySelector('#reels').getBoundingClientRect(), bad = []; const l = [...document.querySelectorAll('#reels .reel')]; l.forEach((x, i) => { const s = x.querySelector('.rbk'); if (!s) return bad.push(w + ' no sides ' + i); const b = s.getBoundingClientRect(), v = x.getBoundingClientRect(); if (b.left > r.left + 1 || b.right < r.right - 16 || Math.abs(b.height - v.height) > 1) bad.push(w + ' sides ' + Math.round(b.left) + '-' + Math.round(b.right)); if (!/url\(/.test(getComputedStyle(s.firstElementChild).backgroundImage)) bad.push(w + ' sides with no photo ' + i); if (v.width > 461) bad.push(w + ' video stretched'); }); if (l.length < 4) bad.push(l.length + ' videos'); return bad; }, w));
    await ev("S.plan=3,S.cp={},S.certs={},openCourse('walks'),0"); await p.waitForTimeout(300);
    for (const k of [0, 1, 2]) {
      await p.evaluate(k => document.querySelectorAll('#sheetIn .lesson')[k].click(), k); await p.waitForTimeout(120);
      les.push(...await p.evaluate(([w, k]) => { const g = s => document.querySelector(s).getBoundingClientRect(), st = g('.stage'), wr = g('#stageWrap'), t = g('#tr'), ca = document.querySelector('.capt'), bad = []; if (wr.width - st.width > 2) bad.push(`${w} lesson ${k + 1}: ${Math.round(st.width)} of ${Math.round(wr.width)} px`); if (t.bottom > innerHeight) bad.push(w + ' buttons below the window'); if (ca.scrollHeight > ca.clientHeight + 2) bad.push(w + ' caption cut'); return bad; }, [w, k]));
    }
    await p.locator('#tr').click(); await p.waitForTimeout(200);
    les.push(...await p.evaluate(w => { const r = document.querySelector('#trBox').getBoundingClientRect(); return r.height > 40 && r.bottom <= innerHeight + 1 ? [] : [w + ' transcript out of view']; }, w));
    await ev('close(),0'); await p.waitForTimeout(250);
  }
  check(!card.length, `${tag}: in the Help card the risk is beside the name and the buttons are beside the photo` + (card.length ? ': ' + card.join(' / ') : ''));
  check(!vid.length, `${tag}: Videos fill the sides with the pet’s own photo and never stretch the video` + (vid.length ? ': ' + vid.slice(0, 4).join(' / ') : ''));
  check(!les.length, `${tag}: the 3 lessons use the whole column, with the buttons and the transcript in view` + (les.length ? ': ' + les.slice(0, 4).join(' / ') : ''));
  check(!errors.length, `${tag}: no errors` + (errors.length ? ': ' + errors.join(' | ') : ''));
  await c.close();
}

/* The first screen in low and tall windows, the menu beside the chat button, and the judges' list: what it opens comes back to it. */
async function tenth(browser, base, lang, dark, big) {
  const tag = `${lang}${dark ? ' dark' : ''}${big ? ' 120%' : ''}, judges`, errors = [];
  const start = async (w, h, mobile) => {
    const c = await browser.newContext({ viewport: { width: w, height: h }, ...(mobile ? { isMobile: true, hasTouch: true, deviceScaleFactor: 2 } : {}) });
    await c.addInitScript(l => { for (const k in l) localStorage.setItem(k, l[k]); }, { 'autmatch.lang': lang, 'autmatch.theme': dark ? 'dark' : 'light', ...(big ? { 'autmatch.a11y': '{"ts":3}' } : {}) });
    const p = await c.newPage(); p.on('pageerror', e => errors.push(String(e).slice(0, 200)));
    p.ev = s => p.evaluate(s => { const r = window.__ev(s); return r === undefined || r instanceof Element ? null : r; }, s);
    await p.goto(base + '/'); await p.waitForTimeout(500); return p;
  };
  let p = await start(1350, 600, false); const ob = [], nav = [];
  for (const [w, h] of [[1350, 600], [1236, 545], [1088, 480], [1024, 600], [1366, 768], [1920, 1000]]) {
    await p.setViewportSize({ width: w, height: h });
    for (const st of [0, 1, 2, 3]) {
      await p.ev(`OB.step=${st},obDraw(),0`); await p.waitForTimeout(90);
      ob.push(...await p.evaluate(([n, st]) => { const e = document.querySelector('.obside'), R = e.getBoundingClientRect(), k = [...e.children].filter(x => x.getClientRects().length).map(x => x.getBoundingClientRect()), t = Math.min(...k.map(x => x.top)) - R.top, b = R.bottom - Math.max(...k.map(x => x.bottom)), m = document.querySelector('.obmain'); return [...(t < 16 || b < 16 ? [`${n} step ${st}: ${Math.round(t)} / ${Math.round(b)} px`] : []), ...(m.scrollWidth > m.clientWidth + 1 ? [`${n} step ${st} sideways`] : [])]; }, [w + 'x' + h, st]));
    }
  }
  check(!ob.length, `${tag}: the panel of the first screen fits whole, with room above and below` + (ob.length ? ': ' + ob.slice(0, 5).join(' / ') : ''));
  await p.ev('enterJudge(),0'); await p.waitForTimeout(300); await p.ev('close(),0');
  for (const [w, h] of [[1360, 600], [1236, 545], [1088, 480], [1366, 768], [1440, 800], [1920, 1080]]) {
    await p.setViewportSize({ width: w, height: h }); await p.waitForTimeout(150);
    nav.push(...await p.evaluate(n => { const v = document.querySelector('.app>nav'), N = v.getBoundingClientRect(), F = document.querySelector('#cbFab').getBoundingClientRect(), b = [...v.querySelectorAll('button')].filter(x => x.getClientRects().length); const bad = b.filter(x => { const q = x.getBoundingClientRect(); return q.bottom > N.bottom + 1 || q.height < 28 || (q.bottom > F.top + 1 && q.top < F.bottom - 1 && q.right > F.left + 1) || x.scrollWidth > x.clientWidth + 1; }); return [...(b.length !== 11 ? [n + ' items ' + b.length] : []), ...bad.map(x => n + ' ' + x.id)]; }, w + 'x' + h));
  }
  check(!nav.length, `${tag}: the 11 menu items fit and the chat button covers none` + (nav.length ? ': ' + nav.slice(0, 5).join(' / ') : ''));
  const rail = [];
  await p.ev("show('reels'),0");
  for (const [w, h] of [[1360, 600], [1236, 545], [1088, 480]]) {
    await p.setViewportSize({ width: w, height: h }); await p.waitForTimeout(200);
    rail.push(...await p.evaluate(n => { const R = document.querySelector('.reel'), T = Math.max(...[...document.querySelectorAll('.rtop button')].map(b => b.getBoundingClientRect().bottom)); R.scrollIntoView(); return [...R.querySelectorAll('.side button, .cap button')].filter(b => b.getClientRects().length).map(b => [b, b.getBoundingClientRect()]).filter(([, r]) => r.top < T - 1 || r.bottom > innerHeight).map(([b, r]) => `${n} ${b.getAttribute('aria-label') || b.innerText} ${Math.round(r.top)}-${Math.round(r.bottom)}`); }, `${w}x${h}`));
  }
  check(!rail.length, `${tag}: every Videos button stays in view in a low window` + (rail.length ? ': ' + rail.slice(0, 5).join(' / ') : ''));
  /* Phone view on a computer: the chat opens inside the phone frame, and its button stays off the bottom bar. */
  await p.setViewportSize({ width: 1440, height: 900 }); await p.ev("document.documentElement.classList.add('asphone'),show('v-feed'),0"); await p.waitForTimeout(700);
  const frame = await p.evaluate(async () => {
    const q = s => document.querySelector(s).getBoundingClientRect(), A = q('.app'), F = q('#cbFab'), N = q('.app>nav'); document.querySelector('#cbFab').click(); await new Promise(r => setTimeout(r, 300));
    const B = q('#cbBox'); return { fab: F.right <= A.right + 1 && F.bottom <= N.top + 1, box: B.left >= A.left - 1 && B.right <= A.right + 1 && B.top >= A.top - 1 && B.bottom <= A.bottom + 1 && B.width > 300 };
  });
  check(frame.fab && frame.box, `${tag}: in the phone view on a computer the chat opens whole inside the frame and its button covers no tab ${JSON.stringify(frame)}`);
  check(await p.evaluate(() => document.documentElement.getAttribute('translate') === 'no' && document.querySelector('meta[name=google]').content === 'notranslate'), `${tag}: the browser does not translate on top of the app's own languages`);
  await p.context().close();
  for (const [w, h, mobile] of [[1350, 600, false], [327, 610, true]]) {
    p = await start(w, h, mobile); const n = `${tag}, ${w}x${h}`, bad = [];
    const st = () => p.ev("[$('#sheet').hidden?'':openT,curView,S.acct].join('|')"), go = async q => { await p.locator(q).first().click(); await p.waitForTimeout(260); };
    await p.ev('enterJudge(),0'); await p.waitForTimeout(300); await p.ev('close(),0'); await p.waitForTimeout(200);
    await go(mobile ? '.notice [data-judges]' : '#t-judge'); await p.evaluate(() => { document.querySelector('#sheetIn').scrollTop = 40; });
    const LIST = 'For judges|v-feed|me';
    if (await st() !== LIST) bad.push('list: ' + await st());
    const ways = { x: () => go('#sheetIn [data-close]'), esc: () => p.keyboard.press('Escape'), back: () => p.goBack().catch(() => 0), button: () => go('#sheetIn .jret') };
    for (const [q, way] of [['[data-tour="1"]', 'x'], ['[data-tour="2"]', 'esc'], ['[data-tour="3"]', 'back'], ['[data-tour="1"]', 'button'], ['[data-tp]', 'x'], ['[data-tpv=csv]', 'back'], ['[data-tpv=panel]', 'button'], ['[data-mcard]', 'esc'], ['[data-setgo=shield]', 'x']]) {
      await p.locator('#sheetIn ' + q).first().scrollIntoViewIfNeeded(); await p.waitForTimeout(60); const sc = await p.evaluate(() => document.querySelector('#sheetIn').scrollTop);
      await go('#sheetIn ' + q); if ((await st()) === LIST || await p.locator('#sheetIn .jret:visible').count() !== 1) bad.push(q + ' has no way back');
      await ways[way](); await p.waitForTimeout(260);
      const now = await p.evaluate(() => document.querySelector('#sheetIn').scrollTop); if (await st() !== LIST) bad.push(`${q} ${way}: ${await st()}`); else if (Math.abs(now - sc) > 90) bad.push(`${q} ${way}: moved from ${sc} to ${now}`);
    }
    check(!bad.length, `${n}: 9 items of the list come back to it with X, Esc, Back and the button` + (bad.length ? ': ' + bad.slice(0, 4).join(' / ') : ''));
    check(await p.locator('#sheetIn .jgo .seen').count() === 3, `${n}: the 3 steps already seen have a check mark`);
    await go('#sheetIn [data-tour="3"]'); await go('#sheetIn [data-tour="next"]'); const a = await st(), pill = await p.locator('#jRet:visible').count();
    await go('.tcd [data-tour=end]'); const b = await st();
    await go('#sheetIn [data-tour="4"]'); await p.goBack().catch(() => 0); await p.waitForTimeout(300); const d = await st();
    check(/^\|v-me\|(?!me$)/.test(a) && !pill && b === LIST && d === LIST, `${n}: step 4 opens the shelter, and both ways back return to the list in the personal profile` + (b === LIST ? '' : `: ${a} ${b} ${d}`));
    await go('#sheetIn [data-tour="1"]'); await p.ev("close(),show('v-shelters'),0"); await p.waitForTimeout(260); const pl = await p.locator('#jRet:visible').count(); if (pl) await go('#jRet'); const e = await st();
    check(pl === 1 && e === 'For judges|v-shelters|me', `${n}: a page reached from the list has the button back to it` + (pl ? '' : ' (no button)'));
    await go('#sheetIn [data-tour="1"]'); await p.ev("close(),show('v-me'),0"); await p.waitForTimeout(260);
    const over = await p.evaluate(() => { const a = document.querySelector('#jRet').getBoundingClientRect(), b = document.querySelector('#v-me .acseg').getBoundingClientRect(); return a.width > 0 && a.bottom <= b.top; });
    check(over, `${n}: that button does not cover the profile switch`); await go('#jRet'); await p.ev("quiet(()=>show('v-shelters')),0");
    await go('#sheetIn [data-close]'); const f = await st(); await p.ev("meetPet(pets[2].id),0"); await p.waitForTimeout(200); const g = await p.locator('#sheetIn .jret').count(); await go('#sheetIn [data-close]'); const i = await st();
    check(f === '|v-shelters|me' && !g && i === '|v-shelters|me', `${n}: X on the list closes it, and a pet opened elsewhere closes to where it was`);
    await p.context().close();
  }
  check(!errors.length, `${tag}: no errors` + (errors.length ? ': ' + errors.join(' | ') : ''));
}

/* 2.7.5: fixes only, each one seen in 2.7.4 first */
async function thirteenth(browser, base, lang, w, h, dark, ts, as) {
  const phone = w < 1024, tag = `${lang} ${w} x ${h}${as ? ' seen as a phone' : ''}${dark ? ' dark' : ''}${ts === 3 ? ' 120%' : ''}, 2.7.5`, errors = [];
  const c = await browser.newContext({ viewport: { width: w, height: h }, ...(phone ? { isMobile: true, hasTouch: true } : {}) });
  await c.addInitScript(l => { if (!sessionStorage.t) { sessionStorage.t = 1; for (const k in l) localStorage.setItem(k, l[k]); } }, { 'autmatch.lang': lang, 'autmatch.theme': dark ? 'dark' : 'light', 'autmatch.a11y': JSON.stringify({ ts }), ...(as ? { 'autmatch.view': 'phone' } : {}) });
  const p = await c.newPage(); p.on('pageerror', e => errors.push(String(e).slice(0, 200)));
  const ev = s => p.evaluate(s => { const r = window.__ev(s); return r === undefined || r instanceof Element ? null : r; }, s);
  await p.goto(base + '/'); await p.waitForTimeout(500); await ev('skipToApp(),0'); await p.waitForTimeout(300);

  /* the lesson screen is 16:9 in any window, and on a computer it needs no scrolling */
  const les = [];
  for (const [ww, hh] of phone ? [[w, h], [740, 360]] : as ? [[w, h]] : [[w, h], [1350, 600], [1080, 480], [1024, 700], [1920, 970]]) {
    await p.setViewportSize({ width: ww, height: hh }); await p.waitForTimeout(150); await ev("S.plan=3,S.cp={},S.certs={},openCourse('walks'),0"); await p.waitForTimeout(300);
    les.push(...await p.evaluate(([ww, hh, desk]) => { const g = s => document.querySelector(s).getBoundingClientRect(), st = g('.stage'), bad = [], q = st.width / st.height; if (Math.abs(q - 16 / 9) > .03) bad.push(`${ww} x ${hh}: ${q.toFixed(2)}`);
      const ca = document.querySelector('.capt'); if (ca.scrollHeight > ca.clientHeight + 2 || g('.capt').bottom > st.bottom || g('.stage svg').bottom > g('.capt').top + 1) bad.push(`${ww} x ${hh}: caption or drawing cut`);
      if (desk) { const l = g('.crsl'), n = g('.lnote'); if (n.bottom > innerHeight || g('#pp').bottom > innerHeight) bad.push(`${ww} x ${hh}: needs scrolling`); if (l.left - st.right > 30 || l.right < g('.crs').right - 2) bad.push(`${ww} x ${hh}: empty room beside the screen`); }
      return bad; }, [ww, hh, !phone && !as]));
    await ev('close(),0'); await p.waitForTimeout(150);
  }
  await p.setViewportSize({ width: w, height: h }); await p.waitForTimeout(150);
  check(!les.length, `${tag}: the lesson screen is 16:9 in every window ${les.join('; ')}`);

  /* wording */
  const T = x => ev(`I18N.tr(${JSON.stringify(x)})`), left = [];
  for (const x of ['Request sent', 'Redeemed', 'Code:']) if ((await T(x) === x) !== (lang === 'en')) left.push(x);
  check(!left.length, `${tag}: the state after a request or a coupon follows the language ${left}`);

  /* what was given and what shelters got grow by what each receipt says; these totals show whole amounts, so one step may differ by less than 1 */
  const sums = await ev("(()=>{const box=()=>{const d=document.createElement('div');d.innerHTML=netGross(shelters.filter(s=>!s.mine).reduce((a,s)=>a+shGot(s),0));return[...d.querySelectorAll('.hst>div')].map(e=>+e.textContent.replace(/[^0-9]/g,''))},bad=[],sh=shelters.find(s=>!s.mine),d0=S.donations,r0=sh.raised;let a=box();for(const amt of[1,1,5,1,10,3,1]){const toSh=giftShare(amt,amt<=1);sh.raised+=toSh;S.donations=[{amt,sh:sh.n,toSh,pet:'',item:''},...S.donations];const b=box(),pt=giftAt(amt,amt<=1).pet;if(b[1]-a[1]!==Math.round(cv(amt))||Math.abs(b[0]-a[0]-pt)>=1)bad.push(amt+': '+(b[0]-a[0])+' / '+(b[1]-a[1]));a=b}S.donations=d0;sh.raised=r0;return bad})()");
  check(!sums.length, `${tag}: both totals grow by what the receipt says ${sums.join('; ')}`);

  /* two deleted posts, each with its own Undo */
  await ev("[99001,99002].forEach(id=>feed.unshift(Object.assign({},feed.find(p=>p.by),{id,by:'me',mine:1,t:'My post '+id}))),show('v-feed'),renderFeed(),postDel(99001),postDel(99002),0"); await p.waitForTimeout(250);
  const undo = await p.evaluate(() => [...document.querySelectorAll('#v-feed [data-pundo]')].length);
  check(undo === 2, `${tag}: deleting a second post keeps the Undo of the first (${undo})`);
  await ev("feed.splice(0,2),renderFeed(),0");

  /* the picture: no false "saved", and nothing stored goes back to the page as code */
  await ev("S.user.av=cat('#f0b44c','#c78322'),S.setPage='account',show('v-set'),0"); await p.waitForTimeout(250);
  await p.evaluate(() => { window.__s = Storage.prototype.setItem; Storage.prototype.setItem = function (k, v) { if (String(v).includes('data:image/')) throw new DOMException('full', 'QuotaExceededError'); return window.__s.call(this, k, v); }; });
  await p.setInputFiles('#accPhoto', path.join(root, 'photos', 'pet-01.jpg')); await p.waitForTimeout(700);
  const full = await ev("[!S.user.photo,S.user.av===cat('#f0b44c','#c78322'),document.querySelector('#toast').textContent.trim()===I18N.tr(NOROOM)]");
  check(full.every(Boolean), `${tag}: with the storage full, the photo is not kept and the notice says so (${full})`);
  await p.evaluate(() => { Storage.prototype.setItem = window.__s; });
  await ev('saveDemo(),0'); await p.reload(); await p.waitForTimeout(400);
  const kept = await ev("S.user.av===cat('#f0b44c','#c78322')");
  const evil = await p.evaluate(() => { const k = Object.keys(localStorage).find(k => { try { return JSON.parse(localStorage[k]).user; } catch { return false; } }), o = JSON.parse(localStorage[k]); o.user.av = '<img src=x onerror="window.__ran=1">'; o.user.avBase = o.user.av; delete o.user.photo; window.addEventListener('pagehide', () => { localStorage.setItem(k, JSON.stringify(o)); }); localStorage.setItem(k, JSON.stringify(o)); return k; });
  await p.reload(); await p.waitForTimeout(500); await ev("show('v-me'),0"); await p.waitForTimeout(250);
  check(kept && evil && !(await p.evaluate(() => window.__ran)) && !(await ev("/onerror/.test((S.user.av||'')+(S.user.avBase||''))")), `${tag}: a drawn picture is kept, and one changed in the storage never runs`);

  /* Match on a phone: no line is cut by the bottom bar */
  if (phone) {
    const cut = [];
    for (const [ww, hh] of [[w, h], [390, 844], [360, 740], [327, 610]]) { await p.setViewportSize({ width: ww, height: hh }); await p.waitForTimeout(120); await ev("show('v-ai'),document.querySelector('#v-ai').scrollTop=0"); await p.waitForTimeout(350);
      cut.push(...await p.evaluate(([ww, hh, ts]) => { const n = document.querySelector('nav').getBoundingClientRect().top, L = [...document.querySelectorAll('#v-ai .mnote .mn1')].map(e => e.getBoundingClientRect()), o = L.filter(r => r.top < n - 1 && r.bottom > n).map(() => `${ww} x ${hh} cut`); const s = document.querySelector('#v-ai .score').getBoundingClientRect(), q = document.querySelector('#v-ai .np').getBoundingClientRect(); if (q.top < s.bottom) o.push(`${ww} x ${hh} name on the ring`); if (L[0].bottom > n && !(ts === 3 && ww < 340)) o.push(`${ww} x ${hh} match out`); if (hh >= 740 && ts !== 3 && L[1].bottom > n && L[1].height < 70 && document.querySelector('#v-ai .art').offsetHeight > 225) o.push(`${ww} x ${hh} risk out`); return o; }, [ww, hh, ts])); }
    await p.setViewportSize({ width: w, height: h });
    check(!cut.length, `${tag}: in Match the first lines under the buttons are whole ${cut}`);
  }

  /* the chat as a small icon is whole; the simulated inbox is a plain box */
  if (phone || as) {
    await ev("show('v-adopt'),0"); await p.waitForTimeout(700);
    const fab = await p.evaluate(() => { const f = document.querySelector('.cbfab'), r = f.getBoundingClientRect(), b = getComputedStyle(f, '::before'), e = f.offsetParent.getBoundingClientRect(); return [f.classList.contains('tuck'), r.right <= e.right + .5, b.width === b.height && parseFloat(b.width) === 36 && parseFloat(b.left) + parseFloat(b.width) <= r.width && r.width >= 40 && r.height >= 44]; });
    check(fab.every(Boolean), `${tag}: beside the content the chat is a whole icon of 36 px (2.7.6) (${fab})`);
  }
  if (phone) {
    /* 2.7.6: the bigger icon still keeps off the words, on Home, the profile and the settings list */
    const over = [];
    for (const v of ['v-feed', 'v-set', 'v-me', 'v-adopt']) { await ev(`show('${v}'),0`); await p.waitForTimeout(800);
      const o = await p.evaluate(() => { const f = document.querySelector('.cbfab'); if (!f.classList.contains('tuck')) return ''; const q = f.getBoundingClientRect(), c = { l: q.left + 3, r: q.left + 37, t: q.top + 5, b: q.top + 39 }, els = new Set();
        for (let x = c.l; x <= c.r; x += 5) for (let y = c.t; y <= c.b; y += 5) for (const e of document.elementsFromPoint(x, y)) if (!f.contains(e)) els.add(e);
        for (const e of els) for (const t of e.childNodes) if (t.nodeType === 3 && t.data.trim()) { const g = document.createRange(); g.selectNodeContents(t); for (const b of g.getClientRects()) if (b.left < c.r && b.right > c.l && b.top < c.b && b.bottom > c.t) return t.data.trim().slice(0, 30); } return ''; });
      if (o) over.push(v + ': ' + o); }
    /* the list for judges, closed with the phone's back key (no tap), leaves the icon in the right place */
    await ev("show('v-feed'),0"); await p.waitForTimeout(800); const at = () => p.evaluate(() => document.querySelector('.cbfab').style.getPropertyValue('--cby'));
    await ev("enterJudge(),0"); await p.waitForTimeout(900); await p.goBack().catch(() => 0); await p.waitForTimeout(900); const y1 = await at(), shut = await p.evaluate(() => document.querySelector('#sheet').hidden);
    await ev("window.dispatchEvent(new Event('resize')),0"); await p.waitForTimeout(900); const y2 = await at();
    check(shut && y1 === y2, `${tag}: after the back key closes a sheet the chat icon is in its place (${y1}, ${y2})`);
    check(!over.length, `${tag}: the chat icon keeps off the words (2.7.6) ${over}`);
  }
  const inb = await p.evaluate(() => { const d = document.createElement('div'); d.className = 'inbox'; document.body.append(d); const s = getComputedStyle(d).borderTopStyle; d.remove(); return s; });
  check(inb === 'solid', `${tag}: the simulated inbox has a plain border (${inb})`);
  check(!errors.length, `${tag}: no script errors ${errors[0] || ''}`);
  await c.close();
}

/* 2.7.7: five adjustments, each one seen in 2.7.6 first */
async function fourteenth(browser, base, lang, w, h, dark, ts) {
  const phone = w < 1024, tag = `${lang} ${w} x ${h}${dark ? ' dark' : ''}${ts === 3 ? ' 120%' : ''}, 2.7.7`, errors = [];
  const c = await browser.newContext({ viewport: { width: w, height: h }, ...(phone ? { isMobile: true, hasTouch: true } : {}) });
  await c.addInitScript(l => { if (!sessionStorage.t) { sessionStorage.t = 1; for (const k in l) localStorage.setItem(k, l[k]); } }, { 'autmatch.lang': lang, 'autmatch.theme': dark ? 'dark' : 'light', 'autmatch.a11y': JSON.stringify({ ts }) });
  const p = await c.newPage(); p.setDefaultTimeout(8000); p.on('pageerror', e => errors.push(String(e).slice(0, 200)));
  const ev = s => p.evaluate(s => { const r = window.__ev(s); return r === undefined || r instanceof Element ? null : r; }, s);
  const T = x => ev(`I18N.tr(${JSON.stringify(x)})`), tap = s => phone ? p.tap(s) : p.click(s), said = () => p.locator('#live').textContent(), text = s => p.locator(s).innerText();
  await p.goto(base + '/'); await p.waitForTimeout(500); await ev('skipToApp(),0'); await p.waitForTimeout(400);

  /* 1. the first circle on Home, whole and in the language of the app */
  const st = await p.evaluate(() => { const e = [...document.querySelectorAll('#v-feed .story')][0], g = document.createRange(); g.selectNodeContents(e.querySelector('.n') || e); const r = g.getBoundingClientRect(), x2 = document.querySelectorAll('#v-feed .story')[1].getBoundingClientRect(); return { t: e.innerText.replace(/\s+/g, ' ').trim(), cut: [...e.querySelectorAll('*')].some(x => x.scrollWidth > x.clientWidth + 1 && getComputedStyle(x).overflow !== 'visible') || r.left < 4 || r.right > x2.left || r.height > parseFloat(getComputedStyle(e.querySelector('.n')).fontSize) * 1.6, r: Math.round(r.left) + ' to ' + Math.round(r.right) }; });
  check(st.t.includes({ en: 'Your story', pt: 'Sua história', ms: 'Cerita anda' }[lang]) && !/Seu story/.test(await text('#v-feed')) && !st.cut, `${tag}: the first circle on Home reads "${st.t}", whole and in one line (${st.r})`);

  /* 2. step 3 of the check is a simple sum */
  const got = [];
  for (let i = 0; i < 6; i++) {
    await ev("S.verified=0,window.__h=null,human('a donation').then(r=>{window.__h=r}),0"); await p.waitForTimeout(i ? 120 : 1500); /* the email is typed once: after that the check opens on the sum */
    if (!i) { await p.fill('#em', 'guest@example.test'); await tap('#emF button'); await p.fill('#cd', await p.locator('.inbox b').nth(1).textContent()); await tap('#cdF button'); await p.waitForTimeout(150); }
    const q = await p.evaluate(() => { const g = document.querySelector('#hq'), B = [...document.querySelectorAll('#hc [data-pick]')], s = document.querySelector('#sheetIn'), by = g && (g.getAttribute('aria-labelledby') || '').split(' ').map(i => (document.getElementById(i) || {}).textContent || '').join(' '); return { sum: document.querySelector('#hc .sum [aria-hidden]')?.textContent, read: document.querySelector('#hqQ')?.textContent, by, focus: document.activeElement && document.activeElement.id, o: B.map(b => b.textContent.trim()), names: B.every(b => !b.getAttribute('aria-label') && !b.querySelector('svg,img')), small: B.some(b => b.getBoundingClientRect().height < 44 || b.getBoundingClientRect().width < 44), svg: document.querySelectorAll('#hc svg').length, over: s.scrollHeight - s.clientHeight, all: document.querySelector('#hc').textContent }; });
    const n = (q.sum || '').match(/\d+/g) || [], ans = String(+n[0] + +n[1]); q.ok = /^\d \+ \d = \?$/.test(q.sum) && q.read.match(/\d+/g).join() === n.join() && q.by.includes(q.read) && (i || q.focus === 'hq') && q.o.length === 3 && new Set(q.o).size === 3 && q.o.includes(ans) && q.o.every(x => +x > 0) && q.names && !q.small && !q.svg && q.over <= 1;
    if (!i) {
      check(q.ok, `${tag}: step 3 is a sum with three numbers, read as one question, with nothing cut (${q.read} ${q.o})`);
      check(!/animal|haiwan|bird|dog|cat\b/i.test(q.all), `${tag}: the check no longer speaks of animals`);
      const no = q.o.find(x => x !== ans); await tap(`#hc [data-pick="${no}"]`); await p.waitForTimeout(200);
      const err = await p.locator('#hqE').textContent(); check(err === await T(`${no} is not the answer. Try again.`) && await p.locator('#hq').count() === 1 && await ev('window.__h') === null, `${tag}: a wrong answer is said and the question stays (${err})`);
    }
    got.push(q.ok); await p.waitForTimeout(i ? 700 : 0); await tap(`#hc [data-pick="${ans}"]`); await p.waitForTimeout(200);
    if (!i) check(await ev('window.__h') === true && await p.locator('#live2').textContent() === await T('Right answer.'), `${tag}: the right answer is said and the check ends`);
    await ev('close(),0');
  }
  check(got.every(Boolean), `${tag}: the sum is right in ${got.length} checks in a row`);
  const src = await (await p.request.get(base + '/index.html')).text();
  check(!/tapping the animal|Tap the (dog|cat|bird)|tocando no animal|menekan haiwan/i.test(src), `${tag}: no text in the app speaks of the old animal check`);

  /* 3. the receipt: number, date, and it opens again */
  await ev("S.donations=[],giveNow(10,'st','bramble'),0"); await p.waitForTimeout(400);
  const rc = () => p.evaluate(() => { const s = document.querySelector('#sheetIn'), b = s.querySelector('.split'), f = s.querySelector('.fund .gbn'), k = s.querySelector('.stkb').getBoundingClientRect(); return { t: s.innerText, line: s.querySelector('.rcpn')?.innerText || '', parts: [...s.querySelectorAll('.spl .mny')].map(x => x.innerText.trim()), hid: b.getAttribute('aria-hidden'), lab: b.getAttribute('aria-label'), ul: s.querySelector('.spl').getAttribute('aria-label'), w: [...b.children].map(x => x.getBoundingClientRect().width / b.getBoundingClientRect().width * 100), over: s.scrollHeight - s.clientHeight, fund: f ? f.getBoundingClientRect().bottom <= k.top + 1 && f.getBoundingClientRect().top > 0 : null }; });
  const r1 = await rc(), day = await p.evaluate(() => String(new Date().getDate())), yr = await p.evaluate(() => String(new Date().getFullYear()));
  check(/^DEMO-0001 · /.test(r1.line) && r1.line.includes(day + ' ') && r1.line.includes(yr) && /\d\d:\d\d$/.test(r1.line) && r1.t.includes(await T('Simulated receipt. No real money moved.')), `${tag}: the receipt has a sample number, date and time, and still says it is simulated (${r1.line})`);
  if (ts === 1) check(r1.over <= 1, `${tag}: the receipt fits with no scrolling (${r1.over})`);
  if (!phone) check(r1.fund === true && /RM\s985/.test(r1.t) && r1.t.includes('52%'), `${tag}: the pet's fund bar shows with no scrolling on the computer (RM 985, 52%)`);
  /* 4. the bar and the list say the same thing, once */
  const nums = r1.parts.map(x => +x.replace(/\D/g, '') / 100);
  check(r1.hid === 'true' && !r1.lab && r1.ul === await T('How this gift is split') && Math.round(nums.reduce((a, b) => a + b, 0) * 100) === 4200 && r1.w.every((x, i) => Math.abs(x - nums[i] / 42 * 100) < 2), `${tag}: a screen reader hears this gift's parts once, and the bar follows them (${r1.parts})`);
  await ev('close(),0');
  await ev("S.donations.push({amt:10,sh:'Kampung Cats Rescue',toSh:6.6,pet:'Kopi',item:''}),saveDemo(),0");
  await p.reload(); await p.waitForTimeout(500); await ev("$('#splash').hidden||skipToApp(),0"); await p.waitForTimeout(200); await ev("show('v-sponsor'),0"); await p.waitForTimeout(300);
  const lst = await p.evaluate(() => [...document.querySelectorAll('#v-sponsor [data-rcpt]')].map(b => ({ li: b.closest('li').innerText, name: b.textContent, h: b.getBoundingClientRect().height })));
  check(lst.length === 2 && lst[0].li.includes(r1.line) && lst[0].li.includes('Bramble') && lst[0].name.includes('DEMO-0001') && lst[1].li.includes(await T('Older gift, saved without number or date')) && !/DEMO|20\d\d/.test(lst[1].li) && lst.every(x => x.h >= 44), `${tag}: after a reload both gifts are listed, and the old one says it has no number or date`);
  await tap('#v-sponsor [data-rcpt="0"]'); await p.waitForTimeout(350); const r2 = await rc();
  check(r2.line === r1.line && r2.parts.join() === r1.parts.join() && r2.t.includes(await T('Your receipt')) && r2.t.includes('Bramble') && r2.hid === 'true' && (ts > 1 || r2.over <= 1), `${tag}: the receipt opens again with the same number, date and amounts`);
  await tap('#sheetIn .stkb [data-close]'); await p.waitForTimeout(250);
  check(await p.evaluate(() => document.activeElement.dataset.rcpt) === '0', `${tag}: closing the receipt goes back to its button`);
  await tap('#v-sponsor [data-rcpt="1"]'); await p.waitForTimeout(350); const r3 = await rc(), li2 = lst[1].li.match(/RM\s\d+/g).pop(); await ev('close(),0');
  check(r3.line === await T('Older gift, saved without number or date') && r3.parts[0].replace(/\s/g, ' ') === li2.replace(/\s/g, ' '), `${tag}: an old gift opens too, with the amount of the list and no made-up date`);
  await ev("S.meView='impact',show('v-me'),renderMe(),0"); await p.waitForTimeout(250);
  const led = await p.evaluate(() => [...document.querySelectorAll('#v-me .cdl.led li')].slice(0, 2).map(x => x.innerText.replace(/\s+/g, ' '))), td = await T('Today');
  check(led[0].includes(td) && led[0].includes('Bramble') && led[1].includes('Kopi') && !led[1].includes(td), `${tag}: the transfers name the pet, and only a gift of today says "${td}"`);

  /* 5. visits: one for each pet, none for a pet registered here */
  const thr = () => ev("S.threads.reduce((a,t)=>a+t.m.length,0)");
  await ev("requestVisit('nutmeg'),0"); await p.waitForTimeout(300); await p.fill('#avN', 'Ana'); await p.waitForTimeout(2200); await p.locator('#avF .stick > button').click(); await p.waitForTimeout(2600); await ev('close(),0'); await p.waitForTimeout(200);
  const m1 = await thr(), lab = await p.evaluate(() => [...document.querySelectorAll('[data-visit="nutmeg"]')].map(b => b.textContent.trim()));
  check(lab.length > 0 && new Set(lab).size === 1 && lab[0] === await T('Request sent'), `${tag}: after the request every button of that pet says so (${[...new Set(lab)]})`);
  await ev("show('v-adopt'),0"); await p.waitForTimeout(250); await p.locator('#v-adopt [data-visit="nutmeg"]').first().scrollIntoViewIfNeeded(); await p.locator('#v-adopt [data-visit="nutmeg"]').first().click(); await p.waitForTimeout(300);
  check(await said() === await T('You already asked to visit Nutmeg.') && await p.evaluate(() => document.querySelector('#sheet').hidden) && await thr() === m1, `${tag}: a second request is not sent, and the app says why`);
  await ev("(()=>{const b=petOf('bramble');S.myPets.push(Object.assign(Object.fromEntries(SP_RAW.map(k=>[k,b[k]])),{id:'my-t',Name:'Tofu',sh:'hp',ts:Date.now(),c:0}));syncMine();rerender();return 0})()"); await p.waitForTimeout(200);
  const own = []; for (const s of ["meetPet('my-t')", "shPage('hp')"]) { await ev(s + ',0'); await p.waitForTimeout(250); own.push(await p.evaluate(() => [document.querySelectorAll('[data-visit="my-t"]').length, document.querySelectorAll('#v-adopt [data-sponsor][data-pet="my-t"], #v-adopt [data-sponsor="my-t"]').length].join('/'))); await ev('close(),0'); }
  await ev("requestVisit('my-t'),0"); await p.waitForTimeout(200);
  check(own.every(x => /^0\//.test(x)) && await said() === await T('You registered this pet, so there is no visit to request.') && await thr() === m1, `${tag}: a pet registered here has no visit button and no visit can be sent (${own})`);
  check(!errors.length, `${tag}: no script errors ${errors[0] || ''}`);
  await c.close();
}

/* 2.7.9: Log out erases the demo data; letters in every avatar can be read */
async function sixteenth(browser, base, lang, w, h, dark) {
  const phone = w < 1024, tag = `${lang} ${w} x ${h}${dark ? ' dark' : ''}, 2.7.9`, errors = [];
  const c = await browser.newContext({ viewport: { width: w, height: h }, ...(phone ? { isMobile: true, hasTouch: true } : {}) });
  const keep = { 'autmatch.lang': lang, 'autmatch.theme': dark ? 'dark' : 'light', 'autmatch.cur': 'US$', 'autmatch.a11y': JSON.stringify({ ts: 1 }) };
  await c.addInitScript(l => { if (!sessionStorage.t) { sessionStorage.t = 1; for (const k in l) localStorage.setItem(k, l[k]); } }, keep);
  const p = await c.newPage(); p.setDefaultTimeout(8000); p.on('pageerror', e => errors.push(String(e).slice(0, 200)));
  const ev = s => p.evaluate(s => { const r = window.__ev(s); return r === undefined || r instanceof Element ? null : r; }, s);
  const tap = async s => { await p.locator(s).first().click(); await p.waitForTimeout(300); };
  const store = () => p.evaluate(() => Object.fromEntries(Object.keys(localStorage).filter(k => k.startsWith('autmatch.')).map(k => [k, localStorage.getItem(k)])));
  await p.goto(base + '/'); await p.waitForTimeout(500); await ev('skipToApp(),0'); await p.waitForTimeout(400); await ev('S.plan=3,S.fv=false,rerender(),0');

  /* 1. a shelter, a pet in it, a community and a gift, made with the app's own forms */
  await ev("openShelterReg(),0"); await p.waitForTimeout(300);
  if (await p.locator('#sheet [data-shstart]').count()) await tap('#sheet [data-shstart]');
  await ev("S.shApp={n:'Happy Tails Test',city:REG_CITIES[0],ct:'keeper@example.test',rsz:RSZ[0][0],logo:'',status:'verified'},saveShApp(),syncMine(),setAcct('own','',1),0"); await ev("close(),show('v-me'),0"); await p.waitForTimeout(300);
  await tap('#v-me [data-spnew]'); await p.fill('#spF [name="Name"]', 'Secretpet'); await p.waitForTimeout(150); await tap('#spF button.hot, #sheet .spst .btn.hot'); await ev('close(),0');
  await ev("setAcct('me','',1),0"); const nc = async n => { await ev("(()=>{const b=document.createElement('button');b.dataset.newcom='';document.body.append(b);b.click();b.remove()})()"); await p.waitForTimeout(250); await p.fill('#ncN', n); await p.fill('#ncD', 'Morning walks near the lake'); await ev("$('#ncF').requestSubmit(),0"); await p.waitForTimeout(350); };
  await nc('Lake Morning Walkers'); await ev("close(),giveNow(20,'sc','bramble'),0"); await p.waitForTimeout(300); await ev('close(),saveDemo(),0');
  const S0 = await store(), typed = o => ['keeper@example.test', 'Secretpet', 'Lake Morning Walkers'].filter(t => JSON.stringify(o).includes(t));
  check(typed(S0).length === 3 && !!S0['autmatch.demo.v2'], `${tag}: a shelter with a contact, its pet, a community and a gift are saved on the device`);

  /* letters in avatars: at least 4.5 to 1 */
  const low = await p.evaluate(async () => {
    const X = s => window.__ev(s), L = c => { const m = c.match(/[\d.]+/g).slice(0, 3).map(v => (v /= 255) <= .03928 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4); return .2126 * m[0] + .7152 * m[1] + .0722 * m[2]; }, R = (a, b) => (Math.max(L(a), L(b)) + .05) / (Math.min(L(a), L(b)) + .05), box = document.createElement('div'), o = []; document.body.append(box);
    const all = JSON.parse(X("JSON.stringify([...people,...shelters,...S.reqs,...S.threads].map(x=>[x.n,x.c]).concat([['someone in the comments',(cmAv+'').match(/:'(#[0-9A-Fa-f]{6})'/)[1]]]))"));
    all.forEach(([n, c]) => { box.innerHTML = '<span class="av">XY</span>'; const e = box.firstChild; e.style.background = c; const r = R(getComputedStyle(e).backgroundColor, getComputedStyle(e).color); o.push([n, c, +r.toFixed(2)]); });
    JSON.parse(X('JSON.stringify(COMBG)')).forEach((g, i) => g.match(/#[0-9a-fA-F]{6}/g).forEach(c => { box.innerHTML = '<i></i>'; box.firstChild.style.color = c; o.push(['community ' + (i + 1), c, +R(getComputedStyle(box.firstChild).color, 'rgb(255,255,255)').toFixed(2)]); }));
    box.remove(); return o;
  });
  const bad = low.filter(x => x[2] < 4.5);
  check(low.length > 18 && !bad.length, `${tag}: the ${low.length} colours behind the letters of an avatar reach 4.5 to 1${bad.length ? ': ' + bad.map(x => x.join(' ')).join(', ') : ` (lowest ${Math.min(...low.map(x => x[2]))})`}`);
  const shown = [];
  for (const go of ["show('v-feed')", "S.aiMode='owners',show('v-ai'),renderAI()", "S.comTab='people',show('v-com'),renderCom()", "show('reels')", "show('v-me')", "S.personId='p:mei',show('v-person'),renderPerson()"]) {
    await ev(go + ',0').catch(() => 0); await p.waitForTimeout(250);
    shown.push(...await p.evaluate(() => { const L = c => { const m = c.match(/[\d.]+/g).slice(0, 3).map(v => (v /= 255) <= .03928 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4); return .2126 * m[0] + .7152 * m[1] + .0722 * m[2]; }; return [...document.querySelectorAll('.av')].filter(e => e.getClientRects().length && !e.querySelector('svg,img') && e.textContent.trim()).map(e => { const s = getComputedStyle(e), a = L(s.backgroundColor), b = L(s.color); return [e.textContent.trim(), +((Math.max(a, b) + .05) / (Math.min(a, b) + .05)).toFixed(2)]; }); }));
  }
  check(shown.some(x => x[0] === 'ML') && shown.every(x => x[1] >= 4.5), `${tag}: every letter avatar on the screens reaches 4.5 to 1 (${[...new Set(shown.map(x => x.join(' ')))].join(', ')})`);

  /* 2. Log out: warns first, Cancel changes nothing, then everything typed is gone */
  await ev("S.personId=null,show('v-me'),meMenu(),0"); await p.waitForTimeout(300); await tap('#sheet [data-signout]');
  const ask = await p.evaluate(() => { const s = document.querySelector('#sheet'); return s.hidden ? '' : s.innerText; });
  const W = { en: [/Log out\?/, /erases everything this demo saved on this device/, /Language, theme, currency and accessibility settings stay/], pt: [/Sair\?/, /apaga tudo o que esta demonstração salvou neste aparelho/, /Idioma, tema, moeda e acessibilidade continuam/], ms: [/Log keluar\?/, /memadamkan semua yang disimpan oleh demo ini pada peranti ini/, /Tetapan bahasa, tema, mata wang dan kebolehcapaian kekal/] }[lang];
  const fits = await p.evaluate(() => { const s = document.querySelector('#sheetIn'); return s.scrollWidth <= s.clientWidth + 1 && [...s.querySelectorAll('button')].every(b => { const r = b.getBoundingClientRect(); return r.left >= 0 && r.right <= innerWidth && r.bottom <= innerHeight && r.height >= 40; }); });
  check(W.every(r => r.test(ask)) && fits, `${tag}: Log out warns first that the demo data will be erased, whole on the screen (${ask.replace(/\s+/g, ' ').slice(0, 400)})`);
  if (ask && await p.locator('#sheet [data-signout="go"]').count()) {
    await tap('#sheet .btn.alt[data-close]'); const S1 = await store();
    check(typed(S1).length === 3 && await ev('S.entered') && await p.locator('#splash').isHidden(), `${tag}: Cancel keeps everything and stays in the app`);
    await ev('meMenu(),0'); await p.waitForTimeout(250); await tap('#sheet [data-signout]');
    /* nothing that was still open in memory is written again while the page goes */
    const race = await p.evaluate(() => { const X = window.__ev; document.querySelector('#sheet [data-signout="go"]').click(); X('saveMine(),saveAcct(),saveShApp(),saveDemo(),0'); return JSON.stringify(Object.entries(localStorage)); });
    check(!typed(race).length, `${tag}: after Log out the app has nothing left in memory to save again${typed(race).length ? ': ' + typed(race) : ''}`);
    await p.waitForLoadState('load'); await p.waitForTimeout(900);
  }
  const S2 = await store(); check(await p.locator('#splash').isVisible() && !typed(S2).length && !S2['autmatch.demo.v2'], `${tag}: Log out goes to the welcome screen and erases the shelter, its contact, the pet, the community and the gift${typed(S2).length ? ': still there: ' + typed(S2) : ''}`);
  await p.reload(); await p.waitForTimeout(700); const S3 = await store();
  const same = Object.keys(keep).every(k => S3[k] === keep[k]), look = await p.evaluate(() => [document.documentElement.lang.slice(0, 2), document.documentElement.classList.contains('dark')].join());
  check(!typed(S3).length && await p.locator('#splash').isVisible() && same && look === `${lang},${dark}`, `${tag}: after a reload it is all still gone, and language, theme, currency and accessibility stayed (${Object.keys(S3)}; ${look})`);
  await ev('skipToApp(),0'); await p.waitForTimeout(400); const left = await ev("[S.shApp?1:0,S.myPets.length,communities.filter(c=>c.mine).length,S.donations.length,shelters.filter(s=>s.mine).length,S.acct,CUR].join()");
  check(left === '0,0,0,0,0,me,US$' && !typed(await store()).length, `${tag}: the next person starts with an empty demo (${left})`);

  /* a community saved by an older version keeps its place in the palette */
  await p.evaluate(() => localStorage.setItem('autmatch.mycom', JSON.stringify([{ id: 'my1766400000000', n: 'Older group', d: 'Saved before', bg: 'linear-gradient(135deg,#ff6b5b,#ffc23d)', topics: [] }]))); await p.reload(); await p.waitForTimeout(700);
  check(await ev("communities.find(c=>c.mine).bg===COMBG[1]"), `${tag}: a community saved before keeps its own colour, now darker`);
  check(!errors.length, `${tag}: no script errors ${errors.slice(0, 2)}`); await c.close();
}

/* 2.7.8: three fixes for screen readers and voice control, each one seen in 2.7.7 first. Nothing changes on the screen. */
async function fifteenth(browser, base, lang, w, h, dark) {
  const phone = w < 1024, tag = `${lang} ${w} x ${h}${dark ? ' dark' : ''}, 2.7.8`, errors = [];
  const c = await browser.newContext({ viewport: { width: w, height: h }, ...(phone ? { isMobile: true, hasTouch: true } : {}) });
  await c.addInitScript(l => { if (!sessionStorage.t) { sessionStorage.t = 1; for (const k in l) localStorage.setItem(k, l[k]); } }, { 'autmatch.lang': lang, 'autmatch.theme': dark ? 'dark' : 'light' });
  const p = await c.newPage(); p.setDefaultTimeout(8000); p.on('pageerror', e => errors.push(String(e).slice(0, 200)));
  const ev = s => p.evaluate(s => { const r = window.__ev(s); return r === undefined || r instanceof Element ? null : r; }, s);
  const tap = s => phone ? p.tap(s) : p.click(s);
  await p.goto(base + '/'); await p.waitForTimeout(500); await ev('skipToApp(),0'); await p.waitForTimeout(400);

  /* 1. the name of a button starts with the words on it */
  const risk = { en: /^Wait risk: (\d+)% chance of waiting 100\+ days for a home: (high|medium|low) risk\. The average pet has \d+%\.$/, pt: /^Risco de espera: (\d+)% de chance de esperar 100\+ dias por um lar: risco (alto|médio|baixo)\. A média dos pets é \d+%\.$/, ms: /^Risiko menunggu: (\d+)% kemungkinan menunggu 100\+ hari untuk rumah: risiko (tinggi|sederhana|rendah)\. Purata haiwan ialah \d+%\.$/ }[lang];
  const seen = [];
  for (const v of ['v-feed', 'v-ai', 'v-adopt', 'tpSheet']) {
    await ev(v === 'tpSheet' ? "tpSheet('panel'),0" : `show('${v}'),0`); await p.waitForTimeout(500);
    seen.push(...await p.evaluate(() => [...document.querySelectorAll('.rpl')].filter(b => b.getClientRects().length).map(b => [b.innerText.trim(), b.getAttribute('aria-label')])));
  }
  await ev('close(),0'); const off = seen.filter(([t, n]) => !n.startsWith(t) || !risk.test(n));
  check(seen.length > 12 && !off.length && new Set(seen.map(x => x[1].match(risk)?.[2])).size === 3, `${tag}: ${seen.length} wait risk buttons are named with the words on them${off.length ? ': ' + JSON.stringify(off[0]) : ''}`);
  const cur = () => p.evaluate(() => { const b = document.querySelector('.curb'); return [[...b.querySelectorAll('span')].map(x => x.textContent).join(' '), b.getAttribute('aria-label')]; });
  const c1 = await cur(); await p.locator('.curb').click(); await p.waitForTimeout(200); const c2 = await cur(); await p.locator('.curb').click(); await p.waitForTimeout(200);
  const say = { en: ['amounts in RM. Switch to US$', 'amounts in US$. Switch to RM'], pt: ['valores em RM. Mudar para US$', 'valores em US$. Mudar para RM'], ms: ['jumlah dalam RM. Tukar ke US$', 'jumlah dalam US$. Tukar ke RM'] }[lang];
  check([c1, c2].every((x, i) => x[1] === `${x[0]}: ${say[i]}`), `${tag}: the currency button is named with the words on it, in both states (${c1[1]} / ${c2[1]})`);
  const msg = () => p.evaluate(() => { const d = document.querySelector('#msgDot'); return [d.hidden ? '' : d.textContent, document.querySelector('#msgBtn').getAttribute('aria-label')]; });
  const m1 = await msg(); await ev('S.threads.forEach((t,i)=>t.unread=!i),S.reqs.length=0,updDot(),0'); await p.waitForTimeout(150); const one = await msg();
  await ev('S.threads.forEach(t=>t.unread=false),S.reqs.length=0,updDot(),0'); await p.waitForTimeout(150); const m2 = await msg();
  const M = { en: ['Messages', 'new'], pt: ['Mensagens', 'novas'], ms: ['Mesej', 'baharu'] }[lang];
  check(+m1[0] > 0 && m1[1] === `${M[0]}: ${m1[0]} ${M[1]}` && one[1] === `${M[0]}: 1 ${lang === 'pt' ? 'nova' : M[1]}` && !m2[0] && m2[1] === M[0], `${tag}: Messages says how many are new, and only its name when none is (${m1[1]} / ${one[1]} / ${m2[1]})`);

  /* 2. the Club title comes right after the page title */
  await ev("show('v-club'),0"); await p.waitForTimeout(300);
  const H = await p.evaluate(() => [...document.querySelectorAll('#v-club h1,#v-club h2,#v-club h3')].map(x => x.tagName + ' ' + x.innerText.split('\n')[0]));
  check(H.length > 1 && /^H1/.test(H[0]) && /^H2/.test(H[1]), `${tag}: in the Club no title level is skipped (${H.slice(0, 2)})`);

  /* 3. stories, highlights and saved pets are read as buttons */
  await ev("S.liked.add('bramble'),S.savedReels.add(0),0"); const B = [];
  for (const [s, q] of [["show('v-feed')", '#v-feed .stories'], ["S.meView='saved',show('v-me'),renderMe()", '#v-me .hl'], ['0', '#v-me .pgrid3'], ["S.personId=shelters[0].id,show('v-person'),renderPerson()", '#v-person .hlrow']]) {
    await ev(s + ',0'); await p.waitForTimeout(250);
    B.push(...await p.evaluate(q => [...document.querySelectorAll(q)].map(g => [q, g.getAttribute('role') === 'group' && !!g.getAttribute('aria-label'), g.children.length, [...g.children].every(b => b.tagName === 'BUTTON' && !b.hasAttribute('role'))]), q));
  }
  check(new Set(B.map(x => x[0])).size === 4 && B.every(x => x[1] && x[2] && x[3]) && !await p.locator('button[role=listitem]').count(), `${tag}: stories, highlights and saved pets are buttons in a named group (${B.map(x => x[2])})`);
  const s0 = p.locator('#v-feed .story').nth(1); await ev("show('v-feed'),0"); await p.waitForTimeout(250); await s0.focus(); await p.keyboard.press('Enter'); await p.waitForTimeout(400);
  check(await p.locator('#fs').isVisible(), `${tag}: Enter opens a story`);
  check(!errors.length, `${tag}: no script errors ${errors.slice(0, 2)}`); await c.close();
}

/* 2.7.4: fixes only, each one seen in 2.7.3 first */
async function twelfth(browser, base, lang, w, h, dark, ts, as) {
  const phone = w < 1024, tag = `${lang} ${w}${as ? ' seen as a phone' : ''}${dark ? ' dark' : ''}${ts === 3 ? ' 120%' : ''}, 2.7.4`, errors = [];
  const c = await browser.newContext({ viewport: { width: w, height: h }, ...(phone ? { isMobile: true, hasTouch: true } : {}) });
  await c.addInitScript(l => { if (!sessionStorage.t) { sessionStorage.t = 1; for (const k in l) localStorage.setItem(k, l[k]); } }, { 'autmatch.lang': lang, 'autmatch.theme': dark ? 'dark' : 'light', 'autmatch.a11y': JSON.stringify({ ts }), ...(as ? { 'autmatch.view': 'phone' } : {}) });
  const p = await c.newPage(); p.on('pageerror', e => errors.push(String(e).slice(0, 200)));
  const ev = s => p.evaluate(s => { const r = window.__ev(s); return r === undefined || r instanceof Element ? null : r; }, s);
  await p.goto(base + '/'); await p.waitForTimeout(500); await ev('skipToApp(),0'); await p.waitForTimeout(300); await ev('S.plan=3,S.fv=false,rerender(),0');

  /* shelter panel: the 3 tabs and the money fit */
  await ev("tpSheet('panel'),0"); await p.waitForTimeout(300);
  const tb = await p.evaluate(() => { const B = document.querySelector('#sheetIn').getBoundingClientRect(), rg = e => { const g = document.createRange(); g.selectNodeContents(e); return g.getBoundingClientRect(); };
    const seg = [...document.querySelectorAll('#sheet .segw button')].map(b => { const r = b.getBoundingClientRect(), t = rg(b); return r.left >= B.left && r.right <= B.right && t.left >= r.left + 6 && t.right <= r.right - 6; });
    const rows = [...document.querySelectorAll('#sheet .rpl')].filter(e => { const q = e.getBoundingClientRect(); return [...e.closest('.tpl,tr,li,.row,div').parentElement.querySelectorAll('b,strong')].some(m => { if (e.contains(m) || !/RM|\$/.test(m.textContent)) return false; const z = m.getBoundingClientRect(); return z.left < q.right - 1 && z.right > q.left + 1 && z.top < q.bottom - 1 && z.bottom > q.top + 1; }); }).length;
    return { seg, rows }; });
  check(tb.seg.length === 3 && tb.seg.every(Boolean) && !tb.rows, `${tag}: the panel shows its 3 tabs whole and the wait risk never covers the money ${JSON.stringify(tb)}`);
  await ev('close(),0');

  /* listing: the title bar stays on top of the AI badge */
  await ev('meetPet(pets[0].id),0'); await p.waitForTimeout(400);
  const cov = await p.evaluate(() => { const s = document.querySelector('#sheetIn'), o = []; for (let y = 0; y <= 400; y += 10) { s.scrollTop = y; const x = s.querySelector('.sh [data-close]') || s.querySelector('.sh button:last-child'), r = x.getBoundingClientRect(); for (const [a, b] of [[.5, .5], [.2, .5], [.8, .5]]) { const e = document.elementFromPoint(r.left + r.width * a, r.top + r.height * b); if (!x.contains(e)) o.push(y); } const g = s.querySelector('.genb'); if (g) { const q = g.getBoundingClientRect(), k = document.elementFromPoint(q.left + q.width / 2, q.top + q.height / 2), H = s.querySelector('.sh').getBoundingClientRect(); if (q.top + q.height / 2 < H.bottom - 1 && q.top + q.height / 2 > H.top && g.contains(k)) o.push('badge ' + y); } } return o; });
  check(!cov.length, `${tag}: the AI badge never covers the close button or the title ${cov.slice(0, 4)}`);
  await ev('close(),0');

  /* a test that becomes a listing says why the risk moves */
  await ev("S.tp=Object.assign({},TP_DEF),spSheet(null,S.tp),0"); await p.waitForTimeout(350);
  const why = await p.evaluate(() => (document.querySelector('#spWhy') || {}).innerText || ''), nums = await ev("[Math.round(AI.predictLongStay(S.tp)*100),Math.round(AI.predictLongStay(spPet(S.tp))*100)]");
  check(nums[0] === nums[1] ? !why : why.includes(nums[0] + '%') && why.includes(nums[1] + '%') && (lang === 'en') === /The test used/.test(why), `${tag}: the form explains why the risk goes from ${nums[0]}% to ${nums[1]}% (${why})`);
  await ev('close(),0'); await ev('spSheet(null),0'); await p.waitForTimeout(150);
  check(!(await p.locator('#spWhy').count()), `${tag}: a listing that did not come from a test has no such note`); await ev('close(),0');

  /* same percent in both currencies; the CSV total is the sum of the rows */
  const pcs = async () => { const o = []; for (const v of ['v-sponsor', 'v-shelters']) { await ev(`show('${v}'),0`); await p.waitForTimeout(150); o.push(...await p.evaluate(v => [...document.querySelectorAll('#' + v + ' .gbp')].map(e => e.textContent), v)); } o.push(...await ev("pets.slice(0,8).map(p=>fundHTML(p)+itemsHTML(p)).join('').match(/gbp\">\\d+%/g)")); return o.map(x => x.replace(/^.*>/, '')); };
  await ev("S.donations=pets.slice(0,8).flatMap(p=>[1,2,3,4,5,6].map(i=>({pet:p.Name,sh:shOf(p.sh).n,amt:9/4.2*i,toSh:9/4.2*i*.6}))),0"); /* gifts whose US$ parts round away from the saved value */
  const m0 = await ev('inUS()?0:1'); const rm = await pcs(); await p.evaluate(() => { const b = [...document.querySelectorAll('[data-cur]')].find(e => e.getClientRects().length); b.click(); }); await p.waitForTimeout(300); const isUs = await ev('inUS()'), us = await pcs();
  await p.evaluate(() => { const b = [...document.querySelectorAll('[data-cur]')].find(e => e.getClientRects().length); b.click(); }); await p.waitForTimeout(200);
  check(isUs && m0 && rm.length > 20 && rm.join() === us.join(), `${tag}: each bar shows the same percent in RM and in US$ (${rm.length} bars)` + (rm.join() === us.join() ? '' : ` ${rm} / ${us}`));

  await ev("tpSheet('csv'),0"); await p.waitForTimeout(200); await p.evaluate(() => document.querySelector('#sheet [data-csvex]').click()); await p.waitForTimeout(400);
  const csv = await p.evaluate(() => { const n = t => +(t.match(/\d[\d.,]*/) || ['0'])[0].replace(/[.,]/g, ''), li = [...document.querySelectorAll('#csvOut .csvl li')].map(l => n(l.querySelector('.cdf > div:nth-child(2)').innerText)), all = document.querySelector('#csvOut .tpr').innerText.split(/\n/).map(n); return { li, sum: li.reduce((a, b) => a + b, 0), all }; });
  check(csv.li.length > 1 && csv.all.includes(csv.sum), `${tag}: the CSV total is the sum of the goals in the list (${csv.li} = ${csv.sum})`); await ev('close(),0');

  /* one of something, own post, tab title, short notices */
  const T = x => ev(`I18N.tr(${JSON.stringify(x)})`);
  const ones = [await ev("plu(1,'point')+plu(2,'point')+plu(0,'pet')"), await T('You earned 1 point in all. Spending points never lowers your level.'), await T('1 point to go'), await T('Like, 1 like')];
  const want = { en: ['You earned 1 point in all. Spending points never lowers your level.', '1 point to go', 'Like, 1 like'], pt: ['Você já ganhou 1 ponto no total. Usar pontos não baixa seu nível.', 'Falta 1 ponto', 'Curtir, 1 curtida'], ms: ['Anda telah mengumpul 1 mata semuanya. Menggunakan mata tidak menurunkan tahap anda.', 'Lagi 1 mata', 'Suka, 1 suka'] }[lang];
  check(ones[0] === '1 point2 points0 pets' && ones.slice(1).join() === want.join(), `${tag}: "1 point", "1 pet" and "1 like" read right (${ones.join(' | ')})`);
  const notes = ['Turned on', 'Turned off', 'Match updated', 'Coupon unlocked', 'Hidden words on', 'Hidden words off', 'No stories right now.', 'Notification setting saved (demo)', 'Please add your name.', 'Please enter your name.', 'Recording deleted.', 'That code does not match.', 'Type at least 2 letters.', 'You left the channel', 'Stronger text and borders', 'Open your profile'], left = [];
  for (const n of notes) if ((await T(n) === n) !== (lang === 'en')) left.push(n);
  check(!left.length, `${tag}: short notices follow the language ${left}`);
  const ti = await p.title(); check({ en: /finds the pets/, pt: /encontra os pets/, ms: /mencari haiwan/ }[lang].test(ti), `${tag}: the browser tab title follows the language (${ti})`);
  await ev("feed.unshift(Object.assign({},feed.find(p=>p.by),{id:99001,by:'me',mine:1,t:'My own post'})),show('v-feed'),renderFeed(),0"); await p.waitForTimeout(250);
  const own = await p.evaluate(() => { const c = [...document.querySelectorAll('#v-feed .post')].find(e => /My own post/.test(e.textContent)); return c ? [...c.querySelectorAll('button')].map(b => b.getAttribute('aria-label')).filter(Boolean)[0] : null; });
  check(own === { en: 'Open your profile', pt: 'Abrir seu perfil', ms: 'Buka profil anda' }[lang], `${tag}: the picture on your own post is named for what it opens (${own})`);

  /* menu: only real tabs are tabs; the notice leaves the top buttons free */
  const nav = await p.evaluate(() => { const l = document.querySelector('nav [role=tablist]'), own = (l && l.getAttribute('aria-owns') || '').split(' '), tabs = [...document.querySelectorAll('nav [role=tab]')].map(b => b.id); return { ok: own.join() === tabs.join() && own.every(i => document.getElementById(i)), not: ['t-more', 't-judge'].every(i => !document.getElementById(i).hasAttribute('role') && !document.getElementById(i).hasAttribute('aria-selected')) }; });
  check(nav.ok && nav.not, `${tag}: More and For judges are buttons, and the tab list holds only the tabs`);
  await ev("feed.shift(),S.fv=true,S.plan=0,show('v-feed'),rerender(),document.querySelector('#v-feed').scrollTop=0"); await p.waitForTimeout(250); await ev("toast('Match updated'),0"); await p.waitForTimeout(350);
  const tt = await p.evaluate(() => { const t = document.querySelector('#toast').getBoundingClientRect(), o = [...document.querySelectorAll('header button, .notice button')].filter(b => { const r = b.getBoundingClientRect(); return r.width && r.left < t.right && r.right > t.left && r.top < t.bottom && r.bottom > t.top; }); return o.length; });
  check(!tt, `${tag}: a notice never covers the buttons at the top`);

  /* accessibility page */
  await ev("S.setPage='a11y',show('v-set'),renderSet(),0"); await p.waitForTimeout(250);
  const swc = await p.evaluate(() => { const l = c => { const m = c.match(/[\d.]+/g).slice(0, 3).map(v => (v /= 255) <= .03928 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4); return .2126 * m[0] + .7152 * m[1] + .0722 * m[2]; }, bg = e => { while (e) { const c = getComputedStyle(e).backgroundColor; if (!/, 0\)|transparent/.test(c)) return c; e = e.parentElement; } return 'rgb(255,255,255)'; }; return [...document.querySelectorAll('#v-set .sw')].map(s => { const a = l(getComputedStyle(s).backgroundColor), b = l(bg(s.parentElement)); return (Math.max(a, b) + .05) / (Math.min(a, b) + .05); }); });
  check(!dark || (swc.length > 2 && Math.min(...swc) >= 3), `${tag}: the switches stand out in the dark theme (${swc.map(x => x.toFixed(1))})`);
  /* the "For judges" button has its own strip: nothing of the page runs behind it */
  const under = [];
  for (const [n, go] of [['how the AI works', "S.setPage='ai',show('v-set'),renderSet(),0"], ['shelters', "show('v-shelters'),0"], ['feed', "show('v-feed'),0"], ['profile', "show('v-me'),0"], ['videos', "show('reels'),0"]]) {
    await ev(`setJB({on:0,view:'v-feed',y:0,acct:'me'}),${go}`); await p.waitForTimeout(200);
    for (const y of [0, 140, 300, 620]) { const r = await p.evaluate(y => { const v = [...document.querySelectorAll('main .view')].find(e => e.getClientRects().length), b = document.querySelector('#jRet'), q = b.getBoundingClientRect(), M = document.querySelector('main').getBoundingClientRect(); v.scrollTop = y; if (!q.width) return 'no button'; const o = []; for (let x = M.left + 4; x < M.right - 4; x += 12) for (const Y of [M.top + 2, q.top + 4, q.bottom - 4, q.bottom + 3]) { const e = document.elementFromPoint(x, Y); if (e && v.contains(e)) o.push(e.tagName); }
        const h = v.querySelector('h1,h2,.acseg,.rtop'); if (!y && h && h.getClientRects().length && h.getBoundingClientRect().top < q.bottom) o.push('title'); return o.length ? o.length + ' ' + o[0] : ''; }, y); if (r) under.push(`${n} at ${y}: ${r}`); }
  }
  await ev("setJB(null),show('v-feed'),0"); await p.waitForTimeout(150);
  check(!under.length && !(await p.locator('main.hasret').count()), `${tag}: nothing of the page runs behind the "For judges" button ${under.slice(0, 4).join('; ')}`);
  check(!errors.length, `${tag}: no script errors ${errors[0] || ''}`);
  await c.close();
}

/* 2.7.3: profile switch, own posts, shelter extras, where the model overstates the risk */
async function eleventh(browser, base, lang, w, h, dark, big) {
  const phone = w < 1024, tag = `${lang} ${w}${dark ? ' dark' : ''}${big ? ' 120%' : ''}, 2.7.3`, errors = [];
  const c = await browser.newContext({ viewport: { width: w, height: h }, ...(phone ? { isMobile: true, hasTouch: true } : {}) });
  await c.addInitScript(l => { if (!sessionStorage.t) { sessionStorage.t = 1; for (const k in l) localStorage.setItem(k, l[k]); } }, { 'autmatch.lang': lang, 'autmatch.theme': dark ? 'dark' : 'light', ...(big ? { 'autmatch.a11y': '{"ts":3}' } : {}) });
  const p = await c.newPage(); p.on('pageerror', e => errors.push(String(e).slice(0, 200)));
  const ev = s => p.evaluate(s => { const r = window.__ev(s); return r === undefined || r instanceof Element ? null : r; }, s);
  const tap = async (q, ms = 260) => { const ok = await p.evaluate(q => { const e = [...document.querySelectorAll(q)].find(x => x.getClientRects().length); if (!e) return 0; e.scrollIntoView({ block: 'center' }); e.click(); return 1; }, q); await p.waitForTimeout(ms); return ok; };
  const wide = async () => p.evaluate(() => { const R = document.querySelector('#sheet:not([hidden]) #sheetIn') || document.querySelector('main'), o = []; for (const e of R.querySelectorAll('button,b,p,h3,label,input')) { if (!e.getClientRects().length || e.closest('.sr')) continue; const r = e.getBoundingClientRect(); if (r.width && r.right > innerWidth + 1 && !e.closest('.stories,.hrow,[role=tablist],.capbtns')) o.push(e.innerText || e.tagName); if (e.tagName === 'BUTTON' && e.scrollWidth > e.clientWidth + 1 && getComputedStyle(e).overflowX !== 'visible') o.push('cut: ' + e.innerText); } return o.slice(0, 4); });
  const cut = [], look = async n => { const x = await wide(); if (x.length) cut.push(n + ': ' + x.join(', ')); };
  await p.goto(base + '/'); await p.waitForTimeout(500); await ev('skipToApp(),0'); await p.waitForTimeout(300); await ev('S.plan=3,S.fv=false,rerender(),0');

  /* profile switch */
  if (phone) { await ev("show('v-me'),0"); await p.waitForTimeout(200); }
  const sw = phone ? '#v-me .acseg [aria-pressed=false]' : '#swBtn';
  await tap(sw); const a1 = await ev('S.acct'), v1 = await ev('curView'); await look('shelter profile');
  let seen = 0; for (const v of ['v-feed', 'v-ai', 'v-adopt']) { await ev(`show('${v}'),0`); await p.waitForTimeout(120); seen += await p.locator((phone ? '#swBar' : '#swBtn') + ':visible').count(); }
  await tap(phone ? '#swBar' : '#swBtn'); const a2 = await ev('S.acct');
  check(a1 !== 'me' && seen === 3 && a2 === 'me' && (phone || v1), `${tag}: one tap changes the profile, every tab shows the shelter, one tap comes back` + (a2 === 'me' ? '' : `: ${a1} ${seen} ${a2}`));

  /* own posts */
  const post = async (sel, t) => { await p.fill('#cpT', t); if (sel !== null) await p.selectOption('#cpPet', sel); await tap('#cpF .btn.hot'); };
  await ev("show('v-feed'),0"); await ev('composeSheet(),0'); await p.waitForTimeout(2100); await look('new post'); await post('bramble', 'A walk in the park with a friend');
  const id = await ev("feed.find(p=>p.mine&&p.by==='me').id"), pt = () => ev(`(p=>[p.t,p.pet||'',p.ed?1:0,p.gone?1:0].join('|'))(feed.find(p=>p.id===${id})||{})`);
  const n1 = await pt(); await ev(`menuSheet('p:${id}'),0`); await tap('#sheet [data-ped]'); await post('kopi', 'A longer walk in the park today'); const n2 = await pt();
  await ev("setAcct('sc','',1),0"); await ev(`menuSheet('p:${id}'),0`); const others = await p.locator('#sheet [data-ped], #sheet [data-pdel]').count(); await ev('close(),0');
  await ev("setAcct('me','',1),0"); await ev("menuSheet('p:1'),0"); const seed = await p.locator('#sheet [data-ped]').count(); await ev("close(),show('v-feed'),0");
  await ev(`menuSheet('p:${id}'),0`); await tap('#sheet [data-pdel]'); const gone = await p.locator('.pgone:visible').count(); await tap('[data-pundo]'); const n3 = await pt();
  await p.reload(); await p.waitForTimeout(600); const n4 = await pt();
  await ev(`postDel(${id}),0`); await p.reload(); await p.waitForTimeout(600); const n5 = await ev(`feed.some(p=>p.id===${id}&&!p.gone)`);
  check(/friend\|bramble\|0\|0/.test(n1) && n2 === 'A longer walk in the park today|kopi|1|0' && gone === 1 && n3 === n2 && n4 === n2 && n5 === false, `${tag}: a post of mine is edited, deleted, brought back with Undo and kept after a reload` + (n4 === n2 ? '' : `: ${n1} / ${n2} / ${n3} / ${n4}`));
  check(!others && !seed, `${tag}: each profile edits only its own posts`);

  /* pause, adopted, back */
  await ev("setAcct('sc','',1),0"); await ev("S.shTab='pets',show('v-me'),0"); await p.waitForTimeout(250); await look('my pets');
  await tap('[data-pst="bramble|p"]'); await tap('[data-pad="biscuit"]'); await look('found a home'); await tap('#sheet [data-pst="biscuit|a"]');
  const off = () => ev("[pets,shPets('sc'),fundRank('sc').map(x=>x.p),pets.filter(p=>AI.riskTier(AI.predictLongStay(p))==='high')].map(l=>l.filter(p=>/^(bramble|biscuit)$/.test(p.id)).length).join()"), o1 = await off(), heads = await p.locator('#v-me .spo').count(); await look('paused and adopted');
  await ev("setAcct('me','',1),0"); const shown = []; for (const v of ['v-feed', 'v-ai', 'v-sponsor', 'v-adopt', 'v-shelters', 'reels']) { await ev(`show('${v}'),0`); await p.waitForTimeout(260); const n = await p.evaluate(() => [...document.querySelectorAll('button')].filter(e => e.getClientRects().length && Object.values(e.dataset).some(x => String(x).split('|').some(y => y === 'bramble' || y === 'biscuit')) && !e.dataset.offp).length); if (n) shown.push(v + ' ' + n); }
  await p.reload(); await p.waitForTimeout(600); const o2 = await off();
  await ev("setAcct('sc','',1),0"); await ev("show('v-me'),0"); await p.waitForTimeout(200); await tap('[data-pst="bramble|"]'); await tap('[data-pst="biscuit|"]'); const o3 = await off();
  check(o1 === '0,0,0,0' && o2 === o1 && heads === 2 && !shown.length, `${tag}: a paused pet and an adopted one leave every list and every donation button, also after a reload` + (shown.length ? ': ' + shown.join(', ') : o1 === '0,0,0,0' ? '' : ': ' + o1));
  check(/^2,2,/.test(o3), `${tag}: both come back to Adopt` + (/^2,2,/.test(o3) ? '' : ': ' + o3));

  /* needs */
  await tap('[data-shtab="dons"]'); await tap('.ndc [data-need=""]'); await look('new need');
  await p.fill('#ndN', 'Fix the kennel roof'); await p.fill('#ndG', '840'); await p.fill('#ndR', '900'); await tap('#ndF .btn.hot'); const bad = await p.locator('#ndF .ferr:visible').count(); await p.fill('#ndR', '210'); await tap('#ndF .btn.hot');
  const nd = await ev('S.needs[0]&&S.needs[0].id'), g0 = await ev('S.needs[0]&&[S.needs[0].goal,S.needs[0].r0].join()'); await look('need in the shelter');
  await ev("setAcct('me','',1),0"); await ev("shPage('sc'),0"); await p.waitForTimeout(250); await look('shelter page'); const give = await tap(`#sheet [data-item="|${nd}"]`); await look('give'); await tap('#sheet [data-amt]'); await look('review');
  const before = await ev("[shOf('sc').raised,(S.petRaised.bramble||0)].join()"); await ev(`close(),giveNow(20,'sc','','${nd}'),0`); await p.waitForTimeout(300); await look('receipt'); const share = await ev('giftShare(20)'), after = await ev("[shOf('sc').raised,(S.petRaised.bramble||0)].join()");
  const dr = +after.split(',')[0] - before.split(',')[0]; await p.reload(); await p.waitForTimeout(600); const got = await ev(`S.needGot['${nd}']`);
  check(bad === 1 && g0 === '200,50' && give === 1 && Math.abs(dr - share) < .01 && before.split(',')[1] === after.split(',')[1] && Math.abs(got - share) < .01, `${tag}: a need with a goal is created in RM, receives a gift and keeps it` + (Math.abs(got - share) < .01 ? '' : `: ${bad} ${g0} ${give} ${dr} ${got}`));
  await ev("CUR==='US$'||document.querySelector('[data-cur]').click(),0").catch(() => 0); await ev("setAcct('sc','',1),0"); await ev(`needSheet('${nd}'),0`); await p.waitForTimeout(200); const us = await p.evaluate(() => [document.querySelector('#ndG').value, document.querySelector('#ndR').value].join()), cu = await ev('CUR');
  await tap('#ndF .btn.hot'); const g1 = await ev('[S.needs[0].goal,S.needs[0].r0].join()'); await ev(`needSheet('${nd}'),0`); await p.waitForTimeout(200); await tap('[data-needdel]'); const left = await ev('S.needs.length');
  check(cu === 'US$' && us === '200,50' && g1 === '200,50' && left === 0, `${tag}: the need opens in the other currency, does not change when saved, and can be removed` + (us === '200,50' ? '' : `: ${cu} ${us} ${g1} ${left}`));

  /* model */
  await ev("setAcct('me','',1),0"); await ev('modelCard(),0'); await p.waitForTimeout(250); await look('model card');
  const said = await p.evaluate(() => /31/.test([...document.querySelectorAll('#sheetIn li')].slice(-2)[0].innerText)); const nums = await ev('metricsHTML()');
  await ev("close(),S.setPage='ai',show('v-set'),0"); await ev('renderSet(),0'); await p.waitForTimeout(400);
  const li = await p.evaluate(() => { document.querySelectorAll('#v-set details').forEach(d => d.open = true); return ([...document.querySelectorAll('#v-set li')].find(e => /0[.,]758/.test(e.innerText)) || {}).innerText || ''; });
  check(/31/.test(li) && (lang === 'en' ? /predicted 29%, real 21%/ : lang === 'pt' ? /previu 29%, real 21%.*previu 16%, real 11%/ : /ramalan 29%, sebenar 21%.*ramalan 16%, sebenar 11%/).test(li), `${tag}: that sentence is in the language of the app` + (/predicted/.test(li) && lang !== 'en' ? ': ' + li : ''));
  check(said && /AUC 0\.760: predicted 29%, real 21%/.test(nums) && /AUC 0\.758: predicted 16%, real 11%/.test(nums), `${tag}: the app says where the model overstates the risk, with the numbers of its own report`);
  check(!cut.length, `${tag}: nothing is cut in the new screens` + (cut.length ? ': ' + cut.slice(0, 5).join(' / ') : ''));
  check(!errors.length, `${tag}: no errors` + (errors.length ? ': ' + errors.join(' | ') : ''));
  await c.close();
}

/* 2.8: the gift goes to the pet, the tip is apart */
async function seventeenth(browser, base, lang, w, h, dark) {
  const phone = w < 1024, tag = `${lang} ${w} x ${h}${dark ? ' dark' : ''}, 2.8`, errors = [];
  const c = await browser.newContext({ viewport: { width: w, height: h }, isMobile: phone, hasTouch: phone });
  await c.addInitScript(l => { if (!sessionStorage.k) { sessionStorage.k = 1; for (const k in l) localStorage.setItem(k, l[k]); } }, { 'autmatch.lang': lang, 'autmatch.theme': dark ? 'dark' : 'light' });
  const p = await c.newPage(); p.on('pageerror', e => errors.push(String(e).slice(0, 200)));
  const ev = s => p.evaluate(s => { const r = window.__ev(s); return r === undefined || r instanceof Element ? null : r; }, s), T = s => p.evaluate(s => window.__ev('I18N').tr(s), s);
  const tap = async s => { await p.locator(s).first().click({ timeout: 8000 }); await p.waitForTimeout(300); }, text = () => p.locator('#sheetIn').innerText();
  const parts = () => p.evaluate(() => [...document.querySelectorAll('#sheetIn .spl .mny')].map(x => +x.innerText.replace(/\D/g, '')).join());
  const human = () => p.locator('#em:visible, #cd:visible, #hq:visible').count(), wide = () => p.evaluate(() => { const s = document.querySelector('#sheetIn'); return document.documentElement.scrollWidth > innerWidth || s.scrollWidth > s.clientWidth + 1; });
  await p.goto(base + '/'); await p.waitForTimeout(500);

  /* the welcome screen: Donate first, whole, then guest and the judges' tour */
  const ob = await p.evaluate(() => { const s = document.querySelector('#splash'), b = [...s.querySelectorAll('.btn.full')].filter(x => x.getClientRects().length); return { o: b.map(x => x.dataset.ob || 'tour'), low: Math.max(...b.map(x => x.getBoundingClientRect().bottom)), over: s.scrollHeight - s.clientHeight, small: b.some(x => x.getBoundingClientRect().height < 44), t: b[0].innerText.trim() }; });
  check(ob.o[0] === 'donate' && ob.o.length === 3 && ob.low <= h && ob.over <= 0 && !ob.small && ob.t === await T('I want to donate'), `${tag}: the welcome screen opens with "${ob.t}", then guest and the judges' tour, nothing cut (${JSON.stringify(ob)})`);
  await tap('[data-ob="donate"]'); const nm = await ev('petOf(riskRank(pets.filter(p=>!isAdopted(p.id)))[0].id).Name').catch(() => 'Bramble');
  check((await text()).includes(await T('Donate to Bramble')) && (await text()).includes('Bramble'), `${tag}: it opens the gift of the pet with the highest wait risk (${nm})`);

  /* what each value buys, and Other amount */
  const am = await p.evaluate(() => [...document.querySelectorAll('#sheetIn .amts button')].map(b => b.innerText.replace(/\s+/g, ' ').trim()));
  const D = [await T('almost 1 day'), await T('almost 2 days'), await T('almost 4 days')];
  check(am.length === 4 && [21, 42, 84].every((n, i) => am[i] === `RM ${n} ${D[i]}`) && am[3] === await T('Other amount') && !await wide(), `${tag}: three values with the days of care they pay for, and Other amount (${am.join(' / ')})`);
  await tap('#sheetIn [data-othopen]'); const bad = [];
  for (const v of ['', '8', '14', '4201', 'abc', '-20', '15,5']) { await p.fill('#othA', v); await p.press('#othA', 'Enter'); await p.waitForTimeout(80); const r = await p.evaluate(() => { const a = document.querySelector('#othA'), e = document.querySelector('#othE'); return { stay: !!a, inv: a && a.getAttribute('aria-invalid'), e: e ? e.innerText.trim() : '', role: e && e.getAttribute('role') }; }); if (!r.stay || r.inv !== 'true' || !r.e || r.role !== 'alert') bad.push(v + ' ' + JSON.stringify(r)); }
  check(!bad.length, `${tag}: an empty, too low, too high or broken amount stays on the form with a clear error` + (bad.length ? ': ' + bad.join(' | ') : ''));
  await p.fill('#othA', '15'); await p.press('#othA', 'Enter'); await p.waitForTimeout(250);
  check(await parts() === '1355,145', `${tag}: RM 15, the lowest gift, is RM 13.55 for the pet and RM 1.45 of fee (${await parts()})`);
  await ev("close(),donateSheet('st','bramble'),0"); await p.waitForTimeout(200); await tap('#sheetIn [data-amt="5"]');

  /* the tip: apart, not chosen, as easy to refuse */
  const tip = () => p.evaluate(() => ({ on: [...document.querySelectorAll('#sheetIn [data-tip]')].map(b => b.getAttribute('aria-pressed')), box: [...document.querySelectorAll('#sheetIn [data-tip]')].map(b => { const r = b.getBoundingClientRect(); return [Math.round(r.width), Math.round(r.height)].join('x'); }), pay: document.querySelector('#tipT').innerText.replace(/\D/g, '') }));
  const t0 = await tip(); await tap('#sheetIn [data-tip="2"]'); const t1 = await tip(), p1 = await parts(); await tap('#sheetIn [data-tip="0"]'); const t2 = await tip();
  check(t0.on.join() === 'true,false,false,false' && t0.pay === '21' && new Set(t0.box).size === 1 && t0.box.every(b => +b.split('x')[1] >= 44) && t1.pay === '23' && p1 === '1937,163' && t2.pay === '21', `${tag}: no tip is chosen, refusing is one equal button, and a tip never changes what the pet gets (${JSON.stringify([t0, t1.pay, p1, t2.pay])})`);
  check((await text()).includes(await T('Simulation. No real money moves.')) && !await wide(), `${tag}: the review still says it is a simulation`);

  /* the check, then the receipt */
  await tap('#sheetIn [data-tip="2"]'); await tap('#sheetIn [data-donok]'); await p.waitForTimeout(300); const asked = await human(); await passHuman(p);
  const r1 = await text(), d1 = await ev('JSON.stringify([S.donations.length,S.donations[0].g])');
  check(asked > 0 && r1.includes(await T('Simulated receipt. No real money moved.')) && /DEMO-0001/.test(r1) && await parts() === '1937,163' && r1.includes(await T('Want the receipt by email?')) && d1 === '[1,3]', `${tag}: a first gift reaches the receipt after the check (${d1})`);
  /* the judge can see it, and a coupon or course still needs it */
  await ev("close(),judgeSheet(),0"); await p.waitForTimeout(250); await tap('#sheetIn [data-tryhuman]'); await p.waitForTimeout(700);
  const jt = await text(); check(await human() > 0 && jt.includes(await T('In a real app, this check would run on the server.')), `${tag}: "For judges" opens the check and says a real app does it on the server`);
  await ev('close(),0');

  /* gifts saved before 2.8 keep the split they had */
  await ev("rcpOpen('Your receipt',{amt:10,sh:'Second Chance Dogs',toSh:6.6,pet:'Bramble',item:''}),0"); await p.waitForTimeout(200);
  const old = await parts();
  check(old.split(',').length === 3 && old.split(',').reduce((a, b) => a + +b, 0) === 42, `${tag}: a gift saved before 2.8 keeps its three parts (${old})`);

  /* the sums for 1,000 users: real cost, and red when they do not close */
  const eco = await ev("JSON.stringify([10,30,70].map(n=>TIPS3.map(t=>Math.round(runLeft(n,t)))).concat([TIPS3.map(t=>runBE(t))]))");
  check(eco === '[[-46,-43,-38],[-3,0,5],[82,85,90],[32,31,28]]' || eco.replace('-0', '0') === '[[-46,-43,-38],[-3,0,5],[82,85,90],[32,31,28]]', `${tag}: with 1% of subscribers the costs are not covered, with 3% almost, with 7% they are; it takes 32, 31 or 28 subscribers (${eco})`);
  check(!errors.length, `${tag}: no script errors` + (errors.length ? ': ' + errors.join(' | ') : ''));
  await c.close();
}


/* 2.8.1: the parts of a gift to the cent, the tip in a row of its own, the rule for courses, and top buttons that are easy to touch */
async function eighteenth(browser, base, lang, w, h, dark, ts) {
  const phone = w < 1024, tag = `${lang} ${w} x ${h}${dark ? ' dark' : ''}${ts === 3 ? ' 120%' : ''}, 2.8.1`, errors = [];
  const c = await browser.newContext({ viewport: { width: w, height: h }, isMobile: phone, hasTouch: phone });
  await c.addInitScript(l => { if (!sessionStorage.k) { sessionStorage.k = 1; for (const k in l) localStorage.setItem(k, l[k]); } }, { 'autmatch.lang': lang, 'autmatch.theme': dark ? 'dark' : 'light' });
  const p = await c.newPage(); p.on('pageerror', e => errors.push(String(e).slice(0, 200)));
  const ev = s => p.evaluate(s => { const r = window.__ev(s); return r === undefined || r instanceof Element ? null : r; }, s), T = s => p.evaluate(s => window.__ev('I18N').tr(s), s);
  const text = async () => (await p.locator('#sheetIn').innerText()).replace(/\s+/g, ' '), num = n => lang === 'pt' ? n.replace('.', ',') : n;
  const parts = () => p.evaluate(() => [...document.querySelectorAll('#sheetIn .spl:not(.tipl) .mny')].map(x => x.innerText.replace(/\s+/g, ' ').trim()).join(' + '));
  const wide = () => p.evaluate(() => { const s = document.querySelector('#sheetIn'); return document.documentElement.scrollWidth > innerWidth || s.scrollWidth > s.clientWidth + 1; });
  await p.goto(base + '/'); await p.waitForTimeout(500); await ev('enterJudge(),0'); await p.waitForTimeout(400); await ev('close(),0');
  if (ts === 3) await ev("document.documentElement.classList.add('ts3'),0"); await p.waitForTimeout(300);

  /* each gift on sale, in both currencies: review and receipt show the same cents */
  const want = { RM: [[5, '19.37', '1.63'], [10, '39.74', '2.26'], [20, '80.48', '3.52']], 'US$': [[5, '4.61', '0.39'], [10, '9.46', '0.54'], [20, '19.16', '0.84']] }, bad = [];
  for (const cur of ['RM', 'US$']) {
    await ev(`setCur('${cur}'),0`);
    for (const [amt, pet, fee] of want[cur]) {
      const e = `${cur} ${num(pet)} + ${cur} ${num(fee)}`;
      await ev(`reviewDon(${amt},'sc','bramble'),0`); await p.waitForTimeout(120); const a = await parts(), at = await text(); if (await wide()) bad.push(`${cur} ${amt}: review too wide`);
      await ev(`giveNow(${amt},'sc','bramble'),0`); await p.waitForTimeout(120); const b = await parts(), bt = await text(); if (await wide()) bad.push(`${cur} ${amt}: receipt too wide`);
      if (a !== e || b !== e || !at.includes(`${cur} ${num(pet)}`) || !bt.includes(`${cur} ${num(pet)}`)) bad.push(`${cur} ${amt}: ${a} / ${b}, not ${e}`);
      if (await ev('S.donations[0].g') !== 3) bad.push('not saved as new');
    }
  }
  check(!bad.length, `${tag}: RM 21, 42 and 84 and US$ 5, 10 and 20 show the same cents in the review and on the receipt` + (bad.length ? ': ' + bad.join(' | ') : ''));
  /* the sum closes for every whole gift, and the fund grows by what the receipt says */
  const sum = await ev("['RM','US$'].flatMap(c=>{setCur(c);const out=[];for(let n=c==='RM'?15:4;n<=(c==='RM'?4200:1000);n+=c==='RM'?7:3){const amt=c==='RM'?n/FX_RM:n,g=giftAt(amt);if(Math.round(g.pet*100)+Math.round(g.fee*100)!==n*100||g.fee<=0)out.push(c+' '+n)}return out})");
  check(!sum.length, `${tag}: pet and fee add up to the gift for hundreds of amounts in both currencies` + (sum.length ? ': ' + sum.slice(0, 5).join() : ''));
  const fund = await ev("(()=>{setCur('RM');S.donations=[];S.petRaised={};const f=()=>Math.round(petRaised(petOf('bramble'))*FX_RM*100)/100,a=f();giveNow(10,'sc','bramble');const b=f();return JSON.stringify([a,b,Math.round((b-a)*100)/100])})()"), rt = await text();
  check(fund === '[945,984.74,39.74]' && /RM 985\b/.test(rt.replace(/\s+/g, ' ')) && rt.includes('52%'), `${tag}: RM 42 takes Bramble's fund from RM 945 to RM 985, 52%, and goals stay whole (${fund})`);

  /* the tip has its own row in the review, before and after a choice */
  await ev("reviewDon(5,'sc','bramble'),0"); await p.waitForTimeout(200);
  const row = () => p.evaluate(() => [...document.querySelectorAll('#sheetIn .tipz .tipt, #sheetIn .stkp .tipt')].map(x => x.innerText.replace(/\s+/g, ' ').trim()).join(' | '));
  const lt = await T('Tip for the app'), ly = await T('You pay'), rows = [await row()], y0 = await p.evaluate(() => document.querySelector('#sheetIn .tipz').offsetHeight);
  for (const i of [3, 1, 0, 2]) { await p.locator(`#sheetIn [data-tip="${i}"]`).click(); await p.waitForTimeout(80); rows.push(await row()); }
  const er = [[0, 21], [5, 26], [1, 22], [0, 21], [2, 23]].map(([t, y]) => `${lt} RM ${t} | ${ly} RM ${y}`);
  check(rows.join() === er.join() && await p.evaluate(() => document.querySelector('#sheetIn .tipz').offsetHeight) === y0 && await parts() === `RM ${num('19.37')} + RM ${num('1.63')}`, `${tag}: the tip has its own row above "You pay", and nothing jumps when it changes` + (rows.join() === er.join() ? '' : ': ' + rows.join(' / ')));
  await p.locator('#sheetIn [data-donok]').click(); await passHuman(p); const tr = (await text()).replace(/\s+/g, ' ');
  check(tr.includes(`${lt} RM 2`) && tr.includes(`${await T('Total paid')} RM 23`), `${tag}: the receipt repeats the tip and the total`);

  /* saved gifts: the ones of 2.8 keep their whole split after a reload, and so do older ones */
  await ev("close(),S.donations=[{amt:10,sh:'Sunny Tails Rescue',toSh:40/4.2,pet:'Bramble',item:'',tip:2/4.2,g:2,no:2,at:Date.now()-9e6},{amt:10,sh:'Sunny Tails Rescue',toSh:6.6,pet:'Bramble',item:''}],saveDemo(),0"); await p.waitForTimeout(200); await p.reload(); await p.waitForTimeout(600);
  await ev("skipToApp(),0").catch(() => 0); await p.waitForTimeout(300);
  await ev("rcpOpen('Your receipt',S.donations[0]),0"); await p.waitForTimeout(150); const o28 = await parts(), o28t = (await text()).replace(/\s+/g, ' ');
  await ev("rcpOpen('Your receipt',S.donations[1]),0"); await p.waitForTimeout(150); const o27 = await parts();
  check(o28 === 'RM 40 + RM 2' && o28t.includes('RM 44') && o27.split(' + ').length === 3 && !/[.,]\d\d\b/.test(o27), `${tag}: gifts saved by 2.8 and before keep the split they had (${o28}; ${o27})`);
  await ev('close(),0');

  /* the sentence about courses says what the app does */
  const rule = await T(await ev('chkRule()')), src = await ev('chkRule()');
  await ev("S.plan=3,renderCourses(),show('v-courses'),0"); await p.waitForTimeout(250); await p.locator('#v-courses [data-course]').first().click(); await p.waitForTimeout(700);
  const human = () => p.locator('#em:visible, #cd:visible, #hq:visible').count(), free = await human() === 0 && (await text()).length > 40;
  await ev("close(),S.plan=2,S.verified=0,buyCourse(courses[0].id),0").catch(() => 0); await p.waitForTimeout(700); const buy = await human() > 0;
  check(/So do using points, unlocking a coupon and buying a course\./.test(src) && (lang === 'en' || rule !== src) && free && buy, `${tag}: a course that is free in the plan opens without the check and buying one asks for it, as the judges' page says (${free}, ${buy}, ${rule.slice(-60)})`);
  await ev('close(),S.plan=0,show("v-feed"),0'); await p.waitForTimeout(300);

  /* every top button takes a touch of 44 px */
  if (!(phone && w > h)) {
    const hit = await p.evaluate(() => [...document.querySelectorAll('.notice button, header button')].filter(b => b.getClientRects().length && getComputedStyle(b).visibility !== 'hidden').map(b => {
      const r = b.getBoundingClientRect(), x = r.left + r.width / 2, m = r.top + r.height / 2, on = (x, y) => { const e = document.elementFromPoint(x, y); return !!e && e.closest('button') === b; };
      let a = m, z = m, l = x, q = x; while (on(x, a - 1)) a--; while (on(x, z + 1)) z++; while (on(l - 1, m)) l--; while (on(q + 1, m)) q++;
      return [(b.getAttribute('aria-label') || b.innerText).trim().replace(/\s+/g, ' ').slice(0, 24), Math.round(q - l), Math.round(z - a)]; }));
    const small = hit.filter(x => x[1] < 43 || x[2] < 43);
    check(hit.length >= 5 && !small.length && !await p.evaluate(() => document.documentElement.scrollWidth > innerWidth), `${tag}: the ${hit.length} top buttons take a touch of 44 px` + (small.length ? ': ' + JSON.stringify(small) : ''));
  }
  check(!errors.length, `${tag}: no script errors` + (errors.length ? ': ' + errors.join(' | ') : ''));
  await c.close();
}


/* 2.8.2: every gift asks "Are you a human?", whatever its value, and nothing is given before the right answer */
async function nineteenth(browser, base, lang, w, h, dark, ts) {
  const phone = w < 1024, tag = `${lang} ${w} x ${h}${dark ? ' dark' : ''}${ts === 3 ? ' 120%' : ''}, 2.8.2`, errors = [];
  const c = await browser.newContext({ viewport: { width: w, height: h }, isMobile: phone, hasTouch: phone });
  await c.addInitScript(l => { if (!sessionStorage.k) { sessionStorage.k = 1; for (const k in l) localStorage.setItem(k, l[k]); } }, { 'autmatch.lang': lang, 'autmatch.theme': dark ? 'dark' : 'light', 'autmatch.a11y': JSON.stringify({ ts }) });
  const p = await c.newPage(); p.on('pageerror', e => errors.push(String(e).slice(0, 200)));
  const ev = s => p.evaluate(s => { const r = window.__ev(s); return r === undefined || r instanceof Element ? null : r; }, s), T = s => p.evaluate(s => window.__ev('I18N').tr(s), s);
  const tap = async s => { await p.locator(s).first().click({ timeout: 8000 }); await p.waitForTimeout(300); }, text = async () => (await p.locator('#sheetIn').innerText()).replace(/\s+/g, ' ');
  const at = () => p.evaluate(() => ['em', 'cd', 'hq'].filter(i => document.getElementById(i)).join()), wide = () => p.evaluate(() => { const s = document.querySelector('#sheetIn'); return document.documentElement.scrollWidth > innerWidth || s.scrollWidth > s.clientWidth + 1; });
  const money = () => ev("JSON.stringify([S.donations.length,S.donated,S.petRaised,S.needGot,S.itemGift||{},shelters.map(s=>s.raised)])");
  await p.goto(base + '/'); await p.waitForTimeout(500);

  /* the very first gift, straight from the welcome screen: said before, asked, and nothing given if the person closes it */
  await tap('[data-ob="donate"]'); await tap('#sheetIn [data-amt="5"]');
  const said = (await text()).includes(await T('Next: a quick check that you are human, by email code.')), m0 = await money();
  await tap('#sheetIn [data-donok]'); const t1 = await text(), a1 = await at(), m1 = await money(), w1 = await wide();
  check(said && a1 === 'em' && m1 === m0, `${tag}: the review announces the check, and the first gift of RM 21 opens it with nothing given yet (${a1})`);
  check(t1.includes(await T('Needed before a donation. This keeps bots from faking donations and coupons.')) && t1.includes(await T('Every gift asks for this quick check.')) && t1.includes(await T('In a real app, this check would run on the server.')) && !w1 && (lang === 'en' || !/Every gift|real app/.test(t1)), `${tag}: the check says why it is there, in the language of the app, and fits the screen`);
  await tap('#sheetIn .sh .rb'); check(await money() === m0 && !/DEMO-/.test(await text().catch(() => '')), `${tag}: closing the check gives nothing`);

  /* wrong answer, then the right one */
  await ev("reviewDon(10,'sc','bramble',undefined,2),0"); await p.waitForTimeout(200); await tap('#sheetIn [data-donok]');
  await p.waitForTimeout(1500); await p.fill('#em', 'guest@example.test'); await tap('#emF button'); await p.fill('#cd', await p.locator('.inbox b').nth(1).textContent()); await tap('#cdF button');
  const ok = await sumOf(p), no = await p.evaluate(ok => [...document.querySelectorAll('#hc [data-pick]')].map(b => b.dataset.pick).find(x => +x !== ok), ok);
  await tap(`#hc [data-pick="${no}"]`); const m2 = await money(), a2 = await at(); await tap(`#hc [data-pick="${ok}"]`); await p.waitForTimeout(200); const rc = await text();
  check(m2 === m0 && a2 === 'hq' && /DEMO-0001/.test(rc) && await ev('S.donations.length===1&&Math.round(S.donations[0].tip*FX_RM)===2'), `${tag}: a wrong answer gives nothing, and the right one ends in the receipt, tip included`);

  /* small, second, big, in both currencies, to a pet, a shelter, an item and a need: each one asks, now with the sum only */
  const nd = 'nd-1797909424467', bad = [], G = [['RM 15', "15/FX_RM,'sc','bramble'"], ['RM 42', "10,'hp'"], ['RM 420', "100,'kc'"], ['RM 4,200', "1000,'sc','bramble'"], ['item', "5,pets[0].sh,pets[0].id,'vet'"], ['US$ 4', "4,'sc','bramble'"]];
  await ev(`S.needs=[{id:'${nd}',sh:'sc',n:'Roof repair',goal:200,at:Date.now()}],0`); G.push(['need', `10,'sc','','${nd}'`]);
  for (const [n, a] of G) {
    await ev(`close(),hits.donate.length=0,setCur('${n.startsWith('US') ? 'US$' : 'RM'}'),reviewDon(${a}),0`); await p.waitForTimeout(150); const rt = await text(), x = await money(), k = await ev('S.donations.length');
    if (!rt.includes(await T('Next: a quick check that you are human.')) || await wide()) bad.push(n + ': the review does not announce it');
    await tap('#sheetIn [data-donok]'); if (await at() !== 'hq' || await money() !== x) bad.push(n + ': ' + await at());
    await passHuman(p).catch(e => bad.push(n + ': ' + String(e.message).slice(0, 80))); if (await ev('S.donations.length') !== k + 1) bad.push(n + ': no receipt');
  }
  check(!bad.length, `${tag}: ${G.map(x => x[0]).join(', ')}: each gift asks first and then ends in its receipt` + (bad.length ? ': ' + bad.join(' | ') : ''));

  /* after a reload too, even hours later */
  await ev("close(),S.donations.forEach(d=>{d.at=Date.now()-5*36e5}),saveDemo(),0"); await p.reload(); await p.waitForTimeout(600); await ev("reviewDon(5,'sc','bramble'),0"); await p.waitForTimeout(200); const n0 = await ev('S.donations.length'); await tap('#sheetIn [data-donok]');
  check(await at() === 'hq' && await ev('S.donations.length') === n0, `${tag}: hours later, after closing the app, the next gift asks again`); await ev('close(),0');

  /* the pages that explain it */
  const rule = await T(await ev('chkRule()')); await ev('judgeSheet(),0'); await p.waitForTimeout(250); const jt = await text(); await ev('close(),0');
  await ev('showShield(),0'); await p.waitForTimeout(250); await p.evaluate(() => document.querySelectorAll('#sheetIn details').forEach(d => { d.open = true; })); const lim = await text(), lw = await wide(); await ev('close(),0');
  const src = (await (await p.request.get(base + '/index.html')).text());
  check(jt.includes(rule) && lim.includes(rule) && lim.includes(await T('Human check before money or coupons')) && !lw && (lang === 'en' || rule !== await ev('chkRule()')) && !/3rd gift|looks unusual|when it matters|foge do comum|luar biasa|checkWhy/.test(src), `${tag}: the judges' page and the limits page say that every gift asks, and no text speaks of the old limits (${rule.slice(0, 60)})`);
  check(!errors.length, `${tag}: no script errors` + (errors.length ? ': ' + errors.join(' | ') : ''));
  await c.close();
}


/* Round 20, version 2.8.3: one check for each point of the audits of 2.8.2, in three languages; the money ones in RM and in US$. */
async function twentieth(browser, base, lang, w, h, dark, ts) {
  const phone = w < 1024, tag = `${lang} ${w} x ${h}${dark ? ' dark' : ''}${ts === 3 ? ' 120%' : ''}, 2.8.3`, errors = [];
  const ctx = async () => { const c = await browser.newContext({ viewport: { width: w, height: h }, isMobile: phone, hasTouch: phone });
    await c.addInitScript(l => { if (!sessionStorage.k) { sessionStorage.k = 1; for (const k in l) localStorage.setItem(k, l[k]); } }, { 'autmatch.lang': lang, 'autmatch.theme': dark ? 'dark' : 'light', 'autmatch.a11y': JSON.stringify({ ts }) });
    const p = await c.newPage(); p.on('pageerror', e => errors.push(String(e).slice(0, 200))); await p.goto(base + '/'); await p.waitForTimeout(500);
    const ev = s => p.evaluate(s => { const r = window.__ev(s); return r === undefined || r instanceof Element ? null : r; }, s), T = s => p.evaluate(s => window.__ev('I18N').tr(s), s);
    return { c, p, ev, T, tap: async s => { await p.locator(s).first().click({ timeout: 8000 }); await p.waitForTimeout(300); }, text: async () => (await p.locator('#sheetIn').innerText()).replace(/\s+/g, ' '),
      wide: () => p.evaluate(() => { const s = document.querySelector('#sheetIn'); return document.documentElement.scrollWidth > innerWidth || s.scrollWidth > s.clientWidth + 1; }) }; };
  const flat = s => s.replace(/\s+/g, ' '), num = s => +(lang === 'pt' ? s.replace(/\./g, '').replace(',', '.') : s.replace(/,/g, '')).replace(/[^\d.]/g, '');
  let { c, p, ev, T, tap, text, wide } = await ctx();

  /* a gift opened from the welcome screen puts the focus back on the same button of Home */
  await tap('[data-ob="donate"]'); await tap('#sheetIn .amb.c1'); await ev("(S.email='guest@example.test',0)"); await tap('#sheetIn [data-donok]'); await passHuman(p); await p.waitForTimeout(300);
  const rc0 = await text(); await tap('.stkb [data-close]'); const foc = await p.evaluate(() => document.activeElement.id);
  check(/DEMO-0001/.test(rc0) && foc === 'hdoB', `${tag}: after the receipt of a gift that began on the welcome screen, the focus is on "I want to donate" of Home (${foc || 'nowhere'})`);
  await c.close(); ({ c, p, ev, T, tap, text, wide } = await ctx()); await ev('skipToApp(),0'); await ev("(S.email='guest@example.test',0)");

  /* the limit counts finished gifts and coupons only */
  await ev("(Object.keys(hits).forEach(k=>{hits[k].length=0}),0)"); let opened = 0;
  for (let i = 0; i < 4; i++) { await ev("(reviewDon(10,'sc','bramble'),0)"); await tap('#sheetIn [data-donok]'); if (await p.locator('#hq').count()) opened++; await ev('close(),0'); await p.waitForTimeout(60); }
  const u0 = await ev('JSON.stringify([used("donate"),S.donations.length])');
  for (let i = 0; i < 3; i++) { await ev("(reviewDon(5,'hp'),0)"); await tap('#sheetIn [data-donok]'); await passHuman(p); }
  await ev('showShield(),0'); await p.waitForTimeout(200); const sh = await p.evaluate(() => { document.querySelectorAll('#sheetIn details').forEach(d => { d.open = true; }); return document.querySelector('#sheetIn').innerText; }), u1 = await ev('used("donate").day');
  await ev("(close(),reviewDon(5,'hp'),0)"); await tap('#sheetIn [data-donok]'); const shut = !await p.locator('#hq').count(), k3 = await ev('S.donations.length'); await ev('close(),0');
  check(opened === 4 && u0 === '[{"min":0,"day":0},0]' && u1 === 3 && /\b3\s*\/\s*20\b/.test(sh) && shut && k3 === 3, `${tag}: 4 checks closed on the X count 0, 3 finished gifts count 3 of 20, and the 4th in the same minute is still stopped (${u0}, ${u1}, ${shut})`);
  let cp = 0; await ev('S.plan=2,0'); for (let i = 0; i < 3; i++) { await ev('(redeemCoupon(0),0)'); await p.waitForTimeout(120); if (await p.locator('#hq').count()) cp++; await ev('close(),0'); await p.waitForTimeout(40); }
  check(cp === 3 && await ev('used("redeem").day===0&&!S.redeemed.size'), `${tag}: a check closed on a coupon does not use its limit either`);

  /* quick gift of Videos, and no gift under the minimum by any way */
  const low = [];
  for (const cur of ['RM', 'US$']) {
    await ev(`(S.donations=[],(hits.donate||[]).length=0,setCur('${cur}'),show('reels'),0)`); await p.evaluate(() => document.querySelectorAll('.qpop').forEach(e => e.remove())); await ev('(S.qd=-1,renderReels(),0)'); await p.waitForTimeout(150); await ev("document.querySelector('#reels [data-qd]').click()"); await p.waitForTimeout(150);
    const q = await p.evaluate(() => [...document.querySelectorAll('.qpop .amb')].map(b => [+b.dataset.amt, b.innerText.replace(/\s+/g, ' ')])); if (q.length !== 2 || q.some(x => cur === 'RM' ? num(x[1]) < 15 : num(x[1]) < 4)) low.push(cur + ' ' + JSON.stringify(q));
    for (const f of ["reviewDon(2,'sc','bramble')", "donate(2,'sc','bramble')"]) { await ev(`(close(),${f},0)`); await p.waitForTimeout(150); if (await p.evaluate(() => !!document.querySelector('#sheetIn [data-donok],#hq')) || await ev('S.donations.length')) low.push(`${cur} ${f}`); }
    const n = await p.evaluate(() => document.querySelector('#toast').textContent); if (!/15|4/.test(n) || (lang !== 'en' && /minimum is|at least/i.test(n))) low.push('notice: ' + n);
  }
  check(!low.length, `${tag}: the quick gift offers amounts over the minimum, and the review and the confirmation refuse less, in RM and US$` + (low.length ? ': ' + low.join(' | ') : ''));

  /* a gift larger than what the goal still needs: parts that add up in the review, the receipt, both funds, the history and the donations list; then a full fund */
  const bad = [];
  for (const cur of ['RM', 'US$']) {
    await ev(`(close(),show('v-feed'),S.donations=[],S.petRaised={},(hits.donate||[]).length=0,setCur('${cur}'),0)`);
    const st = async () => JSON.parse(await ev("JSON.stringify(['bramble','biscuit'].map(i=>[Math.round(careGoal(petOf(i))*(inUS()?1:FX_RM)),petGot(petOf(i))*FX_RM]))")), dec = x => x.toFixed(2).replace(/\B(?=(\d{3})+(?!\d))/g, '\u0001').replace('.', lang === 'pt' ? ',' : '.').replace(/\u0001/g, lang === 'pt' ? '.' : ',');
    const amt = cur === 'RM' ? 1000 : 250, parts = cur === 'RM' ? [941, 28, 31] : [224, 18.26, 7.74], a = await st();
    const rows = () => p.evaluate(() => [...document.querySelectorAll('#sheetIn .leg li,#sheetIn .gleg li,#sheetIn .gbl li')].map(e => e.innerText.replace(/\s+/g, ' ')));
    await ev(`(reviewDon(${cur === 'RM' ? '1000/FX_RM' : '250'},'sc','bramble'),0)`); await p.waitForTimeout(200); const rv = await text(), rw = await wide(); await tap('#sheetIn [data-donok]'); await passHuman(p); await p.waitForTimeout(200); const rc = await text(), cw = await wide(), b = await st();
    for (const [n, t] of [['review', rv], ['receipt', rc]]) { if (!parts.every(x => t.includes(`${cur} ${dec(x)}`)) || !t.includes(await T('To Bramble')) || !t.includes(await T('To Biscuit')) || !t.includes(await T('This completes Bramble’s care fund.')) || !t.includes(await T('Next pet with the highest wait risk, at the same shelter.')) || !t.includes('Sunny Tails Rescue')) bad.push(`${cur} ${n}: ${t.slice(0, 260)}`); if (lang !== 'en' && /\b(goes|went|completes|Next pet)\b/.test(t)) bad.push(`${cur} ${n}: English`); }
    if (parts.reduce((x, y) => x + Math.round(y * 100), 0) !== amt * 100 || rw || cw) bad.push(`${cur}: sum or width`);
    const kx = cur === 'RM' ? 1 : 4.2, up = b.map((x, i) => (x[1] - a[i][1]) / kx); if (Math.abs(up[0] + up[1] - (amt - parts[2])) > .02 || Math.abs(up[1] - parts[1]) > .02 || Math.abs(b[0][1] / kx - b[0][0]) > 1) bad.push(`${cur} funds: ${up}`);
    await ev("(close(),show('v-me'),S.meTab='don',renderMe(),0)"); await p.waitForTimeout(250); const hist = flat(await p.evaluate(() => [...document.querySelectorAll('.cdl li')].filter(e => e.querySelector('[data-rcpt="0"]')).map(e => e.textContent).join(' / ')));
    if (!parts.slice(0, 2).every(x => hist.includes(`${cur} ${dec(x)}`)) || !hist.includes(await T('To Bramble')) || !hist.includes(await T('To Biscuit'))) bad.push(`${cur} history: ${hist.slice(0, 400)}`);
    await ev(`(reviewDon(10,'sc','bramble'),0)`); await p.waitForTimeout(200); const full = await text(); if (!full.includes(await T('Bramble’s care fund is already full.')) || full.includes(await T('To Bramble')) || !full.includes(await T('To Biscuit'))) bad.push(`${cur} full: ${full.slice(0, 200)}`); await ev('close(),0');
  }
  await ev('saveDemo(),0'); const keep = "JSON.stringify([S.petRaised,S.donations.map(d=>[d.no,d.amt,d.toSh,d.pet,d.x])])", s0 = await ev(keep); await p.reload(); await p.waitForTimeout(600); const s1 = await ev(keep); if (s0 !== s1) bad.push('the parts are lost when the app reopens');
  check(!bad.length, `${tag}: RM 1,000 = 941.00 + 28.00 + 31.00 and US$ 250 = 224.00 + 18.26 + 7.74 in the review, the receipt, both funds and the history, and stay after a reload` + (bad.length ? ': ' + bad.join(' | ') : ''));

  /* the goal is the same after switching the currency back and forth */
  const g = []; await ev("(show('v-feed'),0)"); for (const cur of ['RM', 'US$', 'RM', 'US$', 'RM']) { await ev(`(setCur('${cur}'),0)`); g.push((flat(await p.evaluate(() => { const e = document.createElement('div'); e.innerHTML = window.__ev("fundHTML(petOf('bramble'),'bar')"); return e.textContent; })).match(cur === 'RM' ? /RM\s?1[.,]886/ : /US\$\s?449/) || ['none'])[0]); }
  check(g[0] === g[2] && g[2] === g[4] && g[1] === g[3] && g[0].replace(/\D/g, '') === '1886' && g[1].replace(/\D/g, '') === '449', `${tag}: RM, US$, RM, US$, RM: the goal of Bramble stays ${g[0]} and ${g[1]}`);

  /* a wrong sum is said inside the check, next to the answers */
  await ev('close(),(hits.donate||[]).length=0,0'); await ev("(reviewDon(5,'sc','bramble'),0)"); await tap('#sheetIn [data-donok]'); await p.waitForTimeout(800); const good = await sumOf(p);
  const wrong = await p.evaluate(ok => { const b = [...document.querySelectorAll('#hc [data-pick]')].find(x => +x.dataset.pick !== ok); b.click(); return b.dataset.pick; }, good); await p.waitForTimeout(3200);
  const err = await p.evaluate(() => { const e = document.querySelector('#hqE'), r = e.getBoundingClientRect(), k = document.querySelector('.pick').getBoundingClientRect(); return { t: e.textContent, role: e.getAttribute('role'), gap: Math.round(r.top - k.bottom), seen: r.height > 0 && r.bottom <= innerHeight, toast: document.querySelector('#toast').classList.contains('on') }; });
  check(err.t === await T(`${wrong} is not the answer. Try again.`) && err.role === 'alert' && err.seen && err.gap >= 0 && err.gap < 24, `${tag}: a wrong answer stays written under the options (${JSON.stringify(err)})`); await ev('close(),0');

  /* one message for a wrong email, with the example in the language of the app */
  const em = []; await ev("(giveNow(10,'sc','bramble'),0)"); await p.waitForTimeout(200); await p.evaluate(() => { document.querySelector('.rml').open = true; });
  for (const v of ['', 'abc']) { await p.fill('#rmE', v); await tap('#rmF button'); em.push(await p.evaluate(() => { const f = document.querySelector('.rml'), l = [...f.querySelectorAll('.othe,.ferr,[role=alert]')].filter(e => e.offsetHeight && e.textContent.trim()); return { n: l.length, t: l[0] && l[0].textContent, by: (document.querySelector('#rmE').getAttribute('aria-describedby') || '').split(' ').filter(i => i && document.getElementById(i)?.textContent.trim()).length }; })); }
  check(em.every(x => x.n === 1 && x.by === 1 && (lang === 'en' ? /name@example/ : lang === 'pt' ? /nome@/ : /nama@/).test(x.t)), `${tag}: an empty or wrong email shows one message (${JSON.stringify(em)})`); await ev('close(),0');

  /* the bought course, the points and the certificate speak the language of the app; quiz points enter once */
  await ev("(S.plan=2,S.email='guest@example.test',S.owned&&S.owned.clear&&S.owned.clear(),0)"); const words = await p.evaluate(() => ['+50 Passed a course quiz', 'QR code with the certificate details', '30% off each course', 'You bought this course:', 'Course unlocked'].map(x => window.__ev('I18N').tr(x)));
  const src = await (await p.request.get(base + '/index.html')).text();
  check((lang === 'en' || words.every(x => !/Passed|details|off each|You bought|unlocked/.test(x))) && !/lab\|\|'QR code|You bought \$\{/.test(src), `${tag}: course, points and certificate texts are translated (${words.join(' | ').slice(0, 160)})`);
  const pts = []; await ev("(S.points=0,S.pointKeys.clear(),(hits.points||[]).length=0,0)"); for (let i = 0; i < 3; i++) { await ev("(addPoints(50,'Passed a course quiz','quiz:test'),0)"); pts.push(await ev('S.points')); }
  check(pts.join() === '50,50,50' && /addPoints\(50,'Passed a course quiz','/.test(src), `${tag}: the 50 points of a course quiz enter once (${pts})`);
  const rule = await T(await ev('chkRule()')); await ev('showShield(),0'); await p.waitForTimeout(200); check((await p.evaluate(() => document.querySelector('#sheetIn').textContent)).replace(/\s+/g, ' ').includes(rule) && /using points|[Uu]sar pontos|[Mm]enggunakan mata/.test(rule), `${tag}: the rule speaks of using points (${rule.slice(0, 80)})`); await ev('close(),0');

  /* another language in the middle of the visit: sample posts, videos and bio follow, and what a person typed stays */
  const to = lang === 'ms' ? 'en' : lang === 'pt' ? 'ms' : 'pt', own = 'Our own words stay as we typed them, #thanks';
  await ev(`(feed.unshift({id:1790000000001,by:'me',mine:1,t:'${own}',time:'now',l:0,r:0,rt:0,v:1}),rerender(),show('v-feed'),0)`); await p.waitForTimeout(150); await tap('#accBtn'); await tap(`[data-qlg="${to}"]`); await p.waitForTimeout(300);
  const lg = JSON.parse(await p.evaluate(() => { const E = window.__ev, tx = q => (document.querySelector(q) || {}).textContent.replace(/\s+/g, ' '), F = tx('#v-feed'), R = tx('#reels'), tr = E('I18N').tr, L = E('feed').filter(x => !x.mine && !x.gone), hd = t => tr(t).slice(0, 22); return JSON.stringify({ lang: E('I18N').lang, feed: E('(typeof seenPosts===\"undefined\",0)') || L.filter(x => F.includes(x.t.slice(0, 22)) !== (hd(x.t) === x.t.slice(0, 22))).length, some: L.filter(x => F.includes(hd(x.t))).length, reels: E('reels').filter(r => R.includes(tr(r.t).slice(0, 12))).length, n: E('reels').length, bio: tx('#v-me').includes(tr(E('BIO0'))), own: F.includes('Our own words stay as we typed them') }); }));
  check(lg.lang === to && !lg.feed && lg.some >= 4 && lg.reels >= 4 && lg.bio && lg.own, `${tag}: from ${lang} to ${to}, posts, videos and bio change at once, and a typed post stays (${JSON.stringify(lg)})`); await ev('close(),0');

  /* the amount to pay is in sight in the review, and the buttons of the top are larger, with 44 px of touch, on one line */
  await ev("(reviewDon(10,'sc','bramble'),0)"); await p.waitForTimeout(200); const pay = await p.evaluate(() => { const e = document.querySelector('.stkb #tipT,.stkb .stkp,#tipT').getBoundingClientRect(), k = document.elementFromPoint(e.left + e.width / 2, e.top + e.height / 2); return e.top >= 0 && e.bottom <= innerHeight && !!k && !!k.closest('.stkb'); }); await ev('close(),0'); await p.waitForTimeout(100);
  const top = await p.evaluate(() => { const o = [], B = [...document.querySelectorAll('.notice button,header button')].filter(e => e.offsetParent && e.getClientRects().length); for (const e of B) { const r = e.getBoundingClientRect(), x = r.left + r.width / 2, y = r.top + r.height / 2, hit = (a, b) => { const q = document.elementFromPoint(a, b); return !!q && (q === e || e.contains(q)); }; let u = 0, d = 0, l = 0, z = 0; while (u < 60 && hit(x, y - u - .5)) u += .5; while (d < 60 && hit(x, y + d + .5)) d += .5; while (l < 90 && hit(x - l - .5, y)) l += .5; while (z < 90 && hit(x + z + .5, y)) z += .5; const n = e.id || e.className; if (u + d < 43.5 || (l + z < 43.5 && !e.classList.contains('brand')) || l + z < 40) o.push(`${n} touch ${l + z} x ${u + d}`); if (r.height < 34 || r.left < 0 || r.right > innerWidth) o.push(`${n} drawn ${r.width} x ${r.height}`); } return o; });
  check(pay && !top.length, `${tag}: "You pay" is in sight and the top buttons are at least 34 px drawn and 44 px to touch` + (top.length ? ': ' + top.join(', ') : ` (${pay})`));
  check(!errors.length, `${tag}: no script errors` + (errors.length ? ': ' + errors.join(' | ') : ''));
  await c.close();
}


(async () => {
  await new Promise(r => server.listen(0, '127.0.0.1', r));
  const base = 'http://127.0.0.1:' + server.address().port;
  const browser = await chromium.launch(process.env.CHROME ? { executablePath: process.env.CHROME, args: ['--no-sandbox'] } : { channel: 'chrome' });
  try {
    /* ONLY=run,phone,desktop runs just those rounds; without it, all of them */
    const only = (process.env.ONLY || '').split(',').filter(Boolean), on = f => !only.length || only.includes(f.name);
    const jobs = [];
    for (const lang of ['en', 'pt', 'ms']) for (const [dark, big] of [[false, false], [true, true]]) jobs.push([lang, dark, big]);
    const one = async ([l, d, b]) => { try { await run(browser, base, l, d, b); } catch (e) { check(false, `${l} ${d ? 'dark' : 'light'}: stopped: ${String(e.message).slice(0, 300)}`); } };
    if (on(run)) await Promise.all([jobs.slice(0, 2), jobs.slice(2, 4), jobs.slice(4)].map(async list => { for (const j of list) await one(j); }));
    if (on(phone)) await Promise.all(['en', 'pt', 'ms'].map(l => phone(browser, base, l).catch(e => check(false, `${l}, second round: stopped: ${String(e.message).slice(0, 300)}`))));
    if (on(third)) await Promise.all(['en', 'pt', 'ms'].map(l => third(browser, base, l).catch(e => check(false, `${l}, third round: stopped: ${String(e.message).slice(0, 300)}`))));
    if (on(fourth)) await Promise.all(['en', 'pt', 'ms'].map(l => fourth(browser, base, l).catch(e => check(false, `${l}, fourth round: stopped: ${String(e.message).slice(0, 300)}`))));
    if (on(fifth)) await Promise.all(['en', 'pt', 'ms'].map(l => fifth(browser, base, l).catch(e => check(false, `${l}, fifth round: stopped: ${String(e.message).slice(0, 300)}`))));
    if (on(sixth)) await Promise.all(['en', 'pt', 'ms'].map(l => sixth(browser, base, l).catch(e => check(false, `${l}, shelter account: stopped: ${String(e.message).slice(0, 300)}`))));
    if (on(seventh)) await Promise.all(['en', 'pt', 'ms'].map(l => seventh(browser, base, l).catch(e => check(false, `${l}, accessibility: stopped: ${String(e.message).slice(0, 300)}`))));
    if (on(eighth)) await Promise.all(['en', 'pt', 'ms'].map(l => eighth(browser, base, l).catch(e => check(false, `${l}, one currency: stopped: ${String(e.message).slice(0, 300)}`))));
    if (on(ninth)) await Promise.all([['en', true, false], ['pt', false, false], ['ms', false, true]].map(d => ninth(browser, base, ...d).catch(e => check(false, `${d[0]}, computer, zoom: stopped: ${String(e.message).slice(0, 300)}`))));
    if (on(tenth)) await Promise.all([['en', true, false], ['pt', false, false], ['ms', false, true]].map(d => tenth(browser, base, ...d).catch(e => check(false, `${d[0]}, judges: stopped: ${String(e.message).slice(0, 300)}`))));
    if (on(eleventh)) await Promise.all([['en', 327, 610, false, false], ['pt', 1360, 600, true, false], ['ms', 327, 610, true, true], ['pt', 327, 610, false, false]].map(d => eleventh(browser, base, ...d).catch(e => check(false, `${d[0]} ${d[1]}, 2.7.3: stopped: ${String(e.message).slice(0, 300)}`))));
    if (on(twelfth)) await Promise.all([['pt', 327, 610, true, 3], ['ms', 390, 844, false, 1], ['pt', 1440, 900, true, 3, true], ['en', 360, 740, true, 1], ['pt', 1360, 600, false, 1]].map(d => twelfth(browser, base, ...d).catch(e => check(false, `${d[0]} ${d[1]}, 2.7.4: stopped: ${String(e.message).slice(0, 300)}`))));
    if (on(thirteenth)) await Promise.all([['pt', 327, 610, true, 1], ['ms', 390, 844, false, 3], ['en', 360, 740, false, 1], ['pt', 1350, 600, true, 1], ['ms', 1440, 900, false, 3], ['en', 1350, 600, false, 1, true]].map(d => thirteenth(browser, base, ...d).catch(e => check(false, `${d[0]} ${d[1]}, 2.7.5: stopped: ${String(e.message).slice(0, 300)}`))));
    if (on(fourteenth)) await Promise.all([['pt', 327, 610, false, 1], ['pt', 327, 610, true, 3], ['ms', 360, 740, false, 1], ['en', 1440, 900, false, 1], ['pt', 1350, 600, true, 1]].map(d => fourteenth(browser, base, ...d).catch(e => check(false, `${d[0]} ${d[1]}, 2.7.7: stopped: ${String(e.message).slice(0, 300)}`))));
    if (on(fifteenth)) await Promise.all([['en', 327, 610, false], ['pt', 360, 740, true], ['ms', 390, 844, false], ['pt', 1440, 900, false], ['ms', 1350, 600, true]].map(d => fifteenth(browser, base, ...d).catch(e => check(false, `${d[0]} ${d[1]}, 2.7.8: stopped: ${String(e.message).slice(0, 300)}`))));
    if (on(seventeenth)) await Promise.all([['en', 327, 610, false], ['pt', 320, 568, true], ['ms', 327, 610, true], ['pt', 1350, 600, false], ['pt', 390, 844, false]].map(d => seventeenth(browser, base, ...d).catch(e => check(false, `${d[0]} ${d[1]}, 2.8: stopped: ${String(e.message).slice(0, 300)}`))));
    if (on(eighteenth)) await Promise.all([['pt', 327, 610, false, 3], ['en', 320, 568, true, 1], ['ms', 360, 740, false, 1], ['pt', 1366, 768, true, 1], ['ms', 1024, 768, false, 3]].map(d => eighteenth(browser, base, ...d).catch(e => check(false, `${d[0]} ${d[1]}, 2.8.1: stopped: ${String(e.message).slice(0, 300)}`))));
    if (on(nineteenth)) await Promise.all([['pt', 327, 610, false, 1], ['en', 320, 568, true, 3], ['ms', 360, 740, false, 3], ['pt', 1350, 600, true, 1], ['ms', 1440, 900, false, 1]].map(d => nineteenth(browser, base, ...d).catch(e => check(false, `${d[0]} ${d[1]}, 2.8.2: stopped: ${String(e.message).slice(0, 300)}`))));
    if (on(twentieth)) await Promise.all([['pt', 327, 610, false, 1], ['en', 320, 568, true, 3], ['ms', 320, 640, false, 1], ['ms', 360, 740, true, 3], ['pt', 1350, 600, true, 1], ['en', 1440, 900, false, 1]].map(d => twentieth(browser, base, ...d).catch(e => check(false, `${d[0]} ${d[1]}, 2.8.3: stopped: ${String(e.message).slice(0, 300)}`))));
    if (on(sixteenth)) await Promise.all([['en', 327, 610, false], ['pt', 360, 740, true], ['ms', 390, 844, false], ['pt', 1440, 900, false], ['ms', 1350, 600, true]].map(d => sixteenth(browser, base, ...d).catch(e => check(false, `${d[0]} ${d[1]}, 2.7.9: stopped: ${String(e.message).slice(0, 300)}`))));
    if (on(desktop)) await Promise.all([['en', 1024, 768, false], ['pt', 1366, 768, true], ['ms', 1440, 900, false]].map(d => desktop(browser, base, ...d).catch(e => check(false, `${d[0]}, computer: stopped: ${String(e.message).slice(0, 300)}`))));
  } finally { await browser.close(); server.close(); }
  console.log(failed ? `${failed} FAILED` : 'All browser checks passed');
  process.exit(failed ? 1 : 0);
})();
