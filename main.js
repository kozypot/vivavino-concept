/* VivaVino draft. The scroll opens the bottle: frames of the real sabrage are scrubbed on a canvas.
   Two languages: Russian is in the HTML, Romanian in data-ro attributes and in t() calls below. */
(() => {
  const d = document, $ = s => d.querySelector(s), $$ = s => [...d.querySelectorAll(s)];
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;

  const SECTIONS = ['pop', 'sparkling', 'pick', 'catalog', 'sizes', 'bar', 'party', 'contacts'];

  /* ---------- language ---------- */
  const asked = new URLSearchParams(location.search).get('lang');
  let saved = null; try { saved = localStorage.getItem('vvLang'); } catch {}
  const LANG = ['ru', 'ro'].includes(asked) ? asked : saved || (/^(ro|mo)\b/i.test(navigator.language) ? 'ro' : 'ru');
  const ro = LANG === 'ro';
  const t = (ru, rom) => ro ? rom : ru;
  if (ro) {
    d.documentElement.lang = 'ro';
    d.title = 'VivaVino — totul începe cu prosecco';
    $('meta[name="description"]').content = 'Vinuri italiene și bar în centrul Chișinăului. Prosecco La Tordera, Falceri, amarone, pahare și cadouri.';
    $$('[data-ro]').forEach(e => e.innerHTML = e.dataset.ro);
    for (const a of ['aria-label', 'alt', 'title', 'placeholder']) $$('[data-ro-' + a + ']').forEach(e => e.setAttribute(a, e.getAttribute('data-ro-' + a)));
  }
  $$('[data-lang]').forEach(b => {
    b.textContent = ro ? 'RU' : 'RO';
    b.setAttribute('aria-label', ro ? 'RU, по-русски' : 'RO, în română');
    b.onclick = () => {
      const next = ro ? 'ru' : 'ro';
      try { localStorage.setItem('vvLang', next); } catch {}
      // remember the section we are in, so the other language opens at the same place
      const at = [...SECTIONS].reverse().find(id => d.getElementById(id).getBoundingClientRect().top <= 80);
      if (at && at !== 'pop') try { sessionStorage.setItem('vvAt', JSON.stringify([at, d.getElementById(at).getBoundingClientRect().top])); } catch {}
      const u = new URL(location.href); u.searchParams.set('lang', next); u.hash = ''; location.replace(u);
    };
  });

  const W = (window.VV || []).map(w => ro ? { ...w, ...(window.VV_RO || {})[w.id] } : w), byId = Object.fromEntries(W.map(w => [w.id, w]));
  const lei = n => n.toLocaleString(ro ? 'ro-RO' : 'ru-RU') + t(' лей', ' lei');
  // TEST MODE: orders go to the developer's Telegram. For launch set this to 'https://t.me/+37369303069' (the shop).
  const ORDER_TO = 'https://t.me/dissonaatee';
  const BOT = 'vivavino_bot'; // the order bot's @name without @; empty = old direct link
  // these have only the producer's logo on the shop's site: show an honest "no photo yet" card instead
  const NOPHOTO = new Set(['cutie-cadou-pentru-2-sticle-si-lumanare', 'cutie-cadou-din-carton-pentru-sticla-075l-doc', 'cutie-cadou-din-carton-pentru-1-sticla-docg', 'frapiera-metalica-la-tordera-1-sticla', 'frapiera-alba-din-acril-la-tordera-1-sticla', 'frapiera-din-acril-la-tordera-4-sticle', 'dop-ermetic-pentru-vin-spumant-la-tordera', 'lada-din-lemn-la-tordera-6-sticle']);
  // one photo is shared by different glass sets and decanters
  const ILLUS = new Set(['set-prahare-arte-bordeaux', 'pahare-de-vin-rona-arte-burgundy', 'rona-arte-universal-wine-glasses-440ml', 'pahare-pentru-vin-rosu-zwiesel-glas-set-de-2', 'pahare-de-vin-zwiesel-glas-set-de-4', 'pahare-premium-de-vin-zwiesel-glas-set-de-6', 'pahare-pentru-vin-alb-zwiesel-glas-set-de-6', 'decantor-de-vin-din-cristal-rona', 'decantor-vacu-vin-cu-dop-ermetic', 'decantor-din-cristal-tritan-zwiesel-glas']);
  const blank = 'data:image/svg+xml,' + encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 300 400"><rect width="300" height="400" rx="18" fill="#F4ECE3"/><g fill="none" stroke="#8a1a22" stroke-width="3" stroke-linejoin="round" stroke-linecap="round"><path d="M80 162h36l14-22h40l14 22h36v96H80zM150 180a29 29 0 1 0 .1 0z"/></g><text x="150" y="302" text-anchor="middle" font-family="Georgia,serif" font-style="italic" font-size="26" fill="#5A0A12">${t('пока без фото', 'încă fără foto')}</text></svg>`);
  const img = w => NOPHOTO.has(w.id) ? blank : 'img/p/' + w.id + '.webp';

  /* ---------- 18+ ---------- */
  const gate = $('#gate');
  const rest = () => [$('main'), $('#top'), $('#dock')];
  const pass = () => { gate.classList.add('off'); d.body.classList.remove('locked'); rest().forEach(x => x.inert = false); };
  try { if (localStorage.getItem('vv18') === '1') pass(); else d.body.classList.add('locked'); } catch { d.body.classList.add('locked'); }
  if (!gate.classList.contains('off')) { rest().forEach(x => x.inert = true); $('[data-yes]').focus({ preventScroll: true }); }
  $('[data-yes]').onclick = () => { try { localStorage.setItem('vv18', '1'); } catch {} pass(); };
  $('[data-no]').onclick = () => { $('.gate-no').hidden = false; };

  /* ---------- the real sabrage, scrubbed by the scroll ---------- */
  const top = $('#top'), pop = $('#pop'), scene = $('.scene'), hint = $('#hint'), dock = $('#dock');
  // every 2nd frame of the sabrage clip; STRIKE is the frame where the cork leaves
  // drawn on a canvas, because seeking a <video> by scroll stutters on phones
  const rc = $('#reelCv'), ctx = rc.getContext('2d'), N = 60, STRIKE = 27, frames = [];
  let want = reduce ? N - 1 : 0;
  let drawn = -1;
  const paint = () => { for (let i = want; i >= 0; i--) if (frames[i] && frames[i].ready) { if (i !== drawn) { ctx.drawImage(frames[i], 0, 0, rc.width, rc.height); drawn = i; } return; } };
  // unpack each frame ahead of time, so scrolling never waits for it
  for (let i = 0; i < N; i++) { const im = new Image(); frames.push(im); im.onload = () => { const done = () => { im.ready = true; if (i <= want) paint(); }; im.decode ? im.decode().then(done, done) : done(); }; }
  const load = i => { frames[i].src = `img/sabre/${String(i + 1).padStart(3, '0')}.webp`; };
  // every second frame first: a slow connection gets the whole motion early, then the in-betweens
  for (let i = 0; i < N; i += 2) load(i);
  const inBetween = () => { if (!(navigator.connection && navigator.connection.saveData)) for (let i = 1; i < N; i += 2) load(i); };
  if (d.readyState === 'complete') inBetween(); else addEventListener('load', inBetween, { once: true });

  const catalogEl = $('#catalog');
  function scroll() {
    const r = pop.getBoundingClientRect(), span = pop.offsetHeight - innerHeight;
    const p = span > 0 ? Math.min(1, Math.max(0, -r.top / span)) : 0;
    top.classList.toggle('solid', r.bottom < innerHeight - 8);
    const here = [...SECTIONS].reverse().find(id => d.getElementById(id).getBoundingClientRect().top <= innerHeight * .4);
    $$('.nav a').forEach(a => { if (a.hash === '#' + here) a.setAttribute('aria-current', 'true'); else a.removeAttribute('aria-current'); });
    hint.classList.toggle('gone', p > .04);
    dock.classList.toggle('on', r.bottom < innerHeight * .4);
    // the glass turns light while the cream catalogue is underneath it
    const cr = catalogEl.getBoundingClientRect();
    top.classList.toggle('light', cr.top < 40 && cr.bottom > 40);
    dock.classList.toggle('light', cr.top < innerHeight - 45 && cr.bottom > innerHeight - 45);
    want = reduce ? N - 1 : Math.round(Math.min(1, p / .85) * (N - 1));
    paint();
    scene.classList.toggle('popped', want >= STRIKE);
  }
  addEventListener('scroll', scroll, { passive: true });
  addEventListener('resize', scroll);

  const shortName = w => (w.b && w.n.toLowerCase().startsWith(w.b.toLowerCase() + ' ') ? w.n.slice(w.b.length + 1) : w.n);

  /* ---------- sparkling rail ---------- */
  const FEAT = ['brunei-docg-075', 'torse-doc-075l', 'cartizze-superiore-075', 'falceri-prosecco-brut', 'saomi-doc-02l', 'paolo-vettoretti-ebrut', 'tittoni-075l', 'brunei-docg-9l'];
  const addBtn = w => `<button class="add" data-add="${w.id}" aria-label="${t('В корзину', 'Adaugă în coș')}: ${w.n}">+</button>`;
  $('#rail').innerHTML = FEAT.map(id => byId[id]).filter(Boolean).map(w =>
    `<article class="rcard" data-card="${w.id}"><button class="pic" data-open="${w.id}" aria-label="${w.n}"><img src="${img(w)}" alt="" loading="lazy"></button><small>${w.b || ''}</small><h3>${shortName(w)}</h3><div class="meta"><div><span>${w.v}</span><b>${lei(w.p)}</b></div>${addBtn(w)}</div></article>`).join('');

  $$('[data-rail]').forEach(b => b.onclick = () => $('#rail').scrollBy({ left: +b.dataset.rail * $('#rail').clientWidth * .8, behavior: reduce ? 'auto' : 'smooth' }));
  const rail = $('#rail');
  const ends = () => $$('[data-rail]').forEach(b => { b.disabled = +b.dataset.rail < 0 ? rail.scrollLeft < 8 : rail.scrollLeft > rail.scrollWidth - rail.clientWidth - 8; });
  rail.addEventListener('scroll', ends, { passive: true }); addEventListener('resize', ends); ends();

  /* ---------- catalog ---------- */
  const CH_ = [['all', t('Все вина', 'Toate vinurile')], ['s', t('Игристое', 'Spumante')], ['g', t('Подарки', 'Cadouri')], ['r', t('Красное', 'Roșii')], ['wp', t('Белое и розе', 'Albe și rosé')], ['big', t('Большие бутылки', 'Sticle mari')], ['a', t('Бокалы и аксессуары', 'Pahare și accesorii')]];
  // F13: the catalogue grows twelve at a time instead of all at once
  let cur = 'all', shown = 12, cart = {};
  const fit = (w, c) => c === 'all' ? 'srwp'.includes(w.t) : c === 'big' ? !!w.big : c === 'wp' ? (w.t === 'w' || w.t === 'p') : w.t === c;
  $('#chips').innerHTML = CH_.map(([k, l]) => `<button class="chip${k === cur ? ' on' : ''}" data-chip="${k}" aria-pressed="${k === cur}">${l}</button>`).join('');
  try { cart = JSON.parse(localStorage.getItem('vvCart') || '{}'); } catch {}
  $('#sort').addEventListener('change', () => renderGrid());
  $('#q').addEventListener('input', () => { shown = 12; renderGrid(); });
  function renderGrid(keep = 0) {
    $$('[data-more]').forEach(x => x.remove());
    const dir = $('#sort').value, q = $('#q').value.trim().toLowerCase();
    // a search looks through everything, whatever filter is on
    const list = W.filter(w => q ? (w.n + ' ' + (w.b || '')).toLowerCase().includes(q) : fit(w, cur));
    if (dir) list.sort((a, b) => dir === 'up' ? a.p - b.p : b.p - a.p);
    else list.sort((a, b) => NOPHOTO.has(a.id) - NOPHOTO.has(b.id));
    const lim = Math.min(shown, list.length);
    $('#grid').innerHTML = list.slice(0, lim).map((w, i) =>
      `<article class="card" data-card="${w.id}" style="${i < keep ? 'animation:none' : `animation-delay:${Math.min(i % 12, 8) * 40}ms`}"><button class="pic" data-open="${w.id}" aria-label="${w.n}"><img src="${img(w)}" alt="" loading="lazy">${w.big ? `<span class="tag">${w.v.split(' ·')[0]}${/дерев|lemn/i.test(w.v) ? t(' · дерево', ' · lemn') : /картон|carton/i.test(w.v) ? t(' · картон', ' · carton') : ''}</span>` : ''}${ILLUS.has(w.id) ? `<span class="illus">${t('фото для примера', 'foto orientativă')}</span>` : ''}</button>
       <h3>${shortName(w)}</h3><p class="v">${[shortName(w) !== w.n ? w.b : '', w.v].filter(Boolean).join(' · ') || '&nbsp;'}</p><div class="row"><b>${lei(w.p)}</b>${addBtn(w)}</div></article>`).join('')
      + (list.length ? '' : `<p class="none">${t('Ничего не нашли. Попробуйте другое название.', 'Nu am găsit nimic. Încearcă alt nume.')}</p>`)
      + (list.length > lim ? `<button class="btn ghost more" data-more>${t('Показать ещё', 'Arată mai multe')} (${list.length - lim})</button>` : '');
    const m = $('[data-more]'); if (m) $('#grid').after(m);
    markCards();
  }
  // F32: a card that is already in the cart shows how many
  function markCards() {
    $$('.add[data-add]').forEach(b => { const n = cart[b.dataset.add]; if (b.classList.contains('done')) return; b.textContent = n ? n : '+'; b.classList.toggle('has', !!n); });
  }
  // after picking a filter deep in the list, start the new list from its top
  function toListTop() { const g = $('#grid'); if (g.getBoundingClientRect().top < 0) g.scrollIntoView({ behavior: 'instant' }); }
  d.addEventListener('click', e => {
    const c = e.target.closest('[data-chip]');
    if (c) { cur = c.dataset.chip; shown = 12; $('#q').value = ''; $$('.chip').forEach(x => { x.classList.toggle('on', x === c); x.setAttribute('aria-pressed', String(x === c)); }); const row = $('#chips'); row.scrollTo({ left: c.offsetLeft - (row.clientWidth - c.offsetWidth) / 2, behavior: 'smooth' }); renderGrid(); toListTop(); return; }
    if (e.target.closest('[data-more]')) { const first = shown; shown += 12; renderGrid(first); const nx = $$('#grid .card .pic')[first]; if (nx) nx.focus({ preventScroll: true }); return; }
    const go = e.target.closest('[data-goto]');
    if (go) { goTo(go.dataset.goto); return; }
    const a = e.target.closest('[data-add]');
    if (a) { a.classList.add('done'); a.textContent = '✓'; addToCart(a.dataset.add); setTimeout(() => { a.classList.remove('done'); markCards(); }, 1200); return; }
    const o = e.target.closest('[data-open]');
    if (o) { openItem(o.dataset.open); return; }
    if (e.target.closest('[data-close]')) { closeSheets(); return; }
    const card = e.target.closest('[data-card]');
    if (card && !e.target.closest('button, a')) openItem(card.dataset.card);
  });
  renderGrid();

  /* ---------- wine card ---------- */
  let openId = null;
  function openItem(id) {
    const w = byId[id]; if (!w) return; openId = id;
    $('#iImg').src = img(w); $('#iImg').alt = w.n;
    $('#iBrand').textContent = w.b || ''; $('#iBrand').hidden = !w.b; $('#iName').textContent = shortName(w); $('#iVol').textContent = w.v;
    $('#iDesc').textContent = w.d; $('#iNotes').innerHTML = w.k ? `<b>${t('Во вкусе', 'Note')}:</b> ${w.k}` : '';
    $('#iPrice').textContent = lei(w.p);
    $('#iIllus').hidden = !ILLUS.has(id);
    const sweet = w.t !== 's' ? '' : /extra\s*brut|ebrut/i.test(w.n + id) ? t('Extra Brut: очень сухое.', 'Extra Brut: foarte sec.')
      : /extra[\s-]*dry/i.test(w.n) ? t('Extra Dry: чуть слаще, чем Brut.', 'Extra Dry: puțin mai dulce decât Brut.')
      : /brut/i.test(w.n) ? t('Brut: сухое.', 'Brut: sec.')
      : /\bdolce\b/i.test(w.n) ? t('Dolce: сладкое.', 'Dolce: dulce.')
      : /\bdry\b/i.test(w.n) ? t('Dry: заметно слаще, чем Brut.', 'Dry: vizibil mai dulce decât Brut.') : '';
    $('#iSweet').textContent = sweet; $('#iSweet').hidden = !sweet;
    sheet($('#item'), true);
  }
  $('#iAdd').onclick = () => { if (openId) addToCart(openId); closeSheets(); };

  /* ---------- cart (kept in the browser for the draft) ---------- */
  let order = '';
  const save = () => { try { localStorage.setItem('vvCart', JSON.stringify(cart)); } catch {} };
  function addToCart(id) {
    cart[id] = (cart[id] || 0) + 1; save(); paintCart();
    const b = $('#cartBtn'); b.classList.remove('bump'); void b.offsetWidth; b.classList.add('bump');
    toast(t('Добавили: ', 'Adăugat: ') + shortName(byId[id]), t('Корзина', 'Coș'), openCart);
  }
  function paintCart() {
    const ids = Object.keys(cart).filter(id => byId[id] && cart[id] > 0);
    const n = ids.reduce((s, id) => s + cart[id], 0), sum = ids.reduce((s, id) => s + cart[id] * byId[id].p, 0);
    const nb = $('#cartN'); nb.textContent = n; nb.classList.toggle('on', n > 0);
    $('#cItems').innerHTML = ids.length ? ids.map(id => { const w = byId[id]; return `<li><img src="${img(w)}" alt=""><div><p class="nm">${shortName(w)}</p><p class="pr">${shortName(w) !== w.n ? w.b + ' · ' : ''}${w.v ? w.v + ' · ' : ''}${lei(w.p)}</p></div><div class="qty"><button data-q="${id}" data-d="-1" aria-label="${t('Меньше', 'Mai puțin')}">−</button><span>${cart[id]}</span><button data-q="${id}" data-d="1" aria-label="${t('Больше', 'Mai mult')}">+</button></div></li>`; }).join('') : `<li class="c-empty">${t('Пока пусто.', 'Coșul e gol.')}<button class="btn gold" data-goto="sparkling">${t('Посмотреть игристое', 'Vezi spumantele')}</button></li>`;
    $('#cTotal').textContent = lei(sum);
    $('#cPay').hidden = !ids.length;
    $('#cBulk').hidden = n <= 24;
    $('#cartBtn').setAttribute('aria-label', t('Корзина', 'Coș') + (n ? `: ${n}` : ''));
    $('#cSend').hidden = !ids.length;
    order = ids.length ? t('Здравствуйте! Хочу заказать:\n', 'Bună ziua! Aș dori să comand:\n') + ids.map(id => { const w = byId[id]; return `• ${w.n}${w.v ? ', ' + w.v : ''} — ${cart[id]} ${t('шт.', 'buc.')} × ${lei(w.p)}`; }).join('\n') + `\n${t('Итого', 'Total')}: ${lei(sum)}` : '';
    // with the bot, the order travels as a short code: version, then (position in data.js, quantity) pairs
    const pairs = ids.length <= 20 ? ids.flatMap(id => [W.findIndex(x => x.id === id), Math.min(99, cart[id])]) : [];
    const code = pairs.length && !pairs.includes(-1) ? btoa(String.fromCharCode(1, ...pairs)).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '') : '';
    $('#checkout').href = BOT && code ? 'https://t.me/' + BOT + '?start=' + code : ORDER_TO + (order ? '?text=' + encodeURIComponent(order) : '');
    $('#cNote').hidden = true;
    const dn = $('#dockN'); dn.textContent = n; dn.classList.toggle('on', n > 0);
    markCards();
  }
  $('#cItems').addEventListener('click', e => { const q = e.target.closest('[data-q]'); if (!q) return; const id = q.dataset.q; cart[id] = Math.max(0, (cart[id] || 0) + +q.dataset.d); if (!cart[id]) { delete cart[id]; toast(t('Убрали из корзины', 'Scos din coș'), t('Вернуть', 'Anulează'), () => { cart[id] = 1; save(); paintCart(); }, 'undo'); } save(); paintCart(); const back = $(`#cItems [data-q="${id}"][data-d="${q.dataset.d}"]`) || $('#cart .x'); back.focus({ preventScroll: true }); });
  function openCart() { $('#cNote').hidden = true; $('#toast').classList.remove('on', 'act'); sheet($('#cart'), true); }
  $('#cartBtn').onclick = $('#dockCart').onclick = openCart;
  // the link opens Telegram with the message filled in; the clipboard copy is the safety net
  $('#checkout').addEventListener('click', () => {
    const note = $('#cNote');
    const button = (label, run) => { const b = d.createElement('button'); b.type = 'button'; b.className = 'btn ghost wide'; b.textContent = label; b.onclick = run; return b; };
    const show = (text, copied) => {
      note.textContent = text; note.hidden = false;
      const again = button(t('Скопировать ещё раз', 'Copiază din nou'), () => navigator.clipboard && navigator.clipboard.writeText(order).then(() => { again.textContent = t('Скопировано ✓', 'Copiat ✓'); }));
      if (copied) note.append(again);
      note.append(button(t('Очистить корзину', 'Golește coșul'), () => { cart = {}; save(); paintCart(); $('#cart .x').focus({ preventScroll: true }); }));
      note.scrollIntoView({ block: 'nearest' });
    };
    const manual = () => show(t('Если сообщение не появилось в Telegram, продиктуйте заказ по телефону:\n', 'Dacă mesajul nu apare în Telegram, dictează comanda la telefon:\n') + order, false);
    if (navigator.clipboard) navigator.clipboard.writeText(order).then(() => show(t('Остался один шаг: в Telegram нажмите «Отправить». Если поле пустое, вставьте текст, он уже скопирован.', 'A mai rămas un pas: în Telegram apasă „Trimite”. Dacă câmpul e gol, lipește textul, e deja copiat.'), true), manual); else manual();
  });
  paintCart();

  /* ---------- sheets + toast ---------- */
  // the phone's back gesture closes an open sheet: one history entry while any sheet is open
  let opener = null;
  const behind = () => [$('main'), top, dock];
  function sheet(el, on) {
    if (on) { opener = d.activeElement; $('#toast').classList.remove('on', 'act'); }
    else if ($('#toast').dataset.kind === 'undo') $('#toast').classList.remove('on', 'act');
    el.classList.toggle('on', on); el.setAttribute('aria-hidden', String(!on)); d.body.classList.toggle('locked', on);
    behind().forEach(x => x.inert = on);
    if (on) { el.querySelector('.x').focus({ preventScroll: true }); if (!(history.state && history.state.s)) history.pushState({ s: 1 }, ''); }
    else if (opener && opener.isConnected) opener.focus({ preventScroll: true });
  }
  const hideAll = () => $$('.sheet.on').forEach(s => sheet(s, false));
  function closeSheets() { hideAll(); if (history.state && history.state.s) history.back(); }
  addEventListener('popstate', hideAll);
  addEventListener('keydown', e => { if (e.key === 'Escape' && $('.sheet.on')) closeSheets(); });
  let tt;
  function toast(s, label, undo, kind = '') {
    const el = $('#toast'); el.textContent = s; el.dataset.kind = kind;
    el.classList.toggle('act', !!undo);
    if (undo) { const b = d.createElement('button'); b.type = 'button'; b.textContent = label; b.onclick = () => { undo(); el.classList.remove('on', 'act'); }; el.append(b); }
    el.classList.add('on'); clearTimeout(tt); tt = setTimeout(() => el.classList.remove('on', 'act'), undo ? 4500 : 1800);
  }
  // close any sheet first, then travel (history.back is asynchronous)
  function goTo(id) { const open = $('.sheet.on'); if (open) closeSheets(); setTimeout(() => d.getElementById(id).scrollIntoView({ behavior: reduce ? 'auto' : 'smooth' }), open ? 120 : 0); }

  /* ---------- bottle sizes: real formats they sell ---------- */
  const SIZES = [
    { n: t('Пикколо', 'Piccolo'), v: t('0,2 л', '0,2 l'), h: 31, id: 'saomi-doc-02l', g: t('1–2 бокала', '1–2 pahare') },
    { n: t('Бутылка', 'Sticlă'), v: t('0,75 л', '0,75 l'), h: 42, id: 'saomi-doc-075l', g: t('6 бокалов', '6 pahare') },
    { n: t('Магнум', 'Magnum'), v: t('1,5 л', '1,5 l'), h: 51, id: 'saomi-doc-15l-carton', g: t('12 бокалов', '12 pahare') },
    { n: t('Иеровоам', 'Ieroboam'), v: t('3 л', '3 l'), h: 69, id: 'saomi-doc-3l-lemn', g: t('24 бокала', '24 de pahare') },
    { n: t('Мафусаил', 'Matusalem'), v: t('6 л', '6 l'), h: 86, id: 'brunei-docg-6l', g: t('48 бокалов', '48 de pahare') },
    { n: t('Салманазар', 'Salmanazar'), v: t('9 л', '9 l'), h: 100, id: 'brunei-docg-9l', g: t('72 бокала', '72 de pahare') }];
  const lineup = $('#lineup');
  lineup.innerHTML = SIZES.map((s, i) => `<button class="sz${i === 1 ? ' on' : ''}" data-size="${i}" aria-pressed="${i === 1}" aria-label="${s.n} ${s.v}" style="--w:${s.h};--h:calc(${s.h}% - 26px);--dl:${i * 90}ms"><img src="${img(byId[s.id])}" alt="" decoding="async"><span>${s.v}</span></button>`).join('');
  function showSize(i) {
    const s = SIZES[i], w = byId[s.id], box = $('#sizeInfo');
    $$('.sz').forEach((b, j) => { b.classList.toggle('on', j === i); b.setAttribute('aria-pressed', String(j === i)); });
    box.innerHTML = `<h3>${s.n} <em>${s.v}</em></h3><p>${w.n.replace('La Tordera ', '')}<br>≈ ${s.g}</p><p class="pr">${lei(w.p)}</p><button class="btn ghost" data-open="${w.id}">${t('Смотреть', 'Vezi')}</button>`;
    box.classList.remove('swap'); void box.offsetWidth; box.classList.add('swap');
  }
  lineup.addEventListener('click', e => { const b = e.target.closest('[data-size]'); if (b) showSize(+b.dataset.size); });
  showSize(1);
  new IntersectionObserver((en, o) => en.forEach(x => { if (x.isIntersecting) { lineup.classList.add('in'); o.disconnect(); } }), { threshold: .35 }).observe(lineup);

  /* ---------- pick by occasion (a starting suggestion for the owner to adjust) ---------- */
  const OCC = [
    [t('Свидание', 'Întâlnire'), ['torse-doc-075l', 'cartizze-superiore-075', 'falceri-prosecco-rose-extra-dry'], t('Нежные игристые для двоих, среди них розовое.', 'Spumante delicate pentru doi, printre ele și rosé.')],
    [t('Подарок', 'Cadou'), ['alne-doc-15l-lemn', 'cortebra-amarone-riserva-075l', 'paolo-vettoretti-ebrut'], t('Магнум в деревянной коробке, амароне ризерва или фирменный кюве семьи.', 'Magnum în cutie de lemn, Amarone Riserva sau cuvée-ul semnătură al familiei.')],
    [t('Большая компания', 'Companie mare'), ['saomi-doc-3l-lemn', 'brunei-docg-6l', 'casalforte-soave-3l'], t('Большие форматы: одна бутылка на весь стол.', 'Formate mari: o singură sticlă pentru toată masa.')],
    [t('К пасте и мясу', 'La paste și carne'), ['montegradella-valpolicella-classico-superiore', 'il-preciso-075l', 'cortebra-amarone-della-valpolicella-075l'], t('Красные из Венето: от бархатного до мощного.', 'Roșii din Veneto: de la catifelat la puternic.')],
    [t('К десерту', 'La desert'), ['falceri-moscato-spumante-dolce', 'serrai-075l', 'cartizze-superiore-075'], t('Сладкое москато и мягкие игристые с фруктами.', 'Moscato dulce și spumante blânde, bune cu fructe.')],
    [t('Просто пятница', 'Pur și simplu vineri'), ['saomi-doc-075l', 'falceri-prosecco-brut', 'riondo-garda-frizzante'], t('Лёгкое, свежее и недорогое.', 'Ușor, proaspăt și accesibil.')]];
  $('#occ').innerHTML = OCC.map((o, i) => `<button data-occ="${i}" class="${i ? '' : 'on'}">${o[0]}</button>`).join('');
  function showOcc(i) {
    $$('#occ button').forEach((b, j) => { b.classList.toggle('on', j === i); b.setAttribute('aria-pressed', String(j === i)); });
    $('#picks').innerHTML = OCC[i][1].map(id => byId[id]).filter(Boolean).map((w, k) => `<article class="pk" data-card="${w.id}" style="animation-delay:${k * 70}ms"><button class="pic" data-open="${w.id}" aria-label="${w.n}"><img src="${img(w)}" alt="" loading="lazy"></button><small>${w.b || ''}</small><h3>${shortName(w)}</h3><span class="vol">${w.v}</span><div class="pk-row"><b>${lei(w.p)}</b>${addBtn(w)}</div></article>`).join('') + `<p class="pk-why">${OCC[i][2]}</p>` + (i === 1 ? `<button class="pk-more" data-gifts>${t('Подарочные коробки и наборы →', 'Cutii și seturi cadou →')}</button>` : '');
  }
  $('#occ').addEventListener('click', e => { const b = e.target.closest('[data-occ]'); if (!b) return; showOcc(+b.dataset.occ); $('#picks').scrollIntoView({ block: 'nearest', behavior: reduce ? 'auto' : 'smooth' }); });
  $('#picks').addEventListener('click', e => { if (!e.target.closest('[data-gifts]')) return; $('[data-chip="g"]').click(); goTo('catalog'); });
  showOcc(0);
  markCards();

  $('#evening').href = ORDER_TO + '?text=' + encodeURIComponent(t('Здравствуйте! Хотим провести вечер у вас.\nНас будет: \nДата: ', 'Bună ziua! Vrem să organizăm o seară la voi.\nSuntem: \nData: '));
  // F28: the full logo carries a Russian tagline, so the Romanian page uses the mark and the name
  if (ro) $$('img[src="img/logo.svg"]').forEach(i => { i.src = 'img/logo-glass.svg'; i.classList.add('mark'); const n = d.createElement('p'); n.className = 'mark-name'; n.textContent = 'VivaVino'; i.after(n); i.alt = ''; });

  $('#map').src = 'https://www.google.com/maps?q=' + encodeURIComponent('VivaVino, str. Alexei Șciusev 56, Chișinău') + '&z=16&output=embed&hl=' + (ro ? 'ro' : 'ru');

  /* ---------- after the catalogue things rise gently into view ---------- */
  if (!reduce && 'IntersectionObserver' in window && d.body.animate) {
    const rise = new IntersectionObserver(list => list.filter(e => e.isIntersecting).forEach((e, i) => {
      const el = e.target; rise.unobserve(el); el.classList.remove('rv');
      el.animate([{ opacity: 0, translate: '0 34px' }, { opacity: 1, translate: '0 0' }], { duration: 800, delay: i * 110, easing: 'cubic-bezier(.2,.8,.2,1)', fill: 'backwards' });
    }), { rootMargin: '0px 0px -8% 0px' });
    $$('#sizes h2, #sizes .lead, #bar h2, #bar .lead, #bar .ph, .evening h2, .evening .lead, .evening .ctas, .v-photo, .v-info > *').forEach(el => { el.classList.add('rv'); rise.observe(el); });
  }

  /* ---------- go ---------- */
  try {
    const at = JSON.parse(sessionStorage.getItem('vvAt') || 'null'); sessionStorage.removeItem('vvAt');
    if (at) { const put = () => scrollTo({ top: d.getElementById(at[0]).getBoundingClientRect().top + scrollY - at[1], behavior: 'instant' }); put(); addEventListener('load', () => { put(); scroll(); }, { once: true }); }
  } catch {}
  scroll();
})();
