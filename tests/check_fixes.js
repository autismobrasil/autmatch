// Checks the fixes from the review on 16 December: video badges, donation split legend,
// donut caption, premium plan contrast, open communities, live and story rings, and the logo button.
// Run from the repository root: npm install && node tests/check_fixes.js
const fs = require('fs');
const path = require('path');
const { JSDOM } = require('jsdom');

const html = fs.readFileSync(path.join(__dirname, '..', 'index.html'), 'utf8')
  .replace('const S={', 'window.__ev=s=>eval(s);const S={');
let failed = 0;
const check = (ok, what) => { console.log((ok ? 'PASS ' : 'FAIL ') + what); if (!ok) failed++; };
const wait = ms => new Promise(r => setTimeout(r, ms));

const WANT = {
  en: { watched: 'Watched: +2 points earned', vis: 'Communities: read, join and post', create: 'Start your own community', cap: 'Example share to shelters' },
  pt: { watched: 'Assistido: +2 pontos ganhos', vis: 'Comunidades: ler, entrar e postar', create: 'Crie sua própria comunidade', cap: 'Parte de exemplo para os abrigos' },
  ms: { watched: 'Ditonton: +2 mata diperoleh', vis: 'Komuniti: baca, sertai dan hantar', create: 'Mulakan komuniti anda sendiri', cap: 'Bahagian contoh untuk rumah perlindungan' }
};

