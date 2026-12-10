/* VivaVino draft. Scroll opens the bottle: the wire cage unwinds, the cork pops, foam sprays,
   and bubbles keep rising through the whole page (a finger or the mouse stirs them). */
(() => {
  const d = document, $ = s => d.querySelector(s), $$ = s => [...d.querySelectorAll(s)];
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const W = window.VV || [], byId = Object.fromEntries(W.map(w => [w.id, w]));
  const lei = n => n.toLocaleString('ru-RU') + ' лей';
  const img = w => 'img/p/' + w.id + '.webp';

  /* ---------- 18+ ---------- */
  const gate = $('#gate');
  const pass = () => { gate.classList.add('off'); d.body.classList.remove('locked'); };
  try { if (localStorage.getItem('vv18') === '1') pass(); else d.body.classList.add('locked'); } catch { d.body.classList.add('locked'); }
  $('[data-yes]').onclick = () => { try { localStorage.setItem('vv18', '1'); } catch {} pass(); };
  $('[data-no]').onclick = () => { $('.gate-no').hidden = false; };

  /* ---------- header ---------- */
  const top = $('#top'), pop = $('#pop'), scene = $('.scene');
  const cage = $('#cage'), cork = $('#cork'), hint = $('#hint');

  /* ---------- bubbles + foam on one canvas ---------- */
  const cv = $('#fizz'), g = cv.getContext('2d');
  let CW = 0, CH = 0, DPR = 1, bubbles = [], foam = [], neck = null, popped = false;
  const ptr = { x: -1e4, y: -1e4, vx: 0, vy: 0, t: 0 };
  function size() {
    DPR = Math.min(devicePixelRatio || 1, 2); CW = innerWidth; CH = innerHeight;
    cv.width = CW * DPR; cv.height = CH * DPR; g.setTransform(DPR, 0, 0, DPR, 0, 0);
    const n = Math.round(Math.min(70, CW * CH / 16000));
    bubbles = Array.from({ length: n }, () => bub(Math.random() * CW, Math.random() * CH));
  }
  function bub(x, y, fromNeck) {
    const r = fromNeck ? 1.2 + Math.random() * 3 : 1 + Math.random() * 4.2;
    return { x, y, r, vy: -(0.25 + r * 0.16 + Math.random() * .3), vx: 0, ph: Math.random() * 6.28, w: .4 + Math.random() * .9, a: .25 + Math.random() * .45 };
  }
  function drawBubble(b) {
    g.globalAlpha = b.a;
    g.beginPath(); g.arc(b.x, b.y, b.r, 0, 6.283);
    g.strokeStyle = 'rgba(240,214,160,.9)'; g.lineWidth = Math.max(.7, b.r * .28); g.stroke();
    g.beginPath(); g.arc(b.x - b.r * .35, b.y - b.r * .35, b.r * .3, 0, 6.283); g.fillStyle = 'rgba(255,246,225,.9)'; g.fill();
  }
  function frame(t) {
    g.clearRect(0, 0, CW, CH);
    // stream of tiny bubbles out of the open neck while the scene is on screen
    if (popped && neck && neck.y > -50 && Math.random() < .9) for (let i = 0; i < 2; i++) bubbles.push(bub(neck.x + (Math.random() - .5) * neck.w * .6, neck.y, true));
    const sp = reduce ? 0 : 1;
    for (let i = bubbles.length - 1; i >= 0; i--) {
      const b = bubbles[i];
      const dx = b.x - ptr.x, dy = b.y - ptr.y, dd = dx * dx + dy * dy;
      if (dd < 9000 && t - ptr.t < 600) { const f = (1 - dd / 9000) * .9; b.vx += (dx / 95) * f + ptr.vx * .04 * f; b.vy += (dy / 95) * f * .6 + ptr.vy * .03 * f; }
      b.vx *= .94; b.vy = b.vy * .97 + -(0.25 + b.r * .16) * .03;
      b.ph += .03;
      b.x += (b.vx + Math.sin(b.ph) * b.w * .35) * sp; b.y += b.vy * sp;
      if (b.y < -20 || b.x < -30 || b.x > CW + 30) {
        if (bubbles.length > 260) { bubbles.splice(i, 1); continue; }
        Object.assign(b, bub(Math.random() * CW, CH + 10));
      }
      drawBubble(b);
    }
    if (bubbles.length > 220) bubbles.splice(0, bubbles.length - 220);
    // foam: droplets with gravity + soft mist
    for (let i = foam.length - 1; i >= 0; i--) {
      const f = foam[i]; f.vy += f.mist ? -.02 : .32; f.vx *= .985; f.x += f.vx; f.y += f.vy; f.life -= f.mist ? .012 : .016;
      if (f.life <= 0) { foam.splice(i, 1); continue; }
      g.globalAlpha = Math.max(0, f.life) * (f.mist ? .22 : .9);
      g.beginPath(); g.arc(f.x, f.y, f.r * (f.mist ? 1 + (1 - f.life) * 3 : 1), 0, 6.283);
      g.fillStyle = f.mist ? '#fff6e6' : (f.c || '#fffaf0'); g.fill();
    }
    g.globalAlpha = 1;
    requestAnimationFrame(frame);
  }
  function spray(x, y) {
    if (reduce) return;
    for (let i = 0; i < 170; i++) {
      const a = -Math.PI / 2 + (Math.random() - .5) * 1.05, s = 6 + Math.random() * 15;
      foam.push({ x: x + (Math.random() - .5) * 20, y, vx: Math.cos(a) * s, vy: Math.sin(a) * s, r: 1.2 + Math.random() * 3.8, life: .8 + Math.random() * .5, c: Math.random() < .3 ? '#F2DFAE' : null });
    }
    for (let i = 0; i < 26; i++) { const a = -Math.PI / 2 + (Math.random() - .5) * 1.4; foam.push({ mist: 1, x, y: y - 10, vx: Math.cos(a) * 2.2, vy: Math.sin(a) * 3, r: 10 + Math.random() * 16, life: 1 }); }
    for (let i = 0; i < 40; i++) bubbles.push(bub(x + (Math.random() - .5) * 60, y + Math.random() * 30, true));
  }
  const move = (x, y, t) => { ptr.vx = x - ptr.x; ptr.vy = y - ptr.y; if (Math.abs(ptr.vx) > 200) ptr.vx = ptr.vy = 0; ptr.x = x; ptr.y = y; ptr.t = t; };
  addEventListener('pointermove', e => move(e.clientX, e.clientY, performance.now()), { passive: true });
  addEventListener('touchmove', e => { const p = e.touches[0]; move(p.clientX, p.clientY, performance.now()); }, { passive: true });

  /* ---------- the bottle follows the scroll ---------- */
  const POP = .42;
  function scroll() {
    const r = pop.getBoundingClientRect(), span = pop.offsetHeight - innerHeight;
    const p = Math.min(1, Math.max(0, -r.top / span));
    top.classList.toggle('solid', r.bottom < innerHeight * .4);
    hint.classList.toggle('gone', p > .04);
    if (!popped) {
      const q = Math.min(1, p / POP), e = q * q;
      cage.style.transform = `translateY(${-e * 120}px) rotate(${e * 40 - Math.sin(q * 18) * 3}deg)`;
      cage.style.opacity = String(1 - Math.max(0, (q - .55) / .45));
      cork.style.transform = `translateY(${-q * q * 26}px) rotate(${Math.sin(q * 34) * q * 3}deg)`;
    }
    if (!reduce) {
      if (!popped && p >= POP) doPop();
      else if (popped && p < POP - .14) unPop();
    }
    // where the neck is now (bubbles come out of it)
    const nb = $('.bottle').getBoundingClientRect(), k = nb.height / 900;
    neck = { x: nb.left + nb.width / 2, y: nb.top + 214 * k, w: 104 * k };
    if (r.bottom < 0) neck.y = -100;
  }
  function doPop() {
    popped = true;
    const cb = cork.getBoundingClientRect();
    cork.style.transform = ''; cork.classList.add('fly'); cage.style.opacity = '0';
    scene.classList.add('popped');
    spray(cb.left + cb.width / 2, cb.top + cb.height * .8);
  }
  function unPop() {
    popped = false; cork.classList.remove('fly'); scene.classList.remove('popped');
  }
  addEventListener('scroll', scroll, { passive: true });
  addEventListener('resize', () => { size(); scroll(); });

  /* ---------- sparkling rail ---------- */
  const FEAT = ['brunei-docg-075', 'torse-doc-075l', 'cartizze-superiore-075', 'falceri-prosecco-brut', 'saomi-doc-02l', 'paolo-vettoretti-ebrut', 'tittoni-075l', 'brunei-docg-9l'];
  $('#rail').innerHTML = FEAT.map(id => byId[id]).filter(Boolean).map(w =>
    `<button class="rcard" data-open="${w.id}"><div class="pic"><img src="${img(w)}" alt="${w.n}" loading="lazy"></div><h3>${w.n.replace('La Tordera ', '')}</h3><div class="meta"><span>${w.v}</span><b>${lei(w.p)}</b></div></button>`).join('');

  /* ---------- catalog ---------- */
  const CH_ = [['all', 'Все вина'], ['s', 'Игристое'], ['r', 'Красное'], ['wp', 'Белое и розе'], ['big', 'Большие бутылки'], ['a', 'Бокалы и аксессуары'], ['g', 'Подарки']];
  let cur = 'all', showAll = false;
  const fit = (w, c) => c === 'all' ? 'srwp'.includes(w.t) : c === 'big' ? !!w.big : c === 'wp' ? (w.t === 'w' || w.t === 'p') : w.t === c;
  $('#chips').innerHTML = CH_.map(([k, l]) => `<button class="chip${k === cur ? ' on' : ''}" data-chip="${k}" role="tab">${l}</button>`).join('');
  function renderGrid() {
    const list = W.filter(w => fit(w, cur)), lim = showAll ? list.length : 12;
    $('#grid').innerHTML = list.slice(0, lim).map((w, i) =>
      `<article class="card" style="animation-delay:${Math.min(i, 8) * 40}ms"><button class="pic" data-open="${w.id}" aria-label="${w.n}"><img src="${img(w)}" alt="" loading="lazy">${w.big ? `<span class="tag">${w.v.split(' ·')[0]}</span>` : ''}</button>
       <h3>${w.n}</h3><p class="v">${w.v || w.b || '&nbsp;'}</p><div class="row"><b>${lei(w.p)}</b><button class="add" data-add="${w.id}" aria-label="В корзину: ${w.n}">+</button></div></article>`).join('')
      + (list.length > lim ? `<button class="btn ghost more" data-more>Показать все (${list.length})</button>` : '');
    const m = $('[data-more]'); if (m) $('#grid').after(m);
  }
  d.addEventListener('click', e => {
    const c = e.target.closest('[data-chip]');
    if (c) { cur = c.dataset.chip; showAll = false; $$('.chip').forEach(x => x.classList.toggle('on', x === c)); $$('[data-more]').forEach(x => x.remove()); renderGrid(); return; }
    if (e.target.closest('[data-more]')) { showAll = true; $$('[data-more]').forEach(x => x.remove()); renderGrid(); return; }
    const a = e.target.closest('[data-add]');
    if (a) { addToCart(a.dataset.add); a.classList.add('done'); a.textContent = '✓'; setTimeout(() => { a.classList.remove('done'); a.textContent = '+'; }, 1200); return; }
    const o = e.target.closest('[data-open]');
    if (o) { openItem(o.dataset.open); return; }
    if (e.target.closest('[data-close]')) { closeSheets(); return; }
  });
  renderGrid();

  /* ---------- wine card ---------- */
  let openId = null;
  function openItem(id) {
    const w = byId[id]; if (!w) return; openId = id;
    $('#iImg').src = img(w); $('#iImg').alt = w.n;
    $('#iBrand').textContent = w.b || 'VivaVino'; $('#iName').textContent = w.n; $('#iVol').textContent = w.v;
    $('#iDesc').textContent = w.d; $('#iNotes').innerHTML = w.k ? `<b>Во вкусе:</b> ${w.k}` : '';
    $('#iPrice').textContent = lei(w.p);
    sheet($('#item'), true);
  }
  $('#iAdd').onclick = () => { if (openId) addToCart(openId); closeSheets(); };

  /* ---------- cart (kept in the browser for the draft) ---------- */
  let cart = {};
  try { cart = JSON.parse(localStorage.getItem('vvCart') || '{}'); } catch {}
  const save = () => { try { localStorage.setItem('vvCart', JSON.stringify(cart)); } catch {} };
  function addToCart(id) {
    cart[id] = (cart[id] || 0) + 1; save(); paintCart();
    const b = $('#cartBtn'); b.classList.remove('bump'); void b.offsetWidth; b.classList.add('bump');
    toast('Добавили: ' + byId[id].n.replace('La Tordera ', ''));
  }
  function paintCart() {
    const ids = Object.keys(cart).filter(id => byId[id] && cart[id] > 0);
    const n = ids.reduce((s, id) => s + cart[id], 0), sum = ids.reduce((s, id) => s + cart[id] * byId[id].p, 0);
    const nb = $('#cartN'); nb.textContent = n; nb.classList.toggle('on', n > 0);
    $('#cItems').innerHTML = ids.length ? ids.map(id => { const w = byId[id]; return `<li><img src="${img(w)}" alt=""><div><p class="nm">${w.n}</p><p class="pr">${w.v ? w.v + ' · ' : ''}${lei(w.p)}</p></div><div class="qty"><button data-q="${id}" data-d="-1" aria-label="Меньше">−</button><span>${cart[id]}</span><button data-q="${id}" data-d="1" aria-label="Больше">+</button></div></li>`; }).join('') : '<li class="c-empty">Пока пусто. Начните с игристого 🥂</li>';
    $('#cTotal').textContent = lei(sum);
    $('#checkout').disabled = !ids.length;
  }
  $('#cItems').addEventListener('click', e => { const q = e.target.closest('[data-q]'); if (!q) return; const id = q.dataset.q; cart[id] = Math.max(0, (cart[id] || 0) + +q.dataset.d); if (!cart[id]) delete cart[id]; save(); paintCart(); });
  $('#cartBtn').onclick = () => { $('#cNote').hidden = true; sheet($('#cart'), true); };
  $('#checkout').onclick = () => { $('#cNote').hidden = false; };
  paintCart();

  /* ---------- sheets + toast ---------- */
  // the phone's back gesture closes an open sheet: one history entry while any sheet is open
  function sheet(el, on) { el.classList.toggle('on', on); el.setAttribute('aria-hidden', String(!on)); d.body.classList.toggle('locked', on); if (on && !(history.state && history.state.s)) history.pushState({ s: 1 }, ''); }
  function closeSheets() { $$('.sheet.on').forEach(s => sheet(s, false)); if (history.state && history.state.s) history.replaceState(null, ''); }
  addEventListener('popstate', () => $$('.sheet.on').forEach(s => { s.classList.remove('on'); s.setAttribute('aria-hidden', 'true'); d.body.classList.remove('locked'); }));
  addEventListener('keydown', e => { if (e.key === 'Escape') closeSheets(); });
  let tt; function toast(s) { const t = $('#toast'); t.textContent = s; t.classList.add('on'); clearTimeout(tt); tt = setTimeout(() => t.classList.remove('on'), 1800); }

  /* ---------- go ---------- */
  size(); scroll(); requestAnimationFrame(frame);
  if (reduce) { /* no scroll theatre: show the opened bottle right away */ popped = true; cork.classList.add('fly'); cage.style.opacity = '0'; scene.classList.add('popped'); }
})();
