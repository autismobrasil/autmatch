// Checks the fixes from the review on 16 December: video badges, donation split legend,
// donut caption, pet card buttons, sort menu, chat calls and emoji, search and hashtags, Communities tab, premium plan contrast, open communities, live and story rings, and the logo button.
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
  en: { watched: 'Watched: +2 points earned', vis: 'Communities: read, join and post', create: 'Start your own community', cap: 'Example share to shelters', sort: 'Most relevant|Newest listings|Oldest listings', listed: 'days ago', local: 'worked out on your device', emo: 'Add an emoji', voice: 'Love your voice note! (sample reply)', search: 'Search', ph: 'Search pets, shelters, posts and videos', dogWord: 'dog', none: 'Nothing found', com: 'Communities', more: 'More', club: 'Club', abuse: 'Abuse protection', photo: 'Upload a photo', photoNote: 'stays on this device only', earn: 'How to earn points' },
  pt: { watched: 'Assistido: +2 pontos ganhos', vis: 'Comunidades: ler, entrar e postar', create: 'Crie sua própria comunidade', cap: 'Parte de exemplo para os abrigos', sort: 'Relevantes|Mais recentes|Mais antigos', listed: 'Anunciado há', local: 'calculada no seu aparelho', emo: 'Adicionar um emoji', voice: 'Adorei seu áudio! (resposta de exemplo)', search: 'Buscar', ph: 'Buscar pets, abrigos, posts e vídeos', dogWord: 'cachorro', none: 'Nada encontrado', com: 'Comunidades', more: 'Mais', club: 'Clube', abuse: 'Proteção contra abuso', photo: 'Enviar foto', photoNote: 'fica só neste aparelho', earn: 'Como ganhar pontos' },
  ms: { watched: 'Ditonton: +2 mata diperoleh', vis: 'Komuniti: baca, sertai dan hantar', create: 'Mulakan komuniti anda sendiri', cap: 'Bahagian contoh untuk rumah perlindungan', sort: 'Paling relevan|Iklan terbaru|Iklan terlama', listed: 'hari lalu', local: 'dikira pada peranti anda', emo: 'Tambah emoji', voice: 'Suka nota suara anda! (balasan contoh)', search: 'Cari', ph: 'Cari haiwan, rumah perlindungan, hantaran dan video', dogWord: 'anjing', none: 'Tiada hasil', com: 'Komuniti', more: 'Lagi', club: 'Kelab', abuse: 'Perlindungan penyalahgunaan', photo: 'Muat naik foto', photoNote: 'kekal di peranti ini sahaja', earn: 'Cara memperoleh mata' }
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

  // 2c. Pet cards in Adopt: all actions in two rows, labels kept on one line.
  ev("S.adoptView='pets';renderAdopt()", 'adopt'); await wait(40);
  const cards = [...d.querySelectorAll('#v-adopt .pcard')];
  check(cards.length > 0 && cards.every(c => {
    const rows = c.querySelectorAll('.body > .pact');
    return rows.length === 2 && rows[0].querySelector('[data-sponsor]') && rows[0].querySelectorAll('[data-int]').length === 2
      && rows[1].querySelector('[data-don]') && rows[1].querySelector('[data-save]') && rows[1].querySelector('[data-visit]')
      && !c.querySelector('.fund [data-sponsor]');
  }), `${lang}: each pet card has its actions in two rows (${cards.length} cards)`);
  check(/\.pcard \.pact \.btn,\.pcard \.pact button\{[^}]*white-space:nowrap/.test(css) && /min-height:44px;padding:0 12px;font-size:\.8rem/.test(css), `${lang}: card buttons are smaller, keep 44 px and one line`);

  // 2d. Sort menu on the Adopt pet list, and the plain-language line about scores.
  const sel = d.querySelector('#v-adopt select[data-asort]');
  check(!!sel && [...sel.options].map(o => o.value).join() === 'rel,new,old' && [...sel.options].map(o => o.textContent).join('|') === W.sort,
    `${lang}: the pet list has a sort menu: ${W.sort}`);
  check(!d.querySelector('#v-adopt [data-af="wait"]'), `${lang}: the "Waiting longest" chip is gone (the sort menu covers it)`);
  const days = () => [...d.querySelectorAll('#v-adopt .pcard')].map(c => ev("listedOf(petOf(" + JSON.stringify(c.querySelector('[data-visit]').dataset.visit) + "))", 'days'));
  sel.value = 'old'; sel.dispatchEvent(new w.Event('change', { bubbles: true })); await wait(40);
  const o = days(); check(o.length > 1 && o.every((x, i) => i === 0 || o[i - 1] >= x), `${lang}: "oldest" puts the longest-listed pets first (${o.slice(0, 3).join(', ')}…)`);
  const sel2 = d.querySelector('#v-adopt select[data-asort]'); sel2.value = 'new'; sel2.dispatchEvent(new w.Event('change', { bubbles: true })); await wait(40);
  const nw = days(); check(nw.every((x, i) => i === 0 || nw[i - 1] <= x), `${lang}: "newest" puts the latest pets first`);
  const lst = d.querySelector('#v-adopt .pcard .lstd');
  check(!!lst && lst.textContent.includes(W.listed), `${lang}: each card says how long ago the pet was listed ("${lst && lst.textContent}")`);
  const vt = d.querySelector('#v-adopt').textContent;
  check(!vt.includes('aiModel.js') && vt.includes(W.local), `${lang}: the line about scores is in plain words, with no file name`);
  ev("S.adoptSort='rel'", 'reset');

  // 2e. Chat: calls open above the chat window, emoji picker, translated voice reply.
  ev('showChat(0)', 'chat'); await wait(40);
  for (const kind of ['cvideo', 'cvoice']) {
    d.querySelector('#sheetIn [data-' + kind + ']').click(); await wait(20);
    const fs = d.querySelector('#fs');
    check(!fs.hidden && fs.classList.contains('oncall') && /\.fs\.oncall\{z-index:80\}/.test(css) && /\.sheet\{z-index:60\}/.test(css),
      `${lang}: the ${kind === 'cvideo' ? 'video' : 'voice'} call opens above the chat window`);
    fs.querySelector('[data-cend]').click(); await wait(20);
    check(fs.hidden && !fs.classList.contains('oncall') && !d.querySelector('#sheet').hidden, `${lang}: ending the call goes back to the chat`);
  }
  const eb = d.querySelector('#sheetIn [data-cemo]'), ep = d.querySelector('#emop');
  check(!!eb && !!ep && ep.hidden && eb.getAttribute('aria-label') === W.emo, `${lang}: the chat has an emoji button ("${eb && eb.getAttribute('aria-label')}")`);
  eb.click(); await wait(10);
  const si = d.querySelector('#si'); si.value = 'Hi ';
  ep.querySelector('[data-emo="🐶"]').click();
  check(!ep.hidden && si.value === 'Hi 🐶', `${lang}: tapping an emoji adds it to the message`);
  check(ev("I18N.tr('Love your voice note! (sample reply)')", 'tr') === W.voice, `${lang}: the reply to a voice note shows as "${W.voice}"`);
  ev('close()', 'close chat');

  // 2f. Search: magnifier in the header, results by type, clickable hashtags.
  const sb = d.querySelector('header #searchBtn');
  check(!!sb && sb.getAttribute('aria-label') === W.search, `${lang}: the header has a search button ("${sb && sb.getAttribute('aria-label')}")`);
  sb.click(); await wait(20);
  const qS = d.querySelector('#qS');
  check(!!qS && qS.getAttribute('placeholder') === W.ph && d.querySelectorAll('#qR [data-hsearch]').length >= 5, `${lang}: search opens with a box and popular hashtags`);
  qS.value = 'harbour'; qS.dispatchEvent(new w.Event('input', { bubbles: true })); await wait(20);
  check(!!d.querySelector('#qR [data-person="hp"]') && !!d.querySelector('#qR [data-meet="kopi"]'), `${lang}: searching "harbour" finds the shelter and its pets`);
  qS.value = W.dogWord; qS.dispatchEvent(new w.Event('input', { bubbles: true })); await wait(20);
  check(d.querySelectorAll('#qR [data-meet]').length >= 3, `${lang}: searching "${W.dogWord}" in this language finds dogs`);
  qS.value = 'zzqx'; qS.dispatchEvent(new w.Event('input', { bubbles: true })); await wait(20);
  check(d.querySelector('#qR').textContent.includes(W.none), `${lang}: an empty search says nothing was found`);
  ev('close()', 'close search');
  ev("show('v-feed')", 'feed'); await wait(30);
  const tag = d.querySelector('#v-feed button.tag[data-hsearch="#adoptdontshop"]');
  check(!!tag, `${lang}: hashtags in posts are buttons`);
  tag.click(); await wait(20);
  const q2 = d.querySelector('#qS');
  check(!!q2 && q2.value === '#adoptdontshop' && d.querySelectorAll('#qR [data-gopost]').length > 0 && d.querySelectorAll('#qR [data-goreel]').length > 0,
    `${lang}: tapping a hashtag opens search with it, showing posts and videos`);
  d.querySelector('#qR [data-gopost]').click(); await wait(20);
  check(d.querySelector('#sheet').hidden && !d.querySelector('#v-feed').hidden && !!d.querySelector('#v-feed .post.flash'), `${lang}: a post result opens the feed at that post`);

  // 2g. Communities has its own tab on desktop; on a phone it sits in "More".
  const tc = d.querySelector('nav #t-com'), tm = d.querySelector('nav #t-more');
  check(!!tc && tc.textContent.trim() === W.com && !!tm && tm.textContent.trim() === W.more, `${lang}: the menu has "${W.com}" and, on phones, "${W.more}"`);
  check(/#t-learn,#t-com,#t-club\{display:none\}/.test(css) && /\(min-width:1024px\)\{\n html:where\(:not\(\.asphone\)\) #t-learn,html:where\(:not\(\.asphone\)\) #t-com,html:where\(:not\(\.asphone\)\) #t-club\{display:flex\}\n html:where\(:not\(\.asphone\)\) #t-more\{display:none\}/.test(css),
    `${lang}: Learn and Communities show in the side menu on wide screens, and in More on phones`);
  tc.click(); await wait(20);
  check(!d.querySelector('#v-com').hidden && tc.getAttribute('aria-selected') === 'true' && !d.querySelector('#v-com .seg[aria-label="Learn"]'), `${lang}: the Communities tab opens communities on its own`);
  tm.click(); await wait(20);
  check(!!d.querySelector('#sheetIn [data-go="v-com"]') && !!d.querySelector('#sheetIn [data-go="v-courses"]'), `${lang}: More lists Communities and Learn`);
  d.querySelector('#sheetIn [data-go="v-courses"]').click(); await wait(20);
  check(!d.querySelector('#v-courses').hidden && tm.getAttribute('aria-selected') === 'true', `${lang}: More shows as selected while in Learn`);
  ev("show('v-sponsor')", 'home');

  // 2h. Club: its own tab before Profile on wide screens and in More on phones, with points, levels, badges and coupons.
  const tabs = [...d.querySelectorAll('nav [role=tab]')].map(b => b.id);
  check(tabs.indexOf('t-club') === tabs.indexOf('t-com') + 1 && tabs.indexOf('t-club') < tabs.indexOf('t-me'), `${lang}: Club sits after Communities and before Profile`);
  const tcl = d.querySelector('nav #t-club');
  check(!!tcl && tcl.textContent.trim() === W.club, `${lang}: the menu item reads "${W.club}"`);
  tm.click(); await wait(20);
  const mc = d.querySelector('#sheetIn [data-go="v-club"]');
  check(!!mc, `${lang}: More lists the Club`);
  mc.click(); await wait(30);
  const vc = d.querySelector('#v-club');
  check(!vc.hidden && d.querySelector('#sheet').hidden && tm.getAttribute('aria-selected') === 'true', `${lang}: More opens the Club and shows as selected`);
  check(vc.textContent.includes(W.earn) && !!vc.querySelector('.meter') && vc.querySelectorAll('.clbad .chip').length === 4 && !!vc.querySelector('[data-coupon]') && !!vc.querySelector('[data-redeempts]'), `${lang}: the Club shows points, levels, badges, coupons and redeem`);
  check(!d.querySelector('#v-me .seg [data-mev="club"]'), `${lang}: the Club is no longer hidden inside Profile`);
  vc.querySelector('[data-setgo="shield"]').click(); await wait(30);
  const sh = d.querySelector('#sheet');
  check(!sh.hidden && sh.textContent.includes(W.abuse) && !!sh.querySelector('[data-go="v-club"]'), `${lang}: the Club links to "${W.abuse}" and back`);
  ev('close()', 'close');
  check(!d.querySelector('#shieldBtn'), `${lang}: the shield icon left the top bar`);
  ev("S.setPage='main';show('v-set')", 'settings'); await wait(30);
  check(!!d.querySelector('#v-set [data-setgo="shield"]'), `${lang}: Settings > Privacy and safety opens abuse protection`);
  ev('judgeSheet()', 'judges'); await wait(30);
  check(!!d.querySelector('#sheetIn [data-setgo="shield"]'), `${lang}: For judges opens abuse protection`);
  ev("close();show('v-sponsor')", 'home');

  // 2i. Profile photo: sign-up and Account center offer camera or gallery; the photo stays on the device.
  ev("OB.step=2;$('#splash').hidden=false;obDraw()", 'profile step'); await wait(30);
  const op = d.querySelector('#obPhoto');
  const opTxt = op ? op.closest('label').textContent.trim() : '';
  check(!!op && op.type === 'file' && op.accept === 'image/*' && !op.hasAttribute('capture') && opTxt === W.photo && d.querySelector('#splash').textContent.includes(W.photoNote), `${lang}: sign-up offers "${W.photo}" (camera or gallery) and says the photo stays on the device`);
  const okUrl = 'data:image/jpeg;base64,/9j/AAAA';
  check(ev("photoAv('data:image/svg+xml;base64,AAAA')+photoAv('javascript:alert(1)')+photoAv('data:image/jpeg;base64,AA\"onerror=x')", 'photoAv bad') === '' && ev('photoAv(' + JSON.stringify(okUrl) + ')', 'photoAv ok').includes('class="avimg"'), `${lang}: only a JPEG photo made on the device is shown`);
  ev('OB.d.photo=' + JSON.stringify(okUrl) + ';OB.d.av=-1;obDraw()', 'photo tile'); await wait(20);
  const tile = d.querySelector('#splash .avpick [data-av="-1"]');
  check(!!tile && tile.getAttribute('aria-pressed') === 'true' && !!tile.querySelector('img.avimg'), `${lang}: the chosen photo shows first and selected`);
  ev("OB.d.photo=undefined;OB.d.av=0;$('#splash').hidden=true", 'reset ob');
  ev("S.setPage='account';show('v-set');renderSet()", 'account'); await wait(30);
  const ap = d.querySelector('#v-set #accPhoto');
  check(!!ap && ap.accept === 'image/*', `${lang}: Account center can change the profile photo`);
  ev("S.setPage='main';show('v-sponsor')", 'home');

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