async function run(lang) {
  const errors = [];
  const dom = new JSDOM(html, {
    url: 'https://example.test/', runScripts: 'dangerously', pretendToBeVisual: true,
    beforeParse(w) {
      if (lang !== 'en') w.localStorage.setItem('autmatch.lang', lang);
      w.localStorage.setItem('autmatch.community', 'on');
      w.fetch = () => Promise.reject(new Error('no network in tests'));
      w.addEventListener('error', e => errors.push(e.message));
    }
  });
  const w = dom.window, d = w.document, W = WANT[lang];
  await wait(40);
  w.__ev("document.getElementById('splash').hidden=true;S.entered=true;S.user={n:'Test Guest',h:'@test',av:'#FF5A5F',city:'Penang'};S.email='guest@example.test';S.plan=0;try{close()}catch(e){}");
  const ev = (code, label) => { try { return w.__ev(code); } catch (e) { errors.push(label + ': ' + e.message); } };

  // 1. Video badges sit in one stack, nothing positioned on its own at the top.
  ev("show('reels')", 'reels'); await wait(60);
  const reels = [...d.querySelectorAll('#reels .reel[data-reel]')];
  check(reels.length > 0 && reels.every(r => r.querySelector('.rbad .wl') && r.querySelector('.rbad .rtags .simtag') && r.querySelector('.rbad .rtags .shieldtag')),
    `${lang}: every video has its badges in one stack (${reels.length} videos)`);
  check(reels.every(r => !r.querySelector(':scope > .simtag, :scope > .wl, :scope > .shieldtag')), `${lang}: no video badge is placed on its own`);
  const css = [...d.querySelectorAll('style')].map(s => s.textContent).join('\n');
  check(!/\.reel \.genb\{top/.test(css) && !/\.reel \.simtag\{position:absolute/.test(css), `${lang}: the old overlapping badge positions are gone`);
  check(/\.reel::before\{[^}]*linear-gradient/.test(css), `${lang}: the top of each video has a dark shade so the badges and tabs stay readable`);
  check(ev("I18N.tr('Watched: +2 points earned')", 'tr') === W.watched, `${lang}: "Watched: +2 points earned" shows as "${W.watched}"`);

  // 2. The donation split bar has no text inside; the labels sit in a legend under it.
  ev("donateSheet('hp')", 'donation sheet'); await wait(60);
  const bars = [...d.querySelectorAll('.split')];
  check(bars.length > 0 && bars.every(b => b.textContent.trim() === '' && b.nextElementSibling && b.nextElementSibling.classList.contains('splitk')),
    `${lang}: the split bar holds no text and has a legend under it (${bars.length})`);
  ev('close()', 'close');

  // 2b. The donut chart keeps only "~70%" in its hole; the caption sits under the ring.
  const dhtml = ev('donHTML(false)', 'donHTML');
  const box = d.createElement('div'); box.innerHTML = dhtml;
  const hole = box.querySelector('.donut span'), cap = box.querySelector('.donut + .donutcap');
  check(!!hole && hole.textContent.trim() === '~70%' && !hole.querySelector('small'), `${lang}: the donut hole holds only "~70%"`);
  const capTxt = cap ? ev('I18N.tr(' + JSON.stringify(cap.textContent) + ')', 'tr cap') : '';
  check(!!cap && capTxt === W.cap, `${lang}: the donut caption sits under the ring as "${W.cap}"`);
  check(box.querySelectorAll('.legend i').length === 3, `${lang}: all 3 donut colours are named in the legend`);

  // 3. Premium plan card: the green example line and check marks use a light green on the dark card.
  check(/\.plan\.prem \.give\{color:#6EE7B7\}/.test(css) && /\.plan\.prem li::before\{color:#6EE7B7\}/.test(css), `${lang}: the Guardian card's green text is readable on dark`);
  ev("showPlans()", "plans"); await wait(60);
  const txt = d.body.textContent.replace(/\s+/g, ' ');
  check(txt.includes(W.vis), `${lang}: the Visitor plan lists communities`);

  // 4. Communities open on the Visitor plan; creating one is a paid extra.
  ev("show('v-com');renderCom()", 'communities'); await wait(60);
  const comText = d.querySelector('#v-com').textContent;
  check(comText.includes(W.create) && !!d.querySelector('#v-com .lock'), `${lang}: the communities page offers "create" with a lock on Visitor`);
  ev("openCommunity('first')", 'open community'); await wait(60);
  check(!!d.querySelector('#sheetIn form[data-topic]'), `${lang}: a Visitor can open a community and reply`);
  ev("close();S.plan=1;communities[0].topics[0].posts.push(['You','A real reply from a test, long enough.']);openCommunity('first')", 'paid post'); await wait(60);
  const mine = d.querySelector('#sheetIn .rp.hlt .pbadge');
  check(!!mine, `${lang}: on a paid plan your posts get a highlight and a plan badge`);
  ev("close();renderCom()", 'renderCom'); await wait(40);
  const nb = d.querySelector('#v-com [data-newcom]');
  check(!!nb, `${lang}: Social can create a community`);
  if (nb) {
    nb.click(); await wait(40);
    const f = d.querySelector('#ncF');
    if (f) { f.elements.n.value = 'Test walkers'; f.elements.d.value = 'A test community for morning walks.'; f.dispatchEvent(new w.Event('submit', { bubbles: true, cancelable: true })); }
    await wait(60);
    check(ev("communities[0].n", 'new') === 'Test walkers' && ev("S.joined.has(communities[0].id)", 'joined'), `${lang}: a new community is created and joined`);
  }
  ev('close()', 'close');

  // 5. Stories: live has a red ring and a round badge with no text; unseen rings are colored, seen ones turn grey and are saved.
  ev("show('v-feed');renderFeed()", 'feed'); await wait(60);
  const live = d.querySelector('.story[data-live]');
  check(!!live && !!live.querySelector('.ringed.live') && !!live.querySelector('.lvd svg') && !live.querySelector('.lv'), `${lang}: a live account shows a red ring and a round live badge, no written word`);
  check(!!live && live.querySelector('.n').textContent.trim().length > 0, `${lang}: the live account's name shows under the avatar`);
  check(!/:root\.calm \.ringed[,{]/.test(css), `${lang}: unseen story rings keep their colors in calm mode`);
  const st0 = d.querySelector('.story[data-story="0"] .ringed');
  check(!!st0 && !st0.classList.contains('seen'), `${lang}: an unseen story has the colored ring`);
  ev("openStory(0)", 'story'); await wait(40); ev('closeFs()', 'closeFs'); await wait(60);
  const st0b = d.querySelector('.story[data-story="0"] .ringed');
  const saved = JSON.parse(w.localStorage.getItem('autmatch.demo.v2') || '{}');
  check(!!st0b && st0b.classList.contains('seen') && Array.isArray(saved.seen) && saved.seen.includes(0), `${lang}: a watched story turns grey and is remembered`);

  // 6. The logo goes back to the home screen.
  const brand = d.querySelector('header .brand');
  check(!!brand && brand.tagName === 'BUTTON' && brand.hasAttribute('data-home'), `${lang}: the logo is a button`);
  ev("show('v-com')", 'away'); await wait(40);
  if (brand) brand.click();
  await wait(60);
  check(d.querySelector('#t-sponsor').getAttribute('aria-selected') === 'true', `${lang}: clicking the logo opens the first tab`);
  const lab = brand && brand.getAttribute('aria-label');
  check(lang === 'en' ? lab === 'AutMatch, back to the home screen' : lab && lab !== 'AutMatch, back to the home screen', `${lang}: the logo has a translated label (${lab})`);

  check(errors.length === 0, `${lang}: no errors` + (errors.length ? ': ' + errors.join(' | ') : ''));
  w.close();
}

(async () => {
  for (const lang of ['en', 'pt', 'ms']) await run(lang);
  if (failed) { console.log(failed + ' check(s) failed'); process.exit(1); }
  console.log('All fix checks passed');
})();
