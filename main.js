/* VivaVino draft. Scroll opens the bottle by sabrage: the wire cage comes off, a sabre slides up
   the neck and strikes the lip, the head flies off with the cork, foam sprays.
   Bubbles live only in this opening scene (a finger or the mouse stirs them) and fade out below it. */
(() => {
  const d = document, $ = s => d.querySelector(s), $$ = s => [...d.querySelectorAll(s)];
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const W = window.VV || [], byId = Object.fromEntries(W.map(w => [w.id, w]));
  const lei = n => n.toLocaleString('ru-RU') + ' лей';
  const img = w => 'img/p/' + w.id + '.webp';

  /* ---------- 18+ ---------- */
  const gate = $('#gate');
  const rest = () => [$('main'), $('#top'), $('#dock')];
  const pass = () => { gate.classList.add('off'); d.body.classList.remove('locked'); rest().forEach(x => x.inert = false); };
  try { if (localStorage.getItem('vv18') === '1') pass(); else d.body.classList.add('locked'); } catch { d.body.classList.add('locked'); }
  if (!gate.classList.contains('off')) { rest().forEach(x => x.inert = true); $('[data-yes]').focus({ preventScroll: true }); }
  $('[data-yes]').onclick = () => { try { localStorage.setItem('vv18', '1'); } catch {} pass(); };
  $('[data-no]').onclick = () => { $('.gate-no').hidden = false; };

  /* ---------- header ---------- */
  const top = $('#top'), pop = $('#pop'), scene = $('.scene');
  const cage = $('#cage'), cork = $('#cork'), saber = $('#saber'), hint = $('#hint');
  const foil = $('#foil'), cut = $('#cut'), dock = $('#dock');

  /* ---------- bubbles + foam on one canvas ---------- */
  const cv = $('#fizz'), g = cv.getContext('2d');
  let CW = 0, CH = 0, DPR = 1, bubbles = [], foam = [], popped = false, pinned = true, fizzA = 1, NB = 0;
  // the open neck right now: read from the drawing itself, so it follows the tilt and the drop
  function mouth() { const c = cut.getBoundingClientRect(); return { x: c.left + c.width / 2, y: c.top + c.height / 2, w: c.width }; }
  // direction the neck points, in canvas radians (straight up is -90deg)
  const axis = () => (-90 + (parseFloat(getComputedStyle(scene).getPropertyValue('--tilt')) || 0)) * Math.PI / 180;
  const ptr = { x: -1e4, y: -1e4, vx: 0, vy: 0, t: 0 };
  function size() {
    DPR = Math.min(devicePixelRatio || 1, 2); CW = innerWidth; CH = innerHeight;
    cv.width = CW * DPR; cv.height = CH * DPR; g.setTransform(DPR, 0, 0, DPR, 0, 0);
    const n = NB = Math.round(Math.min(70, CW * CH / 16000));
    bubbles = Array.from({ length: n }, () => bub(Math.random() * CW, Math.random() * CH));
  }
  function bub(x, y, fromNeck) {
    const r = fromNeck ? 1.2 + Math.random() * 3 : 1 + Math.random() * 4.2;
    return { nk: !!fromNeck, x, y, r, vy: -(0.25 + r * 0.16 + Math.random() * .3), vx: 0, ph: Math.random() * 6.28, w: .4 + Math.random() * .9, a: .25 + Math.random() * .45 };
  }
  function drawBubble(b) {
    g.globalAlpha = b.a;
    g.beginPath(); g.arc(b.x, b.y, b.r, 0, 6.283);
    g.strokeStyle = 'rgba(240,214,160,.9)'; g.lineWidth = Math.max(.7, b.r * .28); g.stroke();
    g.beginPath(); g.arc(b.x - b.r * .35, b.y - b.r * .35, b.r * .3, 0, 6.283); g.fillStyle = 'rgba(255,246,225,.9)'; g.fill();
  }
  let raf = 0;
  function run() { if (!raf && !reduce && !reel) raf = requestAnimationFrame(frame); }
  function frame(t) {
    raf = 0;
    g.clearRect(0, 0, CW, CH);
    if (fizzA === 0) { foam.length = 0; bubbles = bubbles.filter(x => !x.nk); while (bubbles.length < NB) bubbles.push(bub(Math.random() * CW, Math.random() * CH)); return; }   // nothing to draw below the opening scene
    // stream of tiny bubbles out of the open neck while the scene is on screen
    if (popped && pinned && !reduce) {
      const m = mouth(), a = axis();
      for (let i = 0; i < 2; i++) {
        const b = bub(m.x + (Math.random() - .5) * m.w * .4, m.y + (Math.random() - .5) * m.w * .3, true), s = 2 + Math.random() * 3;
        b.vx = Math.cos(a) * s; b.vy = Math.sin(a) * s; bubbles.push(b);
      }
    }
    const sp = reduce ? 0 : 1;
    for (let i = bubbles.length - 1; i >= 0; i--) {
      const b = bubbles[i];
      const dx = b.x - ptr.x, dy = b.y - ptr.y, dd = dx * dx + dy * dy;
      if (dd < 9000 && t - ptr.t < 600) { const f = (1 - dd / 9000) * .9; b.vx += (dx / 95) * f + ptr.vx * .04 * f; b.vy += (dy / 95) * f * .6 + ptr.vy * .03 * f; }
      b.vx *= .94; b.vy = b.vy * .97 + -(0.25 + b.r * .16) * .03;
      b.ph += .03;
      b.x += (b.vx + Math.sin(b.ph) * b.w * .35) * sp; b.y += b.vy * sp;
      if (b.y < -20 || b.x < -30 || b.x > CW + 30) {
        if (b.nk) { bubbles.splice(i, 1); continue; }
        Object.assign(b, bub(Math.random() * CW, CH + 10));
      }
      drawBubble(b);
    }
    // over the cap: drop the oldest bubbles from the neck, never the ambient ones
    for (let i = 0, extra = bubbles.length - 220; extra > 0 && i < bubbles.length;) if (bubbles[i].nk) { bubbles.splice(i, 1); extra--; } else i++;
    // foam: droplets with gravity + soft mist
    for (let i = foam.length - 1; i >= 0; i--) {
      const f = foam[i]; f.vy += f.mist ? -.02 : .32; f.vx *= .985; f.x += f.vx; f.y += f.vy; f.life -= f.mist ? .012 : .016;
      if (f.life <= 0) { foam.splice(i, 1); continue; }
      g.globalAlpha = Math.max(0, f.life) * (f.mist ? .22 : .9);
      g.beginPath(); g.arc(f.x, f.y, f.r * (f.mist ? 1 + (1 - f.life) * 3 : 1), 0, 6.283);
      g.fillStyle = f.mist ? '#fff6e6' : (f.c || '#fffaf0'); g.fill();
    }
    g.globalAlpha = 1;
    run();
  }
  function spray(x, y) {
    if (reduce) return;
    const dir = axis();
    for (let i = 0; i < 170; i++) {
      const a = dir + (Math.random() - .5) * .8, s = 6 + Math.random() * 15;
      foam.push({ x: x + (Math.random() - .5) * 20, y, vx: Math.cos(a) * s, vy: Math.sin(a) * s, r: 1.2 + Math.random() * 3.8, life: .8 + Math.random() * .5, c: Math.random() < .3 ? '#F2DFAE' : null });
    }
    for (let i = 0; i < 26; i++) { const a = dir + (Math.random() - .5) * 1.1; foam.push({ mist: 1, x, y, vx: Math.cos(a) * 2.6, vy: Math.sin(a) * 2.6, r: 10 + Math.random() * 16, life: 1 }); }
    for (let i = 0; i < 40; i++) bubbles.push(bub(x + (Math.random() - .5) * 60, y + Math.random() * 30, true));
  }
  const move = (x, y, t) => { ptr.vx = x - ptr.x; ptr.vy = y - ptr.y; if (Math.abs(ptr.vx) > 200) ptr.vx = ptr.vy = 0; ptr.x = x; ptr.y = y; ptr.t = t; };
  addEventListener('pointermove', e => move(e.clientX, e.clientY, performance.now()), { passive: true });
  addEventListener('touchmove', e => { const p = e.touches[0]; move(p.clientX, p.clientY, performance.now()); }, { passive: true });

  /* ---------- video version (video.html): the real sabrage, scrubbed by the scroll ---------- */
  // frames drawn on a canvas, because seeking a <video> by scroll stutters on phones
  let reel = null;
  const rc = $('#reelCv');
  if (rc) {
    const N = 58, STRIKE = 15, ctx = rc.getContext('2d');
    let want = reduce ? N - 1 : 0;
    const frames = [];
    const paint = () => { for (let i = want; i >= 0; i--) if (frames[i].complete && frames[i].naturalWidth) { ctx.drawImage(frames[i], 0, 0, rc.width, rc.height); return; } };
    for (let i = 0; i < N; i++) { const im = new Image(); im.onload = () => { if (i <= want) paint(); }; im.src = `img/reel/${String(i + 1).padStart(3, '0')}.webp`; frames.push(im); }
    reel = { show(p) { want = reduce ? N - 1 : Math.round(Math.min(1, p / .85) * (N - 1)); paint(); scene.classList.toggle('popped', want >= STRIKE); } };
  }

  /* ---------- the bottle follows the scroll ---------- */
  const POP = .6;
  const catalogEl = $('#catalog');
  function scroll() {
    const r = pop.getBoundingClientRect(), span = pop.offsetHeight - innerHeight;
    const p = Math.min(1, Math.max(0, -r.top / span));
    top.classList.toggle('solid', r.bottom < innerHeight * .4);
    hint.classList.toggle('gone', p > .04);
    dock.classList.toggle('on', r.bottom < innerHeight * .4);
    // the glass turns light while the cream catalogue is underneath it
    const cr = catalogEl.getBoundingClientRect();
    top.classList.toggle('light', cr.top < 40 && cr.bottom > 40);
    dock.classList.toggle('light', cr.top < innerHeight - 45 && cr.bottom > innerHeight - 45);
    if (reel) { cv.style.display = 'none'; reel.show(p); return; }
    if (!reduce && popped && p < POP - .14) unPop();
    if (!popped) {
      const q = Math.min(1, p / POP);
      // 1) the cage and foil come off, 2) the sabre slides along the neck towards the lip
      const c = Math.min(1, q / .35), e = c * c;
      cage.style.transform = `translateY(${-e * 120}px) rotate(${e * 40 - Math.sin(c * 18) * 3}deg)`;
      cage.style.opacity = String(1 - Math.max(0, (c - .55) / .45));
      const f = Math.min(1, Math.max(0, (q - .1) / .32));
      foil.style.transform = `translate(${-f * f * 110}px, ${f * f * 60}px) rotate(${-f * 34}deg)`;
      foil.style.opacity = String(1 - Math.max(0, (f - .45) / .55));
      const s = Math.min(1, Math.max(0, (q - .32) / .68));
      saber.style.transform = `translateY(${620 - s * 540}px)`;
      saber.style.opacity = String(Math.min(1, s * 4));
      cork.style.transform = `rotate(${Math.sin(q * 34) * Math.max(0, q - .7) * 4}deg)`;
    }
    if (!reduce && !popped && p >= POP) doPop();
    pinned = r.bottom >= innerHeight * 1.02;   // stream only while the bottle is pinned on screen
    // bubbles belong to the opening scene only: fade them out as it scrolls away
    fizzA = Math.min(1, Math.max(0, (r.bottom - innerHeight * .35) / (innerHeight * .5)));
    cv.style.opacity = fizzA.toFixed(3);
    if (fizzA > 0) run();
  }
  function doPop() {
    popped = true;
    const m = mouth();
    cork.style.transform = ''; cork.classList.add('fly'); cage.style.opacity = '0'; foil.style.opacity = '0';
    scene.classList.add('popped');
    spray(m.x, m.y);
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

  $$('[data-rail]').forEach(b => b.onclick = () => $('#rail').scrollBy({ left: +b.dataset.rail * $('#rail').clientWidth * .8, behavior: reduce ? 'auto' : 'smooth' }));

  /* ---------- catalog ---------- */
  const CH_ = [['all', 'Все вина'], ['s', 'Игристое'], ['r', 'Красное'], ['wp', 'Белое и розе'], ['big', 'Большие бутылки'], ['a', 'Бокалы и аксессуары'], ['g', 'Подарки']];
  let cur = 'all', showAll = false;
  const fit = (w, c) => c === 'all' ? 'srwp'.includes(w.t) : c === 'big' ? !!w.big : c === 'wp' ? (w.t === 'w' || w.t === 'p') : w.t === c;
  $('#chips').innerHTML = CH_.map(([k, l]) => `<button class="chip${k === cur ? ' on' : ''}" data-chip="${k}" aria-pressed="${k === cur}">${l}</button>`).join('');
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
    if (c) { cur = c.dataset.chip; showAll = false; $$('.chip').forEach(x => { x.classList.toggle('on', x === c); x.setAttribute('aria-pressed', String(x === c)); }); const row = $('#chips'); row.scrollTo({ left: c.offsetLeft - (row.clientWidth - c.offsetWidth) / 2, behavior: 'smooth' }); $$('[data-more]').forEach(x => x.remove()); renderGrid(); return; }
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
    $('#iBrand').textContent = w.b || ''; $('#iBrand').hidden = !w.b; $('#iName').textContent = w.n; $('#iVol').textContent = w.v;
    $('#iDesc').textContent = w.d; $('#iNotes').innerHTML = w.k ? `<b>Во вкусе:</b> ${w.k}` : '';
    $('#iPrice').textContent = lei(w.p);
    sheet($('#item'), true);
  }
  $('#iAdd').onclick = () => { if (openId) addToCart(openId); closeSheets(); };

  /* ---------- cart (kept in the browser for the draft) ---------- */
  let cart = {}, order = '';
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
    $('#cSend').hidden = !ids.length;
    order = ids.length ? 'Здравствуйте! Хочу заказать:\n' + ids.map(id => { const w = byId[id]; return `• ${w.n}${w.v ? ', ' + w.v : ''} — ${cart[id]} шт. × ${lei(w.p)}`; }).join('\n') + `\nИтого: ${lei(sum)}` : '';
    $('#checkout').href = 'https://t.me/+37369303069' + (order ? '?text=' + encodeURIComponent(order) : '');
    $('#cNote').hidden = true;
    const dn = $('#dockN'); dn.textContent = n; dn.classList.toggle('on', n > 0);
  }
  $('#cItems').addEventListener('click', e => { const q = e.target.closest('[data-q]'); if (!q) return; const id = q.dataset.q; cart[id] = Math.max(0, (cart[id] || 0) + +q.dataset.d); if (!cart[id]) delete cart[id]; save(); paintCart(); });
  $('#cartBtn').onclick = $('#dockCart').onclick = () => { $('#cNote').hidden = true; sheet($('#cart'), true); };
  // the link opens Telegram with the message filled in; the clipboard copy is the safety net
  $('#checkout').addEventListener('click', () => {
    const note = $('#cNote');
    const show = t => { note.textContent = t; note.hidden = false; };
    const manual = () => show('Если сообщение не появилось в Telegram, продиктуйте заказ по телефону:\n' + order);
    if (navigator.clipboard) navigator.clipboard.writeText(order).then(() => show('Список заказа скопирован. Если в Telegram поле пустое, просто вставьте его.'), manual); else manual();
  });
  paintCart();

  /* ---------- sheets + toast ---------- */
  // the phone's back gesture closes an open sheet: one history entry while any sheet is open
  let opener = null;
  const behind = () => [$('main'), top, dock];
  function sheet(el, on) {
    if (on) opener = d.activeElement;
    el.classList.toggle('on', on); el.setAttribute('aria-hidden', String(!on)); d.body.classList.toggle('locked', on);
    behind().forEach(x => x.inert = on);
    if (on) { el.querySelector('.x').focus({ preventScroll: true }); if (!(history.state && history.state.s)) history.pushState({ s: 1 }, ''); }
    else if (opener && opener.isConnected) opener.focus({ preventScroll: true });
  }
  const hideAll = () => $$('.sheet.on').forEach(s => sheet(s, false));
  function closeSheets() { hideAll(); if (history.state && history.state.s) history.back(); }
  addEventListener('popstate', hideAll);
  addEventListener('keydown', e => { if (e.key === 'Escape' && $('.sheet.on')) closeSheets(); });
  let tt; function toast(s) { const t = $('#toast'); t.textContent = s; t.classList.add('on'); clearTimeout(tt); tt = setTimeout(() => t.classList.remove('on'), 1800); }

  /* ---------- bottle sizes: real formats they sell ---------- */
  const SIZES = [
    { n: 'Пикколо', v: '0,2 л', h: 31, id: 'saomi-doc-02l', g: '1–2 бокала' },
    { n: 'Бутылка', v: '0,75 л', h: 42, id: 'saomi-doc-075l', g: '6 бокалов' },
    { n: 'Магнум', v: '1,5 л', h: 51, id: 'saomi-doc-15l-carton', g: '12 бокалов' },
    { n: 'Иеровоам', v: '3 л', h: 69, id: 'saomi-doc-3l-lemn', g: '24 бокала' },
    { n: 'Мафусаил', v: '6 л', h: 86, id: 'brunei-docg-6l', g: '48 бокалов' },
    { n: 'Салманазар', v: '9 л', h: 100, id: 'brunei-docg-9l', g: '72 бокала' }];
  const BOT = '<path d="M25 0h10v10c0 28 3 38 12 58 8 18 11 27 11 46v79c0 4-3 7-7 7H9c-4 0-7-3-7-7v-79c0-19 3-28 11-46 9-20 12-30 12-58z" fill="#16231c"/><path d="M24 0h12v44c-4 2-8 2-12 0z" fill="#d8b36a"/><path d="M8 120c14-4 30-4 44 0v30c-14-4-30-4-44 0z" fill="#8e1520"/><path d="M18 70c-5 12-7 22-7 40" stroke="rgba(255,255,255,.25)" stroke-width="3" fill="none" stroke-linecap="round"/>';
  const lineup = $('#lineup');
  lineup.innerHTML = SIZES.map((s, i) => `<button class="sz${i === 5 ? ' on' : ''}" data-size="${i}" aria-pressed="${i === 5}" aria-label="${s.n} ${s.v}" style="--h:calc(${s.h}% - 26px);--dl:${i * 90}ms"><svg viewBox="0 0 60 190" aria-hidden="true">${BOT}</svg><span>${s.v}</span></button>`).join('');
  function showSize(i) {
    const s = SIZES[i], w = byId[s.id], box = $('#sizeInfo');
    $$('.sz').forEach((b, j) => { b.classList.toggle('on', j === i); b.setAttribute('aria-pressed', String(j === i)); });
    box.innerHTML = `<h3>${s.n} <em>${s.v}</em></h3><p>≈ ${s.g} · ${w.n.replace('La Tordera ', '')}</p><p class="pr">${lei(w.p)}</p><button class="btn ghost" data-open="${w.id}">Смотреть</button>`;
    box.classList.remove('swap'); void box.offsetWidth; box.classList.add('swap');
  }
  lineup.addEventListener('click', e => { const b = e.target.closest('[data-size]'); if (b) showSize(+b.dataset.size); });
  showSize(5);
  new IntersectionObserver((en, o) => en.forEach(x => { if (x.isIntersecting) { lineup.classList.add('in'); o.disconnect(); } }), { threshold: .35 }).observe(lineup);

  /* ---------- pick by occasion (a starting suggestion for the owner to adjust) ---------- */
  const OCC = [
    ['Свидание', ['torse-doc-075l', 'cartizze-superiore-075', 'falceri-prosecco-rose-extra-dry'], 'Нежные игристые для двоих, среди них розовое.'],
    ['Подарок', ['alne-doc-15l-lemn', 'cortebra-amarone-riserva-075l', 'paolo-vettoretti-ebrut'], 'Магнум в деревянной коробке, амароне ризерва или фирменный кюве семьи.'],
    ['Большая компания', ['saomi-doc-3l-lemn', 'brunei-docg-6l', 'casalforte-soave-3l'], 'Большие форматы: одна бутылка — на весь стол.'],
    ['К пасте и мясу', ['montegradella-valpolicella-classico-superiore', 'il-preciso-075l', 'cortebra-amarone-della-valpolicella-075l'], 'Красные из Венето: от бархатного до мощного.'],
    ['К десерту', ['falceri-moscato-spumante-dolce', 'serrai-075l', 'cartizze-superiore-075'], 'Сладкое москато и мягкие игристые с фруктами.'],
    ['Просто пятница', ['saomi-doc-075l', 'falceri-prosecco-brut', 'riondo-garda-frizzante'], 'Лёгкое, свежее и недорогое.']];
  $('#occ').innerHTML = OCC.map((o, i) => `<button data-occ="${i}" class="${i ? '' : 'on'}">${o[0]}</button>`).join('');
  function showOcc(i) {
    $$('#occ button').forEach((b, j) => { b.classList.toggle('on', j === i); b.setAttribute('aria-pressed', String(j === i)); });
    $('#picks').innerHTML = OCC[i][1].map(id => byId[id]).filter(Boolean).map((w, k) => `<button class="pk" data-open="${w.id}" style="animation-delay:${k * 70}ms"><div class="pic"><img src="${img(w)}" alt="" loading="lazy"></div><h3>${w.n.replace('La Tordera ', '')}</h3><b>${lei(w.p)}</b></button>`).join('') + `<p class="pk-why">${OCC[i][2]}</p>`;
  }
  $('#occ').addEventListener('click', e => { const b = e.target.closest('[data-occ]'); if (b) showOcc(+b.dataset.occ); });
  showOcc(0);

  /* ---------- go ---------- */
  size();
  if (reduce && !reel) { /* no scroll theatre: one still frame at the moment of the strike (see CSS) */ popped = true; cork.classList.add('fly'); cage.style.opacity = '0'; foil.style.opacity = '0'; saber.style.opacity = '1'; scene.classList.add('popped'); }
  scroll(); run();
})();
