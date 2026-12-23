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
const readme = fs.readFileSync(path.join(__dirname, '..', 'README.md'), 'utf8');
const mjson = fs.readFileSync(path.join(__dirname, '..', 'model', 'model-lgbm.json'), 'utf8');
check(!/being confirmed|em confirmação|sedang disahkan|Rule 4b|explicitly provided/.test(html + readme + mjson), 'data terms: no "being confirmed" or old rule quote in the app, README or model file');
check(/Section 4 \(4\.a, 4\.b\)/.test(readme) && /non-commercial/.test(readme) && /Section 4 \(4\.a, 4\.b\)/.test(mjson) && /non-commercial/.test(html), 'data terms: Section 4 (4.a, 4.b), non-commercial use, in the app, README and model file');

const WANT = {
  en: { watched: 'Watched: +2 points earned', vis: 'Communities: read, join and post', create: 'Start your own community', cap: 'Example share to shelters', sort: 'Relevant|Newest|Oldest', listed: 'days ago', local: 'Scores stay on your device', emo: 'Add an emoji', voice: 'Love your voice note! (sample reply)', search: 'Search', ph: 'Search pets, posts and more', dogWord: 'dog', none: 'Nothing found', com: 'Communities', more: 'More', club: 'Club', abuse: 'Abuse protection', photo: 'Upload a photo', photoNote: 'stays on this device only', earn: 'How to earn points', spShort: 'The AI shows which pets may wait longest.', how: 'How is it calculated?', riskW: 'risk of', about: 'About' },
  pt: { watched: 'Assistido: +2 pontos ganhos', vis: 'Comunidades: ler, entrar e postar', create: 'Crie sua própria comunidade', cap: 'Parte de exemplo para os abrigos', sort: 'Relevantes|Mais recentes|Mais antigos', listed: 'há ', local: 'As notas ficam no seu aparelho', emo: 'Adicionar um emoji', voice: 'Adorei seu áudio! (resposta de exemplo)', search: 'Buscar', ph: 'Buscar pets, posts e mais', dogWord: 'cachorro', none: 'Nada encontrado', com: 'Comunidades', more: 'Mais', club: 'Clube', abuse: 'Proteção contra abuso', photo: 'Enviar foto', photoNote: 'fica só neste aparelho', earn: 'Como ganhar pontos', spShort: 'A IA mostra quem corre mais risco de esperar muito.', how: 'Como é calculado?', riskW: 'risco de', about: 'Cerca de' },
  ms: { watched: 'Ditonton: +2 mata diperoleh', vis: 'Komuniti: baca, sertai dan hantar', create: 'Mulakan komuniti anda sendiri', cap: 'Bahagian contoh untuk rumah perlindungan', sort: 'Relevan|Terbaru|Terlama', listed: 'hari lalu', local: 'Skor kekal pada peranti anda', emo: 'Tambah emoji', voice: 'Suka nota suara anda! (balasan contoh)', search: 'Cari', ph: 'Cari haiwan dan lain-lain', dogWord: 'anjing', none: 'Tiada hasil', com: 'Komuniti', more: 'Lagi', club: 'Kelab', abuse: 'Perlindungan penyalahgunaan', photo: 'Muat naik foto', photoNote: 'kekal di peranti ini sahaja', earn: 'Cara memperoleh mata', spShort: 'AI menunjukkan haiwan yang mungkin paling lama menunggu.', how: 'Bagaimana ia dikira?', riskW: 'risiko', about: 'Kira-kira' }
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
  w.HTMLElement.prototype.scrollTo = function (o) { this.scrollTop = o && o.top || 0; }; // jsdom has no scrollTo on elements
  w.__ev("document.getElementById('splash').hidden=true;S.entered=true;S.user={n:'Test Guest',h:'@test',av:'#FF5A5F',city:'Penang'};S.email='guest@example.test';S.plan=0;try{close()}catch(e){}");
  const ev = (code, label) => { try { return w.__ev(code); } catch (e) { errors.push(label + ': ' + e.message); } };

  // 1. Video badges sit in one stack, nothing positioned on its own at the top.
  ev("show('reels')", 'reels'); await wait(60);
  const reels = [...d.querySelectorAll('#reels .reel[data-reel]')];
  check(reels.length > 0 && reels.every(r => !r.querySelector('.wl, .simtag, .shieldtag, .rtags')),
    `${lang}: videos have no badge strip over the picture (${reels.length} videos)`);
  check(reels.every(r => !r.querySelector('.pet.phf') || r.querySelector(':scope > .genb[aria-label]')), `${lang}: videos with an AI photo carry the AI mark`);
  check(reels.every(r => !r.querySelector('.side [data-cc]')), `${lang}: captions are in the video menu, not in the side column`);
  const css = [...d.querySelectorAll('style')].map(s => s.textContent).join('\n');
  check(!/\.reel \.genb\{top/.test(css) && !/\.reel \.simtag\{position:absolute/.test(css), `${lang}: the old overlapping badge positions are gone`);
  check(/\.reel::before\{[^}]*linear-gradient/.test(css), `${lang}: the top of each video has a dark shade so the badges and tabs stay readable`);
  check(ev("I18N.tr('Watched: +2 points earned')", 'tr') === W.watched, `${lang}: "Watched: +2 points earned" shows as "${W.watched}"`);

  // 2. The donation split bar has no text inside; the labels sit in a legend under it.
  ev("reviewDon(5,'hp')", 'donation review'); await wait(60);
  const bars = [...d.querySelectorAll('.split')];
  check(bars.length > 0 && bars.every(b => b.textContent.trim() === '' && b.nextElementSibling && b.nextElementSibling.matches('ul.spl') && b.nextElementSibling.children.length >= 2) && d.querySelectorAll('#sheetIn .spl > li').length === 2,
    `${lang}: the split bar holds no text and has a legend under it (${bars.length})`);
  ev('close()', 'close');

  // 2c. Pet cards in Adopt: all actions in two rows, labels kept on one line.
  ev("S.adoptView='pets';renderAdopt()", 'adopt'); await wait(40);
  const cards = [...d.querySelectorAll('#v-adopt .pcard')];
  check(cards.length > 0 && cards.every(c => {
    const rows = c.querySelectorAll('.body > .pact');
    return rows.length === 2 && rows[0].querySelector('[data-sponsor]') && rows[0].querySelector('[data-visit]')
      && rows[1].querySelectorAll('[data-int]').length === 2 && [...rows[1].querySelectorAll('[data-int]')].every(b => b.getAttribute('aria-label') && !b.textContent.replace('👍', '').trim()) && rows[1].querySelector('[data-person]') && rows[1].querySelector('[data-save]')
      && c.querySelector('.pch > .pcn + .pcshw [data-person] + .vchk') && c.querySelectorAll('.pcc .chip').length >= 3
      && c.querySelector('.pcd') && c.querySelector('.rpl[data-rpl][aria-label]')
      && !c.querySelector('.fund [data-sponsor]');
  }), `${lang}: each pet card has its actions in two rows (${cards.length} cards)`);
  check(/\.pcard \.pact \.btn,\.pcard \.pact button\{[^}]*white-space:nowrap/.test(css) && /min-height:44px;padding:0 12px;font-size:\.8rem/.test(css), `${lang}: card buttons are smaller, keep 44 px and one line`);

  // 2c2. A Donate or Sponsor button on a pet's card opens that pet, for every pet and on every screen that has one.
  {
    const fund = n => ({ en: n + '’s care fund', pt: 'Fundo de cuidados de ' + n, ms: 'Dana jagaan ' + n })[lang];
    const wrong = [], rec = [], ids = ev('pets.filter(p=>!isAdopted(p.id)&&!p.invalid).map(p=>p.id+"|"+p.Name)', 'pets');
    const pick = () => [...d.querySelectorAll('#sheetIn .dnp')].some(e => e.textContent.includes('✦'));
    const opens = async (where, el, id, name) => {
      if (!el) { wrong.push(where + ' ' + name + ': no button'); return; }
      el.click(); await wait(5);
      const amt = d.querySelector('#sheetIn [data-amt]');
      if (!d.querySelector('#sheetIn .spns') || !d.querySelector('#sheetIn .spns').textContent.includes(fund(name)) || pick() || !amt || amt.dataset.pet !== id) wrong.push(where + ' ' + name);
      else { amt.click(); await wait(5); if (ev('S.donRev.pet', 'rev') !== id || !d.querySelector('#sheetIn .donto').textContent.includes(name)) wrong.push(where + ' review ' + name); }
      ev('close()', 'close'); await wait(5);
    };
    for (const x of ids) {
      const [id, name] = x.split('|');
      await opens('Adopt', d.querySelector(`#v-adopt .pmain [data-sponsor="${id}"]`), id, name);
      ev(`meetPet('${id}')`, 'pet page'); await wait(5);
      await opens('pet page', d.querySelector('#sheetIn .stkb [data-don],#sheetIn .stkb [data-sponsor]'), id, name);
      if (d.querySelector(`#v-adopt [data-rpl][aria-label]`) && !/^(Wait risk|Risco de espera|Risiko menunggu): \d+%$/.test(d.querySelector(`#v-adopt .pmain [data-sponsor="${id}"]`).closest('.pcard').querySelector('.rpl').textContent.trim())) rec.push(name);
    }
    check(ids.length === 12 && !wrong.length, `${lang}: Donate opens the pet of the card, for all ${ids.length} pets, up to the review` + (wrong.length ? ': ' + wrong.join(', ') : ''));
    check(!rec.length, `${lang}: the badge of every pet says it is the wait risk` + (rec.length ? ': ' + rec.join(', ') : ''));
    const seen = new Set(), off = [];
    ev("show('v-ai')", 'match'); await wait(40);
    for (let i = 0; i < 12; i++) {
      const h = d.querySelector('#v-ai .mc h3'), x = h && ids.find(q => h.textContent.trim().startsWith(q.split('|')[1])); if (!x) break;
      seen.add(x); d.querySelector('#qd').click(); await wait(5);
      if (!d.querySelector('#sheetIn .spns') || !d.querySelector('#sheetIn .spns').textContent.includes(fund(x.split('|')[1]))) off.push(x);
      ev('close()', 'close'); ev("document.querySelector('#no').click()", 'pass'); await wait(320);
    }
    check(seen.size >= 5 && !off.length, `${lang}: Donate in Match opens the pet on the card (${seen.size} pets)` + (off.length ? ': ' + off.join(', ') : ''));
    ev("donateSheet('kc')", 'shelter'); await wait(20);
    const names = [...d.querySelectorAll('#shSel option')].map(o => o.textContent.trim());
    check(pick() && names.some(n => n.startsWith('Little')) && !names.some(n => /Pouco|Sedikit/.test(n)), `${lang}: a gift to a shelter keeps the AI pick, and shelter names are not translated (${names.join(', ')})`);
    ev("close();S.adoptView='pets';show('v-adopt');renderAdopt()", 'adopt'); await wait(40);
  }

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

  // 2g. Communities has its own tab on desktop; on a phone it sits in More (2.6.7).
  const tc = d.querySelector('nav #t-com'), tme = d.querySelector('nav #t-me');
  const tmo = d.querySelector('nav #t-more');
  const openMenu = async () => { ev("show('v-feed')", 'home'); await wait(30); tmo.click(); await wait(20); };
  const phoneTabs = [...d.querySelectorAll('nav button')].map(b => b.id).filter(id => !['t-learn', 't-com', 't-club', 't-shelters', 't-reels', 't-judge'].includes(id));
  check(!!tc && tc.textContent.trim() === W.com && !!tmo && tmo.textContent.trim() === W.more, `${lang}: the side menu has "${W.com}" and the phone bar has "${W.more}"`);
  check(phoneTabs.join() === 't-home,t-match,t-don,t-adopt,t-more,t-me', `${lang}: the phone bar has 6 tabs: Home, Match, Donate, Adopt, More, Profile (${phoneTabs.join()})`);
  check(/#t-learn,#t-com,#t-club,#t-shelters,#t-reels\{display:none\}/.test(css) && /\(min-width:1024px\)\{\n html:where\(:not\(\.asphone\)\) #t-learn,html:where\(:not\(\.asphone\)\) #t-com,html:where\(:not\(\.asphone\)\) #t-club,html:where\(:not\(\.asphone\)\) #t-shelters,html:where\(:not\(\.asphone\)\) #t-reels\{display:flex\}/.test(css),
    `${lang}: Learn and Communities show in the side menu on wide screens, and in More on phones`);
  tc.click(); await wait(20);
  check(!d.querySelector('#v-com').hidden && tc.getAttribute('aria-selected') === 'true' && !d.querySelector('#v-com .seg[aria-label="Learn"]'), `${lang}: the Communities tab opens communities on its own`);
  await openMenu();
  check(!!d.querySelector('#sheetIn [data-go="v-com"]') && !!d.querySelector('#sheetIn [data-go="v-courses"]'), `${lang}: More lists Communities and Learn`);
  check(!!d.querySelector('#sheetIn [data-go="v-shelters"]') && d.querySelector('#sheetIn .srow').dataset.go === 'v-shelters', `${lang}: Shelters comes first in More`);
  d.querySelector('#sheetIn [data-go="v-courses"]').click(); await wait(20);
  check(!d.querySelector('#v-courses').hidden && d.querySelector('#sheet').hidden && tmo.getAttribute('aria-current') === 'true', `${lang}: More shows as selected while in Learn`);
  ev("show('v-me')", 'me'); await wait(30); d.querySelector('#v-me [data-memenu]').click(); await wait(20);
  check(tme.getAttribute('aria-selected') === 'true' && d.querySelectorAll('#sheetIn .srow').length === 5 && !!d.querySelector('#sheetIn .srow[data-acct]') && !!d.querySelector('#sheetIn [data-signout]') && !d.querySelector('#sheetIn [data-go]'), `${lang}: the Profile menu keeps only the account items, with Switch profile`);
  ev('close()', 'close menu');
  ev("show('v-sponsor')", 'home');

  // 2h. Club: its own tab before Profile on wide screens and in More on phones, with points, levels, badges and coupons.
  const tabs = [...d.querySelectorAll('nav [role=tab]')].map(b => b.id);
  check(tabs.indexOf('t-club') === tabs.indexOf('t-com') + 1 && tabs.indexOf('t-club') < tabs.indexOf('t-me'), `${lang}: Club sits after Communities and before Profile`);
  const tcl = d.querySelector('nav #t-club');
  check(!!tcl && tcl.textContent.trim() === W.club, `${lang}: the menu item reads "${W.club}"`);
  await openMenu();
  const mc = d.querySelector('#sheetIn [data-go="v-club"]');
  check(!!mc, `${lang}: More lists the Club`);
  mc.click(); await wait(30);
  const vc = d.querySelector('#v-club');
  check(!vc.hidden && d.querySelector('#sheet').hidden && tmo.getAttribute('aria-current') === 'true', `${lang}: More opens the Club, and More shows as selected`);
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

  // 2j. Sponsor screen: one short line on top, details folded away, short risk badge on its own line, one currency.
  ev("renderSponsor()", 'sponsor'); await wait(60);
  const sp = d.querySelector('#v-sponsor');
  const top = sp.querySelector('h1.sph + p.mut'), hc = sp.querySelector('h1.sph ~ details.howc');
  check(!!top && top.textContent.trim() === W.spShort && !!hc && !hc.open && hc.querySelector('summary').textContent.trim() === W.how && !!hc.querySelector('.rnote'), `${lang}: Sponsor opens with one short line; the goal formula and risk levels sit under "${W.how}"`);
  const spCards = [...sp.querySelectorAll('.card.spc')];
  const c0 = spCards[0];
  const badge = c0 && c0.querySelector('.risk2'), nm = c0 && c0.querySelector('.spn');
  check(spCards.length === 4 && !!badge && badge.textContent.includes(W.riskW) && !badge.querySelector('small') && !c0.querySelector('.est') && /\.risk2\{[^}]*white-space:nowrap/.test(css) && /\.spc \.spn\{display:block/.test(css) && nm.nextElementSibling === badge, `${lang}: the risk badge is short, on its own line under the name, with no empty piece (${badge && badge.textContent})`);
  {
    const bb = c0 && c0.querySelector('.spn .brd');
    if (bb) bb.click(); await wait(10);
    const tip = d.getElementById('brdTip');
    const ml = c0 && c0.querySelector('.tx > .mut');
    check(!!bb && !!tip && !tip.hidden && tip.textContent.trim().length > 2 && !!ml && !ml.textContent.includes('·') && /\.brdtip\{position:fixed;z-index:96/.test(css), `${lang}: a small breed badge sits by the name and shows the breed in a floating note (${tip && tip.textContent})`);
    d.body.click(); await wait(5);
    check(!tip || tip.hidden, `${lang}: tapping elsewhere hides the breed note`);
  }
  const f0 = c0 && c0.querySelector('.fund');
  check(!!f0 && f0.parentElement === c0 && f0.querySelectorAll('.mof').length === 1 && /^RM\s[\d.,]+ \S+\sRM\s[\d.,]+$/.test(f0.querySelector('.mof b').textContent.trim()) && !f0.querySelector('.mof small') && !/US\$/.test(f0.textContent), `${lang}: the care fund uses the full card width, in one currency `);
  const fd = f0 && f0.querySelector('.fdays'), fh = f0 && f0.querySelector('details.howc');
  check(!!fd && fd.textContent.startsWith(W.about) && !!fh && !fh.open && !!f0.querySelector('.pbar') && !!f0.querySelector('[data-sponsor]') && !f0.querySelector(':scope > small.mut'), `${lang}: the card shows only amount, bar, "${fd && fd.textContent}" and the button; the long text is folded`);
  check(/\.view\{position:absolute;inset:0;overflow-y:auto;overflow-x:hidden/.test(css) && /overflow:hidden;overflow:clip\}/.test(css), `${lang}: the screen cannot pan sideways`);

  // 2b. The donut chart keeps only the shelter share in its hole, the same share as the receipt.
  const dhtml = ev('donHTML(false)', 'donHTML');
  const box = d.createElement('div'); box.innerHTML = dhtml;
  const hole = box.querySelector('.donut span'), cap = box.querySelector('.donut + .donutcap');
  check(!!hole && hole.textContent.trim() === '~92%' && !hole.querySelector('small'), `${lang}: the donut hole holds only "~92%"`);
  check(!cap && /\.trw \.donut\{width:92px;height:92px;/.test(css) && /\.donut\{width:116px;height:116px;[^}]*conic-gradient\(var\(--green\) 0 var\(--d1/.test(css) && /--d1:92%;--d2:92%;--d3:92%/.test(dhtml), `${lang}: the smaller donut has no extra caption, and its slices match 92 / 8, the gift of RM 21 on the receipt`);
  const lg = [...box.querySelectorAll('.spl.legend > li')].map(x => x.querySelector('b').textContent.trim());
  check(lg.join() === '~92%,~8%' && !!box.querySelector('.trc .trt .smp') && !!box.querySelector('.trc .trw .donut + .legend'), `${lang}: the donut sits beside the same two names and shares as the receipt (${lg}), and the title says "example" once`);
  const trc = box.querySelector('.trc');
  check(!!trc && !trc.querySelector('.fxn') && !!trc.querySelector('details.howc') && !/notebook/.test(trc.textContent) && !box.querySelector('.fxn'), `${lang}: the transparency card is short, with no exchange-rate note, because one currency shows at a time`);
  const hero = box.querySelector('.hero');
  check(!!hero && hero.querySelectorAll('.hst .mny').length === 2 && !/received by shelters this month/.test(hero.querySelector('h3').textContent) && !!hero.querySelector('.meter') && !!hero.querySelector('details.howc') && !!hero.querySelector('.hmg'), `${lang}: the blue panel shows two amounts, the bar and one short line; the rest is folded`);
  ev("renderSponsor()", 'sp2'); await wait(20); const vs = d.querySelector('#v-sponsor');
  check(!!vs.querySelector('.tpc .tpi svg') && !!vs.querySelector('.tpc [data-shreg]') && !!vs.querySelector('.tpc .tpbt [data-acct]') && !!vs.querySelector('.tpc .tpbt [data-tp]'), `${lang}: "For shelters" has colour, an icon, "Register your shelter" and two side-by-side buttons`);
  ev("S.donations=[];renderSponsor()", 'empty'); await wait(20);
  const em = d.querySelector('#v-sponsor .empt');
  check(!!em && !!em.querySelector('.emi svg') && !!em.querySelector('[data-gosp]'), `${lang}: an empty "Your donations" shows an icon and a button to see pets`);
  d.querySelector('#v-sponsor [data-shreg]').click(); await wait(40);
  const shs = d.querySelector('#sheet');
  check(!shs.hidden && shs.querySelectorAll('.rstp li').length === 3 && !!shs.querySelector('form[data-shregf] input[name="n"][required]') && shs.querySelectorAll('form[data-shregf] select').length === 2 && !!shs.querySelector('form[data-shregf] input[type="file"][name="doc"]'), `${lang}: "Register your shelter" opens the application form with a 3-step bar`);
  ev("S.shApp={n:'Test Tails',city:'Ipoh',ct:'a@b.c',rsz:'small',logo:'',status:'review'};openShelterReg()", 'reg review'); await wait(20);
  check(!!shs.querySelector('.rstp li.on') && !!shs.querySelector('[data-shapprove]') && !shs.querySelector('.regd .vbad'), `${lang}: after sending, the shelter shows "under review" and a demo Approve button`);
  shs.querySelector('[data-shapprove]').click(); await wait(20);
  check(!!shs.querySelector('.regd .vbad') && shs.querySelectorAll('.rstp li.dn').length === 3 && !!shs.querySelector('[data-acctset="own"]'), `${lang}: Approve shows the Verified badge and opens the shelter profile`);
  ev("S.shApp=null;saveShApp();close()", 'close reg');
  check(box.querySelectorAll('.card.shc .mof').length === 4 && box.querySelectorAll('.card.shc .vbad').length === 4 && [...box.querySelectorAll('.card.shc')].every(c => c.lastElementChild.matches('.shpr') && c.lastElementChild.lastElementChild.matches('button.dsm[data-don]')), `${lang}: shelter cards show the amount in bold, with a small Donate beside the progress bar`);
  // text size: A- and A+ in Settings > Accessibility, saved and applied app-wide
  {
    ev("S.setPage='a11y';show('v-set')",'ts open'); await wait(20);
    const vs = d.querySelector('#v-set'), up = vs.querySelector('[data-ts="1"]'), dn = vs.querySelector('[data-ts="-1"]');
    check(!!up && !!dn && up.textContent.trim() === 'A+' && dn.textContent.trim() === 'A-' && vs.querySelector('#tsOut').textContent.trim() === '100%', `${lang}: Accessibility shows A- and A+ with the size at 100%`);
    up.click(); await wait(20); up && d.querySelector('#v-set [data-ts="1"]').click(); await wait(20);
    const saved = JSON.parse(w.localStorage.getItem(ev('A11Y_KEY','tskey')) || '{}');
    check(d.documentElement.classList.contains('ts3') && d.querySelector('#tsOut').textContent.trim() === '120%' && d.querySelector('#v-set [data-ts="1"]').disabled && saved.ts === 3, `${lang}: A+ grows the text to 120%, stops there and is saved`);
    ev("document.documentElement.classList.remove('ts3');a11yApply()",'ts reload');
    check(d.documentElement.classList.contains('ts3'), `${lang}: the saved text size comes back on the next visit`);
    for (let k = 0; k < 4; k++) { const b = d.querySelector('#v-set [data-ts="-1"]'); if (b && !b.disabled) { b.click(); await wait(20); } }
    check(d.documentElement.classList.contains('ts0') && d.querySelector('#tsOut').textContent.trim() === '90%', `${lang}: A- goes down to 90%`);
    d.querySelector('#v-set [data-ts="1"]').click(); await wait(20);
    check(!/ts[0-3]/.test(d.documentElement.className) && JSON.parse(w.localStorage.getItem(ev('A11Y_KEY','tskey2'))).ts === 1, `${lang}: back to 100% clears the size class`);
  }
  // round amounts have no decimals; the badge opens a note
  check(ev("moneyOf(3120,5000)","m1").includes('RM 13,104 of RM 21,000') && !ev("moneyOf(3120,5000)","m1").includes('US$') && ev("(()=>{setCur('US$');const t=moneyOf(3120,5000);setCur('RM');return t})()","m2").includes('US$ 3,120 of US$ 5,000'), `${lang}: amounts show no decimals and one currency at a time`);
  {
    ev('renderShelters()','shtab'); await wait(20);
    const vs = w.document.querySelector('#v-shelters');
    const sc = vs.querySelector('.card.shc');
    check(!!sc && !!sc.querySelector('.vbad') && !!sc.querySelector('.smp') && !/\(sample\)/i.test(sc.textContent) && !/Malaysia|Malásia/.test(sc.querySelector('.tx .mut').textContent) && sc.querySelector('.shb').lastElementChild.matches('[data-don]') && !!sc.querySelector('.mof b') && !sc.querySelector('.mof small'), `${lang}: Shelters tab card has the badge, a Sample tag, one currency and Donate last`);
    const ps = vs.querySelectorAll(':scope > p.mut, :scope p.mut');
    check(!!vs.querySelector('details.howc') && [...vs.children].filter(e => e.matches('p.mut')).length === 1, `${lang}: Shelters header has one short line and the rest under Learn more`);
    sc.querySelector('.vbad').click();
    const tt = (w.document.querySelector('#toast') || {}).textContent || '';
    check(tt.length > 10, `${lang}: tapping the verified badge shows a note`);
    check(ev('[fmt2(64930.8),fmt2(0),PLANS.map(p=>p.price).join()]','cents').join('|')==='64,931|0|0,5,10,20', `${lang}: money shows no cents and plans cost US$ 5, 10 and 20`);
    check(d.querySelectorAll('#v-sponsor .spc .vchk').length >= 3, `${lang}: pet cards show the verified check next to the shelter`);
  {
    ev("openLive(lives[0].id)",'live'); await wait(20);
    const fsx = d.querySelector('#fs');
    const dol = fsx.querySelector('#lvF .rb.dol[data-don]');
    check(!!dol && dol.textContent.trim() === '$' && !fsx.querySelector('#lvF .btn.hot') && /min-width:\s*0/.test(fsx.querySelector('#lvI').getAttribute('style')) && fsx.classList.contains('lvon') && fsx.querySelector('.livesim').textContent.length < 50, `${lang}: the live screen has a green $ button and a wide message box`);
    check(/\.fs \.top \.tx\{[^}]*white-space:nowrap[^}]*text-shadow/.test(html) && /\.fs \.top::before\{[^}]*linear-gradient/.test(html), `${lang}: the live title stays on one line over a dark fade`);
    const lsh = fsx.querySelector('#lvF [data-lshare]');
    if (lsh) lsh.click(); await wait(20);
    check(!!lsh && d.querySelectorAll('#sheet [data-sf]').length >= 3 && !!d.querySelector('#sheet [data-scopy]') && !!d.querySelector('#sheet [data-smore]') && fsx.querySelector('#lvI').getAttribute('enterkeyhint') === 'send', `${lang}: the live share button opens the friends list`);
    try { w.__ev('close()') } catch (e) {}
    ev('closeFs()','closelive');
    ev("openStory(0)",'story'); await wait(20);
    const sfs = d.querySelector('#fs');
    check(!!sfs.querySelector('#stF .rb.dol[data-don]') && !!sfs.querySelector('#stF [data-sshare]') && !!sfs.querySelector('.mtag[data-meet]') && !sfs.querySelector('.dnote') && !sfs.querySelector('.bot .btn.full') && /\.fs \.say\{[^}]*font-size:1\.08rem/.test(html) && /\.fs \.stg \.genb\{top:76px/.test(html), `${lang}: a story has the same small bar as the live, with Meet as a small tag`);
    sfs.querySelector('[data-sshare]').click(); await wait(20);
    check(d.querySelectorAll('#sheet [data-sf]').length >= 3, `${lang}: sharing a story opens the friends list`);
    {
      const plan0 = ev('S.plan','plan0'); ev('S.plan=Math.max(S.plan,1)','plan1');
      const f0 = d.querySelector('#sheet [data-sf]'), fid = f0.dataset.sf;
      f0.click(); await wait(20);
      const th = w.__ev ? (ev(`S.threads.find(t=>t.id==='${fid}')`,'th')) : null;
      const f1 = d.querySelector(`#sheet [data-sf="${fid}"]`);
      check(!!f1 && f1.classList.contains('on') && !!f1.querySelector('.sfa i') && d.querySelector('#toast').classList.contains('on') && d.querySelector('#sheet .sst').textContent.trim().length > 3 && !!th && th.m.some(m => m[0] === 'me'), `${lang}: tapping a friend marks it sent, shows a note and adds a Messenger message`);
      check(/\.sfa\{width:50px;height:50px;aspect-ratio:1;flex:none;border-radius:50%/.test(html) && /\.sfr\{display:flex[^}]*overflow-x:auto/.test(html) && /\.toast\{position:fixed;z-index:95\}/.test(html), `${lang}: friends are round, scroll sideways and the note shows above the sheet`);
      d.querySelector('#sheet [data-scopy]').click(); await wait(30);
      const lk = d.querySelector('#sheet .slk'), st = d.querySelector('#sheet .sst').textContent;
      check(st.trim().length > 3 && (lk.hidden || /#story=/.test(lk.value)), `${lang}: Copy link always shows a result, with the link to copy by hand if needed`);
      try { w.__ev('close()') } catch (e) {}
      ev('closeFs()','closefs2');
      ev("history.replaceState(null,'','#story=kopi');openFromHash()",'hash'); await wait(20);
      check(!d.querySelector('#fs').hidden && !/#story/.test(w.location.href), `${lang}: opening a shared story link plays that story`);
      ev('closeFs()','closefs3');
      ev("openStory(0)",'story1b'); await wait(20);
      check(/#story=/.test(ev("shareUrl('p:kopi')",'url')) && /#live=/.test(ev("shareUrl('l:x')",'url2')), `${lang}: shared links open the story or live`);
      ev(`S.plan=${plan0}`,'planback');
    }
    try { w.__ev('close()') } catch (e) {}
    ev("openStory(0)",'story2'); await wait(20);
    const T = (type, X, Y) => { const ev2 = new w.Event(type, { bubbles: true }); const pt = { clientX: X, clientY: Y }; ev2.touches = type === 'touchend' ? [] : [pt]; ev2.changedTouches = [pt]; return ev2; };
    const tgt = d.querySelector('#fs .tapR');
    const n0 = d.querySelector('#fs .top .tx').textContent;
    tgt.dispatchEvent(T('touchstart', 300, 400)); tgt.dispatchEvent(T('touchend', 120, 410)); await wait(20);
    const n1 = d.querySelector('#fs .top .tx').textContent;
    check(n0 !== n1 && !d.querySelector('#fs').hidden, `${lang}: swiping left moves to the next shelter's story`);
    const t2 = d.querySelector('#fs .tapL');
    t2.dispatchEvent(T('touchstart', 100, 400)); t2.dispatchEvent(T('touchend', 300, 400)); await wait(20);
    check(d.querySelector('#fs .top .tx').textContent === n0, `${lang}: swiping right goes back`);
    const t3 = d.querySelector('#fs .tapL');
    t3.dispatchEvent(T('touchstart', 200, 200)); t3.dispatchEvent(T('touchend', 205, 400)); await wait(20);
    check(d.querySelector('#fs').hidden, `${lang}: swiping down closes the story`);
    ev('closeFs()','closestory');
    ev('S.seenStories.clear();saveDemo()','unseen');
  }
  }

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
  check(!d.querySelector('#sheetIn form') && !!d.querySelector('#sheetIn [data-cjoin]') && !ev("S.joined.has('first')", 'not joined'), `${lang}: opening a community shows it without joining`);
  d.querySelector('#sheetIn [data-cjoin]').click(); await wait(60);
  check(!!d.querySelector('#sheetIn form[data-topic]') && !!d.querySelector('#sheetIn form[data-newtopic]') && ev("S.joined.has('first')", 'joined'), `${lang}: a Visitor can join a community, reply and post`);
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
  const st0 = d.querySelector('#v-feed .story[data-story="0"] .ringed');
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
  check(d.querySelector('#t-home').getAttribute('aria-selected') === 'true' && !d.querySelector('#v-feed').hidden, `${lang}: clicking the logo opens Home`);
  check(/header \.brand\{position:absolute!important;left:50%/.test(css), `${lang}: the logo sits in the middle of the top bar on a phone`);
  check(!!d.querySelector('header .brand svg.amlogo path[stroke="url(#amgG)"]') && !!d.getElementById('amgG') && (d.querySelector('header .brand .wm') || {}).textContent === 'AutMatch', `${lang}: the top bar shows the new paw and infinity logo with the AutMatch name`);
  check(/^data:image\/png;base64,iVBOR/.test((d.querySelector('link[rel=icon]') || {}).getAttribute ? d.querySelector('link[rel=icon]').getAttribute('href') : ''), `${lang}: the tab icon is the new logo`);

  // 6b. 2.6.0: Home first, profile buttons and bio, and the theme setting.
  ev("show('v-feed')", 'home'); await wait(30);
  const hf = d.querySelector('#v-feed');
  check(!!hf.querySelector('.hdo [data-sponsor]') && !!hf.querySelector('.hdo [data-moneyflow]') && !!hf.querySelector('.hdo [data-go="v-shelters"]') && !!(hf.querySelector('.hdo').compareDocumentPosition(hf.querySelector('.hsp')) & 4), `${lang}: Home opens with donate, where the money goes and see shelters, before the pets`);
  check(!!hf.querySelector('.hsp') && hf.querySelectorAll('.hspc').length === 6 && !!hf.querySelector('.hsp [data-go="v-sponsor"]'), `${lang}: Home starts with 6 pets to sponsor and a See all button`);
  check(hf.querySelectorAll('.htabs [role=tab], .htabs button').length === 3, `${lang}: Home has For you, Following and Near me`);
  check([...hf.querySelectorAll('.post')].every(p => !!p.querySelector('.pa2')) && !!hf.querySelector('.post .pdon'), `${lang}: post cards have one action row with a small Donate`);
  ev("show('v-me')", 'me'); await wait(30);
  const meV = d.querySelector('#v-me');
  check(!!meV.querySelector('.pfh .pfst') && !!meV.querySelector('.pfb3 [data-editme]') && !!meV.querySelector('.pfb3 [data-shareme]') && !!meV.querySelector('.pfb3 [data-memenu]') && meV.querySelectorAll('.ptabs [data-mev]').length === 3, `${lang}: profile has the numbers beside the photo, Edit, Share, the menu and 3 icon tabs`);
  check([...meV.querySelectorAll('.ptabs [data-mev]')].every(b => b.getAttribute('aria-label')), `${lang}: icon-only profile tabs have labels`);
  ev("S.setPage='account';show('v-set');renderSet()", 'account'); await wait(30);
  const bioF = d.querySelector('#accB');
  check(!!bioF && bioF.maxLength === 120, `${lang}: Account center has a bio field (120 characters)`);
  ev("S.setPage='theme';show('v-set');renderSet()", 'theme'); await wait(30);
  const radios = [...d.querySelectorAll('#v-set input[name="theme"]')];
  check(radios.map(r => r.value).join() === 'light,dark,auto' && radios[0].checked, `${lang}: Theme offers Light, Dark and Automatic, Light by default`);
  radios[1].checked = true; radios[1].dispatchEvent(new w.Event('change', { bubbles: true })); await wait(30);
  check(d.documentElement.classList.contains('dark') && w.localStorage.getItem('autmatch.theme') === 'dark', `${lang}: Dark turns on dark mode and is saved on this device`);
  check(/:root\.dark\{color-scheme:dark;(--err:[^;]+;)?--bg:/.test(css), `${lang}: dark mode uses CSS colour variables`);
  ev("setTheme('light')", 'light'); await wait(20);
  check(!d.documentElement.classList.contains('dark'), `${lang}: Light turns dark mode off`);
  const lab = brand && brand.getAttribute('aria-label');
  check(lang === 'en' ? lab === 'Home screen' : lab && lab !== 'Home screen', `${lang}: the logo has a translated label (${lab})`);
  ev("judgeSheet()", 'judges'); await wait(40);
  const slg = d.querySelector('#sheet .jslog');
  const st = slg ? slg.textContent.trim() : '';
  check(lang === 'en' ? st === 'AutMatch: AI that finds the pets who wait longest' : st.startsWith('AutMatch: ') && !/wait longest/.test(st), `${lang}: the judges guide opens with the slogan (${st})`);


  // Phone fixes on 21 December: likes on videos, points notices, donation box, shelter chat, shared posts and plans.
  ev("S.likedReels.clear();S.qd=-1;hits.like&&(hits.like.length=0);show('reels')", 'reels again'); await wait(40);
  const reel1 = () => d.querySelector('#reels .reel[data-reel]');
  const tapOn = (sel, x = 100, y = 200) => reel1().querySelector(sel).dispatchEvent(new w.MouseEvent('click', { bubbles: true, clientX: x, clientY: y }));
  const likedNow = () => reel1().querySelector('[data-like-reel]').getAttribute('aria-pressed') === 'true';
  tapOn('.pet'); await wait(450);
  check(!likedNow() && !d.querySelector('.heart'), `${lang}: one tap on a video does not like it`);
  tapOn('.pet'); tapOn('.pet', 106, 204); await wait(20);
  check(likedNow() && d.querySelectorAll('.heart.big svg').length === 1, `${lang}: two taps on a video like it, with one big heart`);
  tapOn('.pet'); tapOn('.pet', 106, 204); await wait(20);
  check(likedNow(), `${lang}: two more taps never take the like away`);
  await wait(950);
  tapOn('[data-like-reel]'); await wait(20); check(!likedNow() && !d.querySelector('.heart'), `${lang}: the Like button takes the like away, with no hearts`);
  tapOn('[data-like-reel]'); await wait(20);
  const hs = [...d.querySelectorAll('.heart')];
  check(likedNow() && hs.length === 1 && hs[0].querySelector('svg') && !/❤/.test(html.match(/const hearts=[^\n]*/)[0]), `${lang}: in Calm mode a like shows one whole drawn heart`);
  tapOn('[data-qd]'); await wait(20);
  check(!!d.querySelector('.reel .cap > .qpop [data-don]') && d.querySelector('.reel .cap').firstElementChild.classList.contains('qpop'), `${lang}: the quick donation box sits above the shelter name`);
  tapOn('.pet'); await wait(20);
  check(!d.querySelector('.qpop'), `${lang}: a tap outside closes the quick donation box`);

  const reasons = [...new Set([...html.matchAll(/addPoints\((\d+),'([^']+)'/g)].map(m => m[1] + '|' + m[2]))];
  const english = [];
  for (const r of reasons) { const [n, why] = r.split('|'); ev(`toast('+${n} kindness points: ${why}')`, 'toast'); await wait(15); const t = d.querySelector('.toast').textContent; if (lang !== 'en' && (/kindness|points/.test(t) || t.includes(why))) english.push(t); }
  check(reasons.length >= 8 && !english.length, `${lang}: all ${reasons.length} points notices are translated` + (english.length ? ': ' + english.join(' | ') : ''));

  ev("S.plan=3;showChat(S.threads.findIndex(t=>t.id==='hp'))", 'shelter chat'); await wait(40);
  const cd = d.querySelector('.chatacts [data-don="hp"]');
  check(!!cd && cd.textContent.trim() === { en: 'Donate', pt: 'Doar', ms: 'Derma' }[lang] && d.querySelectorAll('.chatacts button').length === 4 && d.querySelector('.chatacts [data-cvideo]').getAttribute('aria-label') === { en: 'Video call', pt: 'Chamada de vídeo', ms: 'Panggilan video' }[lang], `${lang}: the chat with a shelter has a Donate button`);
  cd.click(); await wait(40);
  check(!!d.querySelector('#sheetIn [data-amt]') && !d.querySelector('.chatacts'), `${lang}: Donate in the chat opens the donation to that shelter`);
  d.querySelector('#sheetIn [data-close]').click(); await wait(40);
  check(!d.querySelector('#sheet').hidden && !!d.querySelector('.chatacts [data-don="hp"]'), `${lang}: closing the donation goes back to the chat`);
  ev("showChat(S.threads.findIndex(t=>tKey(t).startsWith('p:')))", 'person chat'); await wait(40);
  check(!!d.querySelector('.chatacts') && !d.querySelector('.chatacts [data-don]'), `${lang}: a chat with a person has no Donate button`);
  ev("close()", 'close'); await wait(20);

  ev("show('v-feed')", 'feed'); await wait(40);
  const duo = [...d.querySelectorAll('#v-feed .nml.duo')];
  check(duo.length > 0 && duo.every(x => { const b = x.querySelector('button[aria-label]'); return b && !/\s/.test(b.textContent.trim()) && b.getAttribute('aria-label').startsWith(b.textContent.trim() + ' '); }), `${lang}: shared posts show the first name of the shelter and read the full name aloud (${duo.length})`);
  check(/#sheetIn \.plan ul\{padding-inline-start:0\}/.test(css) && /\.plan\.pc2,:root\.dark \.plan\.pc2\{background:linear-gradient\(135deg,#2563EB,#4F46E5\);color:#fff/.test(css), `${lang}: the Activist plan is full blue and the ticks line up with the plan name`);

  ev("meetPet(pets.find(p=>p.Name==='Bramble').id)", 'pet'); await wait(40);
  const imp = d.querySelector('#sheetIn .imp');
  check(imp.textContent.includes({ en: 'Simulation for the shelter: tick what you would change and see the new score. Nothing to upload.', pt: 'Simulação para o abrigo: marque o que mudaria e veja a nova nota. Não precisa enviar nada.', ms: 'Simulasi untuk rumah perlindungan: tandakan apa yang anda akan ubah dan lihat skor baharu. Tidak perlu muat naik apa-apa.' }[lang]) && !imp.querySelector('[type=file]'), `${lang}: "Try a better listing" says it is a simulation with nothing to upload`);
  const impF = imp.querySelector('form'); impF.elements.vid.checked = impF.elements.desc.checked = true; impF.elements.ph.value = '3';
  impF.elements.vid.dispatchEvent(new w.Event('change', { bubbles: true })); await wait(40);
  const less = imp.querySelector('.impv.down');
  check(imp.querySelectorAll('.impr li').length === 3 && imp.querySelectorAll('.impr .mny').length === 2 && !!less && less.textContent.startsWith({ en: 'Less to raise, about', pt: 'A menos para arrecadar, cerca de', ms: 'Kurang untuk dikumpul, kira-kira' }[lang]) && !!less.querySelector('.mny b') && !/\(US\$/.test(imp.textContent), `${lang}: its result has a label and before → after on each row, amounts in bold`);
  ev("close()", 'close'); await wait(20);

  check(errors.length === 0, `${lang}: no errors` + (errors.length ? ': ' + errors.join(' | ') : ''));
  w.close();
}

(async () => {
  for (const lang of ['en', 'pt', 'ms']) await run(lang);
  if (failed) { console.log(failed + ' check(s) failed'); process.exit(1); }
  console.log('All fix checks passed');
})();
