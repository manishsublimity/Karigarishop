/* eslint-disable */
// "Try the Look." runway — the <runway-section> custom element (vanilla JS, as in the original export).
(() => {
'use strict';
const CATALOG = {"source":"https://nike-makknzjs.myshopify.com/pages/runway","looks":[{"name":"The City Edit","description":"A charcoal knit and easy denim.","image":"https://reel-ref-try-the-look.vercel.app/assets/original-look-1.webp","products":["tatum-5-orbit-copy","tshirt","sweatshirt"]},{"name":"Gallery Opening","description":"A clean white tee and relaxed denim.","image":"https://reel-ref-try-the-look.vercel.app/assets/original-look-5.webp","products":["tatum-5-orbit","hoodie-black","tshirt"]},{"name":"Gallery Opening","description":"Olive knitwear. A grounded palette.","image":"https://reel-ref-try-the-look.vercel.app/assets/original-look-4.webp","products":["sweatshirt-plus","tatum-5-orbit","tshirt"]},{"name":"Studio Day","description":"Black, white and laid-back denim.","image":"https://reel-ref-try-the-look.vercel.app/assets/original-look-6.webp","products":["hoodie-black","tatum-5-orbit-copy","tshirt"]},{"name":"Studio Day","description":"Burgundy layers. A tailored perspective.","image":"https://reel-ref-try-the-look.vercel.app/assets/original-look-3.webp","products":["sweatshirt","tatum-5-orbit","tshirt"]},{"name":"Studio Day","description":"A grey crew and your favourite denim.","image":"https://reel-ref-try-the-look.vercel.app/assets/original-look-2.webp","products":["hoodie","air-jordan-12-retro-copy","tshirt"]}],"items":[{"id":"tatum-5-orbit-copy","name":"Air Jordan 12 Retro","type":"From the original lookbook","price":149,"image":"https://reel-ref-try-the-look.vercel.app/assets/source-tatum-5-orbit-copy.webp","sizes":["40","41","42","43","44","45","46"],"variants":[{"id":57015167025457,"a":true,"o":["40"]},{"id":57015167058225,"a":true,"o":["41"]},{"id":57015167090993,"a":true,"o":["42"]},{"id":57015167123761,"a":true,"o":["43"]},{"id":57015167156529,"a":true,"o":["44"]},{"id":57015167189297,"a":true,"o":["45"]},{"id":57015167222065,"a":true,"o":["46"]}],"url":"https://nike-makknzjs.myshopify.com/products/tatum-5-orbit-copy"},{"id":"tshirt","name":"Tshirt","type":"From the original lookbook","price":199,"image":"https://reel-ref-try-the-look.vercel.app/assets/source-tshirt.webp","sizes":["S","L","M","XL"],"variants":[{"id":56835911582001,"a":true,"o":["S"]},{"id":56835911614769,"a":true,"o":["L"]},{"id":56835911647537,"a":true,"o":["M"]},{"id":56835911680305,"a":true,"o":["XL"]}],"url":"https://nike-makknzjs.myshopify.com/products/tshirt"},{"id":"sweatshirt","name":"Sweatshirt","type":"From the original lookbook","price":199,"image":"https://reel-ref-try-the-look.vercel.app/assets/source-sweatshirt.webp","sizes":["S","L","M","XL"],"variants":[{"id":56835806396721,"a":true,"o":["S"]},{"id":56835806429489,"a":true,"o":["L"]},{"id":56835806462257,"a":true,"o":["M"]},{"id":56835806495025,"a":true,"o":["XL"]}],"url":"https://nike-makknzjs.myshopify.com/products/sweatshirt"},{"id":"tatum-5-orbit","name":"Tatum 5 Orbit","type":"From the original lookbook","price":149,"image":"https://reel-ref-try-the-look.vercel.app/assets/source-tatum-5-orbit.webp","sizes":["40","41","42","43","44","45","46"],"variants":[{"id":57015166730545,"a":true,"o":["40"]},{"id":57015166763313,"a":true,"o":["41"]},{"id":57015166796081,"a":true,"o":["42"]},{"id":57015166828849,"a":true,"o":["43"]},{"id":57015166861617,"a":true,"o":["44"]},{"id":57015166894385,"a":true,"o":["45"]},{"id":57015166927153,"a":true,"o":["46"]}],"url":"https://nike-makknzjs.myshopify.com/products/tatum-5-orbit"},{"id":"hoodie-black","name":"Hoodie Black","type":"From the original lookbook","price":199,"image":"https://reel-ref-try-the-look.vercel.app/assets/source-hoodie-black.webp","sizes":["S","L","M","XL"],"variants":[{"id":56836251681073,"a":true,"o":["S"]},{"id":56836251713841,"a":true,"o":["L"]},{"id":56836251746609,"a":true,"o":["M"]},{"id":56836251779377,"a":true,"o":["XL"]}],"url":"https://nike-makknzjs.myshopify.com/products/hoodie-black"},{"id":"sweatshirt-plus","name":"Sweatshirt Plus","type":"From the original lookbook","price":199,"image":"https://reel-ref-try-the-look.vercel.app/assets/source-sweatshirt-plus.webp","sizes":["S","L","M","XL"],"variants":[{"id":56836143743281,"a":true,"o":["S"]},{"id":56836143776049,"a":true,"o":["L"]},{"id":56836143808817,"a":true,"o":["M"]},{"id":56836143841585,"a":true,"o":["XL"]}],"url":"https://nike-makknzjs.myshopify.com/products/sweatshirt-plus"},{"id":"hoodie","name":"Hoodie","type":"From the original lookbook","price":199,"image":"https://reel-ref-try-the-look.vercel.app/assets/source-hoodie.webp","sizes":["S","L","M","XL"],"variants":[{"id":56836002185521,"a":true,"o":["S"]},{"id":56836002218289,"a":true,"o":["L"]},{"id":56836002251057,"a":true,"o":["M"]},{"id":56836002283825,"a":true,"o":["XL"]}],"url":"https://nike-makknzjs.myshopify.com/products/hoodie"},{"id":"air-jordan-12-retro-copy","name":"Luka 5","type":"From the original lookbook","price":149,"image":"https://reel-ref-try-the-look.vercel.app/assets/source-air-jordan-12-retro-copy.webp","sizes":["40","41","42","43","44","45","46"],"variants":[{"id":57015176364337,"a":true,"o":["40"]},{"id":57015176397105,"a":true,"o":["41"]},{"id":57015176429873,"a":true,"o":["42"]},{"id":57015176462641,"a":true,"o":["43"]},{"id":57015176495409,"a":true,"o":["44"]},{"id":57015176528177,"a":true,"o":["45"]},{"id":57015176560945,"a":true,"o":["46"]}],"url":"https://nike-makknzjs.myshopify.com/products/air-jordan-12-retro-copy"}]};
const reduce = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
const wrapN = (v, n) => ((v % n) + n) % n;

/* ======================= styling bag ======================= */
const Bag = (() => {
  const KEY = 'runway-styling-bag-v3';
  let entries = [];
  let catalog = null;
  let toastT = 0;
  const load = () => {
    try {
      const raw = JSON.parse(localStorage.getItem(KEY) || '[]');
      entries = (Array.isArray(raw) ? raw : []).filter((e) => e && Number.isSafeInteger(e.id) && Number.isSafeInteger(e.quantity) && e.quantity >= 1 && e.quantity <= 20).slice(0, 50);
    } catch { entries = []; }
  };
  const save = () => { try { localStorage.setItem(KEY, JSON.stringify(entries)); } catch { /* ignore */ } };
  const getCatalog = () => {
    if (catalog) return catalog;
    const c = CATALOG;
    if (!c || !Array.isArray(c.items)) throw new Error('The product list could not load.');
    const ok = c.items.every((it) => typeof it.id === 'string' && typeof it.name === 'string' && Number.isFinite(it.price) && it.price >= 0
      && Array.isArray(it.variants) && it.variants.every((v) => Number.isSafeInteger(v.id) && typeof v.a === 'boolean' && Array.isArray(v.o) && v.o.every((o) => typeof o === 'string')));
    if (!ok) throw new Error('The product list is unavailable.');
    catalog = c;
    return c;
  };
  const find = (vid) => {
    for (const it of getCatalog().items) { const v = it.variants.find((x) => x.id === vid); if (v) return { it, v }; }
    return null;
  };
  const usd = (n) => new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' }).format(n);
  const toast = (msg) => {
    const el = document.getElementById('bag-status'); if (!el) return;
    el.textContent = msg; el.classList.add('is-on');
    clearTimeout(toastT); toastT = setTimeout(() => el.classList.remove('is-on'), 2500);
  };
  const count = () => entries.reduce((s, e) => s + e.quantity, 0);
  const render = () => {
    document.querySelectorAll('[data-cart-count]').forEach((n) => { n.textContent = String(count()); });
    const box = document.getElementById('bag-items'); const total = document.getElementById('bag-total'); const exp = document.getElementById('export-bag');
    if (!box) return;
    box.textContent = '';
    if (!entries.length) {
      const p = document.createElement('p'); p.className = 'bag-note'; p.textContent = 'Your styling bag is empty. Choose a size beside a piece to save it.'; box.append(p);
      total.textContent = ''; exp.disabled = true; return;
    }
    let sum = 0;
    entries.forEach((e) => {
      const f = find(e.id); if (!f) return;
      const url = new URL(f.it.url);
      if (url.hostname !== 'nike-makknzjs.myshopify.com') throw new Error('Unexpected product link');
      sum += f.it.price * e.quantity;
      const row = document.createElement('div'); row.className = 'bag-row';
      const img = document.createElement('img'); img.src = f.it.image; img.alt = f.it.name;
      const det = document.createElement('div');
      const h3 = document.createElement('h3'); h3.textContent = f.it.name;
      const p = document.createElement('p'); p.textContent = `Size ${f.v.o[0]} · Quantity ${e.quantity} · ${usd(f.it.price)}`;
      const a = document.createElement('a'); a.href = url.href; a.target = '_blank'; a.rel = 'noopener noreferrer'; a.textContent = 'View original piece ↗';
      det.append(h3, p, a);
      const rm = document.createElement('button'); rm.textContent = '×'; rm.setAttribute('aria-label', `Remove ${f.it.name}`);
      rm.addEventListener('click', () => { entries = entries.filter((x) => x.id !== e.id); save(); render(); });
      row.append(img, det, rm); box.append(row);
    });
    total.textContent = `Reference subtotal ${usd(sum)}`; exp.disabled = false;
  };
  const add = async (items) => {
    for (const { id } of items) { const f = find(id); if (!f || !f.v.a) throw new Error('Please choose an available size.'); }
    items.forEach(({ id, quantity }) => {
      const e = entries.find((x) => x.id === id);
      if (e) e.quantity = Math.min(20, e.quantity + quantity); else entries.push({ id, quantity });
    });
    entries = entries.slice(0, 50); save(); render();
    toast(items.length > 1 ? 'Look saved to your styling bag' : 'Piece saved to your styling bag');
  };
  const exportList = () => {
    const lines = entries.map((e) => { const f = find(e.id); return f ? `${f.it.name} · Size ${f.v.o[0]} · Quantity ${e.quantity}\n${f.it.url}` : ''; }).filter(Boolean);
    const text = ['RUNWAY — STYLING SHORTLIST', 'Reference prices; no order or payment has been placed.', '', ...lines].join('\n\n');
    const url = URL.createObjectURL(new Blob([text], { type: 'text/plain;charset=utf-8' }));
    const a = document.createElement('a'); a.href = url; a.download = 'runway-outfit-shortlist.txt'; document.body.append(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  };
  const init = () => {
    load(); render();
    const dlg = document.getElementById('bag-dialog');
    document.getElementById('open-bag')?.addEventListener('click', () => { render(); dlg.showModal(); });
    document.getElementById('close-bag')?.addEventListener('click', () => dlg.close());
    document.getElementById('export-bag')?.addEventListener('click', exportList);
    dlg?.addEventListener('click', (ev) => {
      const r = dlg.getBoundingClientRect();
      if (ev.clientX < r.left || ev.clientX > r.right || ev.clientY < r.top || ev.clientY > r.bottom) dlg.close();
    });
  };
  return { init, add };
})();

/* ======================= runway section ======================= */
class RunwaySection extends HTMLElement {
  connectedCallback() {
    if (this._ready) return;
    this._ready = true;
    const $ = (s) => this.querySelector(s); const $$ = (s) => [...this.querySelectorAll(s)];
    this.stage = $('[data-rw-stage]'); this.actors = $('[data-rw-actors]');
    this.heroes = $$('[data-rw-hero]'); this.ticks = $$('[data-rw-tick]'); this.panels = $$('[data-rw-panel]');
    this.live = $('[data-rw-live]'); this.lb = $('[data-rw-lb]'); this.lbStage = $('[data-rw-lb-stage]');
    this.n = this.heroes.length;
    this.speed = Number(this.dataset.speed) || 5000;
    const FEEL = { balanced: { K: 95, lag: 0.04 } };
    const feel = FEEL[this.dataset.feel] || FEEL.balanced;
    this.K = feel.K; this.C = 2 * Math.sqrt(feel.K); this.lag = feel.lag;
    this.blur = this.dataset.blur === 'true';
    this.index = 0; this.target = 0;
    const start = reduce() ? 0 : 1.15;
    this.cur = -start; this.vel = 0;
    this.playing = false; this.engaged = false; this.panelHover = false; this.zoomed = false; this.dragging = false; this.visible = false;
    this.raf = 0; this.last = 0; this.timer = 0; this.ro = null; this.io = null;

    // bodies: originals + deep clones so the ring has N = n·ceil(8/n)
    const originals = $$('[data-rw-model]');
    this.N = this.n * Math.ceil(8 / this.n);
    for (let a = this.n; a < this.N; a++) {
      const c = originals[a % this.n].cloneNode(true);
      c.dataset.rwClone = ''; c.dataset.index = String(a % this.n);
      c.querySelectorAll('img').forEach((im) => { im.loading = 'lazy'; });
      this.actors.append(c);
    }
    this.bodies = $$('[data-rw-model]').map((el, a) => ({ el, a, w: 0, x: -start, g: -start, v: 0, goal: 0, trip: null, b: -1 }));
    this.bodies.forEach((s) => { const look = s.a % this.n; s.goal = wrapN(s.a - 0, this.N); s.x = s.goal + start; s.g = s.x; s.look = look; });

    // images appear in one step once decoded
    this.querySelectorAll('[data-model-image]').forEach((im) => {
      const done = () => im.classList.add('is-decoded');
      if (im.decode) im.decode().then(done).catch(() => { if (im.naturalWidth) done(); else im.addEventListener('load', done, { once: true }); });
      else if (im.complete) done(); else im.addEventListener('load', done, { once: true });
    });

    this.classList.add('rw--js');
    this.mobile = window.innerWidth <= 749;
    this.vh = window.innerHeight; this.vw = window.innerWidth;
    this.measure();
    this.setIndex(0, true);
    this.bind();
    this.detectFeet();
    this.initCursor();
    if (this.dataset.autoplay === 'true' && !reduce() && !(window.Shopify && window.Shopify.designMode)) this.play(true);
    if (reduce()) this.classList.add('is-revealed');
  }

  disconnectedCallback() {
    cancelAnimationFrame(this.raf); cancelAnimationFrame(this._craf); clearTimeout(this.timer); clearTimeout(this._rz);
    this.ro?.disconnect(); this.io?.disconnect(); this.io2?.disconnect();
    (this._off || []).forEach((f) => f());
    this.closeSheet?.(); this.host?.remove();
  }

  on(t, ev, fn, opt) { t.addEventListener(ev, fn, opt); (this._off ||= []).push(() => t.removeEventListener(ev, fn, opt)); }

  /* ---------- measure ---------- */
  measure() {
    const mobile = window.innerWidth <= 749;
    if (mobile !== this.mobile) { this.mobile = mobile; if (!mobile) this.closeSheet?.(); }
    let frameH;
    if (!mobile) {
      let hh = 0;
      document.querySelectorAll('.shopify-section-group-header-group, #shopify-section-header, #shopify-section-announcement-bar').forEach((el) => {
        if (!el.contains(this) && el.offsetParent !== null) hh += el.getBoundingClientRect().height;
      });
      frameH = Math.max(380, window.innerHeight - hh);
    } else {
      if (window.innerWidth !== this.vw || Math.abs(window.innerHeight - this.vh) >= 160) { this.vw = window.innerWidth; this.vh = window.innerHeight; }
      frameH = (this.vh * clamp(Number(this.dataset.mheightVh) || 109, 50, 120)) / 100;
    }
    this.style.setProperty('--rw-frame-h', `${Math.round(frameH)}px`);
    const r = this.stage.getBoundingClientRect();
    this.W = r.width; this.H = r.height;
    this.fs = mobile ? 1 : 1.08;
    this.style.setProperty('--rw-fs', this.fs);
    const modelH = mobile ? Math.max(200, Math.round(this.H - 24 - 18)) : Math.max(200, Math.round((this.H - 34 - 18) / 1.08));
    this.stage.style.setProperty('--rw-model-h', `${modelH}px`);
    const hx = mobile ? 0.3 * this.W : 0.5 * this.W; const hy = mobile ? 22 : 34;
    this.stage.style.setProperty('--rw-hx', `${hx}px`); this.stage.style.setProperty('--rw-hy', `${hy}px`);
    this.style.setProperty('--rw-ax', `${((hx / this.W) * 100).toFixed(2)}%`);
    this.bodies.forEach((s) => { s.w = s.el.offsetWidth || modelH * 0.5625; });
    this.unit = mobile ? Math.max(90, this.W * 0.32 * 1.6) : Math.max(120, 0.3 * this.W);
    this.renderAll(); this.kick();
  }

  /* ---------- placement ---------- */
  put(s, x, bottom, scale, op, blur, z) {
    const w = s.w || 0;
    if (x + (w * scale) / 2 < -4 || x - (w * scale) / 2 > this.W + 4) op = 0;
    // site variant: hide a figure while the stage edge would slice it
    if (this.dataset.noClip === 'true') { const half = ((w * scale) / 2) * 0.62; if (x - half < 0 || x + half > this.W) op = 0; }
    const el = s.el;
    el.style.transform = `translate3d(${x.toFixed(2)}px, ${(-bottom).toFixed(2)}px, 0) translateX(-50%) scale(${scale.toFixed(4)})`;
    el.style.opacity = op.toFixed(3); el.style.zIndex = z;
    el.style.visibility = op < 0.01 ? 'hidden' : 'visible';
    el.style.pointerEvents = op < 0.5 ? 'none' : 'auto';
    const b = this.blur ? Math.round(blur * 10) / 10 : 0;
    if (b !== s.b) { el.style.filter = b > 0.05 ? `blur(${b}px)` : ''; s.b = b; }
  }

  renderAll() {
    if (!this.W) return;
    const W = this.W; const H = this.H; const still = this.classList.contains('rw--still');
    if (!this.mobile) {
      const cx = 0.5 * W; const R = 0.46 * W; const P = 1.65 * W; const floor = H - 34; const horizon = 0.36 * H; const step = (2 * Math.PI) / this.N;
      this.bodies.forEach((s) => {
        let phi = wrapN((s.a - this.cur) * step, 2 * Math.PI); if (phi > Math.PI) phi -= 2 * Math.PI;
        const z = R * (1 - Math.cos(phi)); const persp = P / (P + z); const sl = Math.abs(phi) / step;
        const scale = persp * (1 + (this.fs - 1) * clamp(1 - sl, 0, 1));
        const x = cx + R * Math.sin(phi) * persp;
        const feet = horizon + (floor - horizon) * persp;
        const blur = sl <= 1 ? 1.8 * sl : Math.min(1.8 + (sl - 1) * 2, 6.5);
        let op = clamp((Math.cos(phi) + 0.55) / 0.3, 0, 1);
        if (still && sl < 0.02) op = 0;
        this.put(s, x, H - feet, scale, op, blur, Math.round(scale * 1000));
      });
    } else {
      const ax = 0.3; const ay = 22; const sx = 0.32; const sy = 22; const sr = 0.76; const ex = 0.55; const d = 4;
      this.bodies.forEach((s) => {
        let k = s.x; let e = -1;
        if (s.trip) {
          const u = clamp(Math.abs(s.x - s.trip.from) / Math.max(1e-6, Math.abs(s.goal - s.trip.from)), 0, 1);
          if (s.goal > s.trip.from) { if (u < 0.5) e = 2 * u * 1.4; else k = s.goal + 2 * (1 - u); }
          else if (u < 0.5) k = s.trip.from + 2 * u; else e = 2 * (1 - u) * 1.4;
        } else if (k < 0) e = Math.min(-k, 1.4);
        if (e >= 0) {
          this.put(s, W * (ax - ex * e), ay - 22 * e, 1 + 0.14 * e, Math.max(0, 1 - 1.05 * e), 4 * Math.min(e, 1), 1100);
        } else {
          let op = k <= d - 1 ? 1 - 0.13 * k : Math.max(0, 0.61 * (d - k));
          if (still && Math.abs(k) < 0.02) op = 0;
          this.put(s, W * (ax + sx * k), ay + sy * k, sr ** k, op, Math.min(0.9 * k, 3.2), 1000 - Math.round(10 * k));
        }
      });
    }
  }

  /* ---------- loop ---------- */
  kick() { if (!this.raf && this.visible && !document.hidden) { this.last = 0; this.raf = requestAnimationFrame((t) => this.frame(t)); } }
  setStill(v) { if (v !== this.classList.contains('rw--still')) this.classList.toggle('rw--still', v); }
  frame(t) {
    this.raf = 0;
    const dt = this.last ? Math.min(0.034, (t - this.last) / 1000) : 1 / 60; this.last = t;
    let settled = true;
    if (!this.mobile) {
      if (reduce()) { this.cur = this.target; this.vel = 0; }
      else if (this.dragging) { this.cur = this.target; this.vel = 0; settled = false; }
      else {
        const h = dt / 3;
        for (let i = 0; i < 3; i++) { const acc = -this.K * (this.cur - this.target) - this.C * this.vel; this.vel += acc * h; this.cur += this.vel * h; }
        if (Math.abs(this.cur - this.target) <= 0.0005 && Math.abs(this.vel) <= 0.0005) { this.cur = this.target; this.vel = 0; } else settled = false;
      }
    } else {
      this.cur = this.target;
      this.bodies.forEach((s) => {
        const goal = wrapN(s.a - this.target, this.N);
        if (Math.abs(goal - s.goal) > this.N / 2 && !this.dragging) s.trip = { from: s.x };
        s.goal = goal;
        let target = goal;
        if (s.trip) target = goal; // the trip path is drawn in renderAll from `from` → goal
        if (reduce()) { s.x = target; s.g = target; s.v = 0; s.trip = null; return; }
        const tau = this.dragging ? 0.016 : s.trip ? 0.1 : 0.03 + 0.04 * Math.min(goal, 4);
        s.g += (target - s.g) * (1 - Math.exp(-dt / tau));
        const h = dt / 3;
        for (let i = 0; i < 3; i++) { const acc = -this.K * (s.x - s.g) - this.C * s.v; s.v += acc * h; s.x += s.v * h; }
        if (s.trip && Math.abs(s.x - goal) < 0.02) s.trip = null;
        if (Math.abs(s.x - goal) <= 0.0006 && Math.abs(s.v) <= 0.0006 && Math.abs(s.g - goal) <= 0.0006) { s.x = goal; s.g = goal; s.v = 0; s.trip = null; } else settled = false;
      });
    }
    if (this.dragging) settled = false;
    this.setStill(settled);
    this.renderAll();
    if (!settled) this.kick();
  }

  /* ---------- index ---------- */
  rank(a) {
    if (!this.mobile) { let k = wrapN(a - Math.round(this.target), this.N); if (k > this.N / 2) k -= this.N; return k; }
    return wrapN(a - Math.round(this.target), this.N);
  }
  setIndex(i, silent = false) {
    const prev = this.index; const changed = i !== prev || silent;
    this.index = i;
    this.bodies.forEach((s) => {
      const k = this.rank(s.a); const ok = k !== 0 && Math.abs(k) <= (this.mobile ? 3 : 2);
      const hit = s.el.querySelector('.rw__hit'); if (hit) hit.tabIndex = ok ? 0 : -1;
      if (ok) s.el.removeAttribute('aria-hidden'); else s.el.setAttribute('aria-hidden', 'true');
    });
    this.kick();
    if (!changed) return;
    if (!silent) { this.closeZoom(); if (this.mobile) this.closeSheet(); }
    this.style.setProperty('--rw-progress', ((i + 1) / this.n).toFixed(3));
    this.heroes.forEach((h, k) => {
      h.classList.toggle('is-on', k === i); h.classList.toggle('was', k === prev && k !== i);
      h.setAttribute('aria-hidden', k === i ? 'false' : 'true');
      const z = h.querySelector('[data-rw-zoom]'); if (z) z.tabIndex = k === i ? 0 : -1;
    });
    if (!silent) {
      if (!reduce()) { this.stage.classList.remove('is-sweep'); void this.stage.offsetWidth; this.stage.classList.add('is-sweep'); }
      if (this.live) this.live.textContent = `Look ${i + 1}: ${this.heroes[i].dataset.name}`;
    }
    this.ticks.forEach((t, k) => { t.setAttribute('aria-current', String(k === i)); t.classList.toggle('is-past', k < i); });
    this.panels.forEach((p, k) => { p.hidden = k !== i; if (!silent) p.classList.remove('is-in'); });
    const panel = this.panels[i];
    if (!silent) { void panel.offsetWidth; panel.classList.add('is-in'); }
    const label = this.querySelector('[data-rw-pieces]');
    if (label) {
      label.textContent = panel.querySelector('template[data-rw-pieces-text]')?.content.textContent.trim() || '';
      if (!silent) { label.classList.remove('is-swap'); void label.offsetWidth; label.classList.add('is-swap'); }
    }
    this.hot(null);
    this.restartBar();
  }
  moveTo(T) { this.target = T; this.setStill(false); this.setIndex(wrapN(T, this.n)); this.kick(); }
  next() { this.moveTo(Math.round(this.target) + 1); }
  prev() { this.moveTo(Math.round(this.target) - 1); }
  go(i) { let d = wrapN(i - this.index, this.n); if (d > this.n / 2) d -= this.n; this.moveTo(Math.round(this.target) + d); }

  /* ---------- autoplay ---------- */
  play(on) {
    this.playing = on; this.classList.toggle('is-playing', on);
    this.querySelector('[data-rw-auto]')?.setAttribute('aria-pressed', String(on));
    this.restartBar();
  }
  restartBar() {
    clearTimeout(this.timer);
    this.ticks.forEach((t) => t.classList.remove('is-run'));
    if (!this.playing) return;
    void this.offsetWidth;
    this.ticks[this.index]?.classList.add('is-run');
    this.timer = setTimeout(() => {
      if (this.playing && this.visible && !this.dragging && !document.hidden && !this.panelHover && !this.zoomed && !this.engaged) this.next();
      else this.restartBar();
    }, this.speed);
  }
  engage() { this.engaged = true; this.play(false); }

  /* ---------- hot linking ---------- */
  hot(n, scroll = false) {
    this.querySelectorAll('.is-hot').forEach((e) => e.classList.remove('is-hot'));
    if (n == null) return;
    const scope = this.zoomed ? this.lbStage : this.heroes[this.index];
    scope?.querySelector(`[data-rw-pin="${n}"]`)?.classList.add('is-hot');
    const card = this.panels[this.index].querySelector(`[data-rw-card="${n}"]`);
    if (!card) return;
    card.classList.add('is-hot');
    if (!scroll) return;
    const behavior = reduce() ? 'auto' : 'smooth';
    const list = card.parentElement;
    if (list.scrollWidth > list.clientWidth + 2) list.scrollTo({ left: card.offsetLeft - list.offsetLeft - 20, behavior });
    else if (list.scrollHeight > list.clientHeight + 2) list.scrollTo({ top: card.offsetTop - list.offsetTop - 12, behavior });
    else { const r = card.getBoundingClientRect(); if (r.top < 0 || r.bottom > window.innerHeight - 140) window.scrollBy({ top: r.top - 0.3 * window.innerHeight, behavior }); }
  }

  /* ---------- popup ---------- */
  /* open a given look straight away (used when coming back from a product page) */
  openLook(i) {
    if (!this.heroes?.[i] || (this.zoomed && this.index === i)) return;
    if (this.index !== i) this.go(i);
    this.openZoom(true);
  }
  /* the section can be taller than the screen: how much of it sits below the fold / behind the tab bar */
  fitZoom() {
    const bar = parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--tabbar-h')) || 0;
    const top = this.getBoundingClientRect().top + window.scrollY;
    this.style.setProperty('--rw-cut', `${Math.max(0, Math.round(this.offsetHeight - (window.innerHeight - top - bar)))}px`);
  }
  openZoom(instant = false) {
    if (this.zoomed) return;
    this.fitZoom();
    if (window.scrollY > 0) window.scrollTo({ top: 0, behavior: reduce() || instant ? 'auto' : 'smooth' });
    this.engage(); this.hot(null);
    const hero = this.heroes[this.index];
    const fig = hero.querySelector('.rw__figure');
    const a = fig.getBoundingClientRect();
    const wrap = document.createElement('div'); wrap.className = 'rw__lb-model';
    wrap.append(hero.querySelector('.rw__shadow').cloneNode(true), fig.cloneNode(true));
    wrap.querySelector('[data-rw-zoom]')?.remove();
    wrap.querySelectorAll('.rw__pin').forEach((p) => { p.tabIndex = 0; });
    wrap.querySelectorAll('img').forEach((im) => { im.loading = 'eager'; im.classList.add('is-decoded'); });
    const foot = hero.style.getPropertyValue('--rw-foot'); if (foot) wrap.style.setProperty('--rw-foot', foot);
    this.lbStage.textContent = ''; this.lbStage.append(wrap);
    const sr = this.lbStage.getBoundingClientRect();
    const h = Math.max(160, Math.min(sr.height, sr.width / 0.5625));
    wrap.style.setProperty('--rw-model-h', `${h}px`);
    wrap.querySelectorAll('img').forEach((im) => { im.sizes = `${Math.round(h * 0.5625)}px`; });
    this.querySelector('[data-rw-lb-kicker]').textContent = `${this.lb.dataset.word} ${String(this.index + 1).padStart(2, '0')}`;
    this.querySelector('[data-rw-lb-name]').textContent = hero.dataset.name;
    this.zoomed = true; this.classList.add('rw--zoom'); this.lb.setAttribute('aria-hidden', 'false');
    const b = wrap.querySelector('.rw__figure').getBoundingClientRect();
    this._at = `translate3d(${a.left - b.left}px, ${a.bottom - b.bottom}px, 0) scale(${a.height / b.height})`;
    if (!reduce() && !instant) {
      wrap.style.transformOrigin = '0 100%'; wrap.style.transition = 'none'; wrap.style.transform = this._at;
      void wrap.offsetWidth; wrap.style.transition = ''; wrap.style.transform = '';
    }
    this.querySelector('[data-rw-zoom-close]')?.focus({ preventScroll: true });
    this.dispatchEvent(new CustomEvent('rw:open', { detail: this.index }));
  }
  closeZoom() {
    if (!this.zoomed) return;
    const wrap = this.lbStage.querySelector('.rw__lb-model');
    if (wrap && !reduce() && this._at) wrap.style.transform = this._at;
    const hadFocus = this.lb.contains(document.activeElement);
    this.zoomed = false; this.classList.remove('rw--zoom'); this.lb.setAttribute('aria-hidden', 'true');
    clearTimeout(this._lbT); this._lbT = setTimeout(() => { if (!this.zoomed) this.lbStage.textContent = ''; }, 950);
    if (hadFocus) this.stage.focus({ preventScroll: true });
    this.restartBar();
    this.dispatchEvent(new CustomEvent('rw:close'));
  }

  /* ---------- pickers / bag ---------- */
  variantsOf(picker) { try { return JSON.parse(picker.querySelector('[data-rw-variants]').textContent); } catch { return []; } }
  syncPicker(picker, initial = false) {
    const card = picker._card || picker.closest('[data-rw-card]');
    const vars = this.variantsOf(picker);
    const sel = [...picker.querySelectorAll('input[type=radio]:checked')].map((r) => r.value);
    const match = vars.find((v) => v.a && v.o.every((o, i) => o === sel[i]));
    picker.querySelectorAll('.rw__pill').forEach((p) => {
      const val = p.querySelector('input').value; const idx = Number(p.querySelector('input').dataset.rwOption);
      const ok = vars.some((v) => v.a && v.o[idx] === val && v.o.every((o, i) => i === idx || o === sel[i]));
      p.classList.toggle('is-unavailable', !ok);
    });
    const btn = picker.querySelector('[data-rw-confirm]'); const lab = btn.querySelector('[data-rw-confirm-label]');
    btn.disabled = !match; lab.textContent = match ? lab.dataset.add : this.dataset.msgSoldout;
    if (match) card.dataset.selected = String(match.id); else delete card.dataset.selected;
    if (!initial) card.dataset.touched = '1';
  }
  togglePicker(card) {
    const picker = card._picker || card.querySelector('[data-rw-picker]'); card._picker = picker; picker._card = card;
    const add = card.querySelector('[data-rw-add]');
    const open = picker.hidden || (this.host && picker.parentElement !== card && !this.host.classList.contains('is-open'));
    if (this.mobile) {
      if (this.sheetCard === card) { this.closeSheet(); return; }
      this.closeSheet();
      if (!open && !picker.hidden) return;
      this.openSheet(card, picker);
    } else {
      picker.hidden = !picker.hidden;
    }
    const isOpen = !picker.hidden;
    card.classList.toggle('is-picking', isOpen); add.setAttribute('aria-expanded', String(isOpen));
    if (isOpen) {
      this.syncPicker(picker, true);
      picker.querySelector('input:checked')?.focus({ preventScroll: true });
      if (!this.mobile) this.revealCard(card);
    }
  }
  revealCard(card) {
    const list = card.parentElement; const behavior = reduce() ? 'auto' : 'smooth';
    if (list.scrollHeight > list.clientHeight + 2) {
      const top = card.offsetTop - list.offsetTop; if (top + card.offsetHeight > list.scrollTop + list.clientHeight || top < list.scrollTop) list.scrollTo({ top: top - 12, behavior });
    }
  }
  openSheet(card, picker) {
    if (!this.host) {
      this.host = document.createElement('div'); this.host.className = 'rw-sheet-host';
      const scrim = document.createElement('button'); scrim.className = 'rw__pick-scrim'; scrim.dataset.rwPickClose = ''; scrim.tabIndex = -1; scrim.setAttribute('aria-hidden', 'true');
      this.host.append(scrim); document.body.append(this.host);
      const cs = getComputedStyle(this);
      ['--rw-panel', '--rw-text', '--rw-muted', '--rw-line', '--rw-accent', '--rw-on-accent', '--rw-btn-bg', '--rw-btn-fg', '--rw-btn-radius', '--rw-pill-radius', '--rw-bar-r', '--rw-thumb-radius', '--rw-pt-size', '--rw-price', '--rw-opt', '--rw-ease', '--rw-ease-sheet', '--rw-ease-spring']
        .forEach((v) => this.host.style.setProperty(v, cs.getPropertyValue(v)));
      this.host.style.fontFamily = cs.fontFamily; this.host.style.color = cs.color;
      this.host.addEventListener('click', (e) => this.onClick(e));
      this.host.addEventListener('change', (e) => { const p = e.target.closest('[data-rw-picker]'); if (p) { this.engage(); this.syncPicker(p); } });
      this.host.addEventListener('keydown', (e) => { if (e.key === 'Escape') { const c = this.sheetCard; this.closeSheet(); c?.querySelector('[data-rw-add]')?.focus(); } });
    }
    picker._home = card; this.host.append(picker); picker.hidden = false;
    this.sheetCard = card; this.host.classList.add('is-open'); this.classList.add('rw--picking');
  }
  closeSheet() {
    if (!this.host || !this.sheetCard) return;
    const card = this.sheetCard; const picker = card._picker;
    if (picker) { picker.hidden = true; card.append(picker); }
    card.classList.remove('is-picking'); card.querySelector('[data-rw-add]')?.setAttribute('aria-expanded', 'false');
    this.host.classList.remove('is-open'); this.classList.remove('rw--picking'); this.sheetCard = null;
  }
  closePicker(card) {
    const picker = card._picker || card.querySelector('[data-rw-picker]');
    if (this.mobile && this.sheetCard === card) this.closeSheet();
    else if (picker) { picker.hidden = true; card.classList.remove('is-picking'); }
  }
  async addCards(cards, cta) {
    const items = cards.map((c) => ({ id: Number(c.dataset.selected || c.dataset.variantId), quantity: 1 }));
    cards.forEach((c) => c.classList.add('is-loading')); cta?.classList.add('is-loading');
    const panel = this.panels[this.index]; const msg = panel.querySelector('[data-rw-msg]');
    try {
      await Bag.add(items);
      cards.forEach((c) => {
        c.classList.remove('is-loading'); c.classList.add('is-added'); this.closePicker(c);
        const btn = c.querySelector('[data-rw-add]'); btn.setAttribute('aria-label', btn.dataset.addedLabel); btn.removeAttribute('aria-expanded');
      });
      if (navigator.vibrate && this.mobile && !reduce()) navigator.vibrate(12);
      this.checkComplete(panel);
    } catch (err) {
      cards.forEach((c) => c.classList.remove('is-loading'));
      if (msg) { msg.hidden = false; msg.textContent = err?.message || this.dataset.msgError; }
    } finally { cta?.classList.remove('is-loading'); }
  }
  checkComplete(panel) {
    const cards = [...panel.querySelectorAll('[data-rw-card]')];
    if (cards.length >= 2 && cards.every((c) => c.classList.contains('is-added'))) {
      panel.classList.add('is-complete'); const m = panel.querySelector('[data-rw-msg]'); if (m) { m.hidden = true; m.textContent = ''; }
    }
  }
  addAll(btn) {
    const panel = this.panels[this.index];
    if (panel.classList.contains('is-complete') || btn.classList.contains('is-loading')) return;
    const msg = panel.querySelector('[data-rw-msg]'); if (msg) { msg.hidden = true; msg.textContent = ''; }
    const cards = [...panel.querySelectorAll('[data-rw-card]')].filter((c) => !c.classList.contains('is-added'));
    const ready = cards.filter((c) => c.dataset.variantId || (c.dataset.touched && c.dataset.selected));
    const pending = cards.filter((c) => !ready.includes(c));
    if (ready.length) this.addCards(ready, btn);
    if (pending.length) {
      (this.mobile ? pending.slice(0, 1) : pending).forEach((c) => { const p = c._picker || c.querySelector('[data-rw-picker]'); if (p.hidden || p.parentElement !== c) this.togglePicker(c); });
      if (!this.mobile) this.revealCard(pending[0]);
      if (msg) { msg.hidden = false; msg.textContent = this.dataset.msgChoose.replace('[items]', pending.map((c) => c.dataset.title).join(', ')); }
    }
  }

  /* ---------- events ---------- */
  onClick(e) {
    const t = e.target;
    const pickClose = t.closest('[data-rw-pick-close]');
    if (pickClose) { const c = this.sheetCard || pickClose.closest('[data-rw-card]'); if (this.sheetCard) this.closeSheet(); else if (c) this.closePicker(c); return; }
    if (t.closest('[data-rw-zoom-close]')) { this.closeZoom(); return; }
    if (this.zoomed && (t === this.lb || t === this.lbStage)) { this.closeZoom(); return; }
    if (t.closest('[data-rw-zoom]')) { this.openZoom(); return; }
    if (t.closest('[data-rw-next]')) { this.next(); return; }
    if (t.closest('[data-rw-prev]')) { this.prev(); return; }
    const tick = t.closest('[data-rw-tick]'); if (tick) { this.go(Number(tick.dataset.rwTick)); return; }
    if (t.closest('[data-rw-auto]')) { if (!this.playing) this.engaged = false; this.play(!this.playing); return; }
    const pin = t.closest('[data-rw-pin]'); if (pin) { this.engage(); this.hot(Number(pin.dataset.rwPin), true); return; }
    const go = t.closest('[data-rw-go]');
    if (go) {
      const body = go.closest('[data-rw-model]'); const a = this.bodies.findIndex((s) => s.el === body);
      const k = this.rank(a);
      if (k !== 0 && Math.abs(k) < 6) this.moveTo(Math.round(this.target) + (this.mobile ? (k > this.N / 2 ? k - this.N : k) : k)); else if (k === 0) this.openZoom();
      return;
    }
    const conf = t.closest('[data-rw-confirm]');
    if (conf) { const picker = conf.closest('[data-rw-picker]'); const card = picker._card || picker._home || picker.closest('[data-rw-card]'); card.dataset.touched = '1'; this.syncPicker(picker, true); if (card.dataset.selected && !card.classList.contains('is-added')) this.addCards([card]); return; }
    const add = t.closest('[data-rw-add]');
    if (add) { const card = add.closest('[data-rw-card]'); if (card.classList.contains('is-added')) return; if (card.dataset.variantId) this.addCards([card]); else this.togglePicker(card); return; }
    const all = t.closest('[data-rw-all]'); if (all) this.addAll(all);
  }

  bind() {
    this.on(this, 'click', (e) => this.onClick(e));
    this.on(this, 'click', (e) => { if (performance.now() < (this._suppress || 0)) { e.stopPropagation(); e.preventDefault(); } }, true);
    const panel = this.querySelector('.rw__panel');
    this.on(panel, 'click', (e) => { if (e.target.closest('button, a, input, select, label')) this.engage(); });
    this.on(panel, 'change', (e) => { this.engage(); const p = e.target.closest('[data-rw-picker]'); if (p) this.syncPicker(p); });
    this.on(panel, 'pointerenter', (e) => { if (e.pointerType === 'mouse') { this.panelHover = true; } });
    this.on(panel, 'pointerleave', () => { this.panelHover = false; this.restartBar(); });
    this.on(panel, 'pointerover', (e) => { if (e.pointerType !== 'mouse') return; const c = e.target.closest('[data-rw-card]'); if (c) this.hot(Number(c.dataset.rwCard)); });
    this.on(panel, 'pointerout', (e) => { const c = e.target.closest('[data-rw-card]'); if (c && !c.contains(e.relatedTarget)) this.hot(null); });
    this.on(this, 'keydown', (e) => {
      if (e.key === 'Escape') { if (this.sheetCard) { const c = this.sheetCard; this.closeSheet(); c.querySelector('[data-rw-add]')?.focus(); } else this.closeZoom(); }
    });
    this.on(this.stage, 'keydown', (e) => { if (e.key === 'ArrowRight') { e.preventDefault(); this.next(); } else if (e.key === 'ArrowLeft') { e.preventDefault(); this.prev(); } });

    // drag / swipe
    let d = null;
    const up = (e) => {
      if (!d) return;
      const wasDrag = d.drag; const dx = (e.clientX ?? d.x) - d.x; const f = d.s[0]; const l = d.s[d.s.length - 1];
      const vx = l.t > f.t ? (l.x - f.x) / (l.t - f.t) : 0; const from = Math.round(d.t); const sign = -1; d = null;
      if (!wasDrag) return;
      this.dragging = false; this.classList.remove('is-dragging'); this._suppress = performance.now() + 60;
      if (this.mobile) this.moveTo(Math.abs(dx) > 30 || Math.abs(vx) > 0.3 ? from + sign * (dx > 0 ? 1 : -1) : from);
      else {
        let i = Math.round(this.target + (sign * vx * 160) / this.unit);
        if (i === from && Math.abs(vx) > 0.3) i = from + sign * (vx > 0 ? 1 : -1);
        this.moveTo(clamp(i, from - 2, from + 2));
      }
      this.restartBar();
    };
    this.on(this.stage, 'pointerdown', (e) => {
      if (e.pointerType === 'mouse' && e.button !== 0) return;
      d = { x: e.clientX, y: e.clientY, t: this.target, id: e.pointerId, drag: false, s: [{ x: e.clientX, t: performance.now() }] };
    });
    this.on(window, 'pointermove', (e) => {
      if (!d || e.pointerId !== d.id) return;
      if (e.pointerType === 'mouse' && !(e.buttons & 1)) { up(e); return; }
      const dx = e.clientX - d.x; const dy = e.clientY - d.y;
      if (!d.drag) {
        if (Math.abs(dy) > 10 && Math.abs(dy) >= Math.abs(dx)) { d = null; return; }
        if (Math.abs(dx) > 8 && Math.abs(dx) > 1.2 * Math.abs(dy)) {
          d.drag = true; this.dragging = true; this.classList.add('is-dragging'); this.setStill(false);
          try { this.stage.setPointerCapture(e.pointerId); } catch { /* ignore */ }
        } else return;
      }
      d.s.push({ x: e.clientX, t: performance.now() }); if (d.s.length > 6) d.s.shift();
      this.target = d.t - dx / this.unit;
      this.kick();
    });
    this.on(window, 'pointerup', up); this.on(window, 'pointercancel', up);

    // trackpad
    let acc = 0; let lock = 0;
    this.on(this.stage, 'wheel', (e) => {
      if (Math.abs(e.deltaX) <= Math.abs(e.deltaY)) return;
      e.preventDefault(); if (performance.now() < lock) return;
      acc += e.deltaX;
      if (Math.abs(acc) > 45) { if (acc > 0) this.next(); else this.prev(); acc = 0; lock = performance.now() + 520; }
    }, { passive: false });

    // resize
    this.on(window, 'resize', () => { clearTimeout(this._rz); this._rz = setTimeout(() => { this.measure(); if (this.zoomed) { this.fitZoom(); const r = this.lbStage.getBoundingClientRect(); this.lbStage.querySelector('.rw__lb-model')?.style.setProperty('--rw-model-h', `${Math.max(160, Math.min(r.height, r.width / 0.5625))}px`); } }, 120); });
    this.ro = new ResizeObserver(() => this.measure()); this.ro.observe(this.stage);

    // visibility / render loop
    this.io = new IntersectionObserver(([en]) => { this.visible = en.isIntersecting; if (this.visible) this.kick(); }, { threshold: 0 });
    this.io.observe(this);
    this.on(document, 'visibilitychange', () => { if (!document.hidden) { this.kick(); this.restartBar(); } });

    // intro reveal
    if (!reduce()) {
      this.io2 = new IntersectionObserver(([en]) => {
        if (!en.isIntersecting) return;
        this.io2.disconnect();
        requestAnimationFrame(() => requestAnimationFrame(() => this.classList.add('is-revealed')));
      }, { threshold: 0, rootMargin: '0px 0px -22% 0px' });
      this.io2.observe(this);
    }
  }

  /* ---------- custom cursor ---------- */
  initCursor() {
    const cur = this.querySelector('[data-rw-cursor]');
    if (!window.matchMedia('(hover: hover) and (pointer: fine)').matches) { cur?.remove(); return; }
    this.classList.add('rw--cursor');
    const p = { x: 0, y: 0, tx: 0, ty: 0, on: false };
    const k = reduce() ? 1 : 0.18;
    const step = () => {
      this._craf = 0;
      p.x += (p.tx - p.x) * k; p.y += (p.ty - p.y) * k;
      cur.style.transform = `translate3d(${p.x}px, ${p.y}px, 0)`;
      if (Math.hypot(p.tx - p.x, p.ty - p.y) >= 0.2) this._craf = requestAnimationFrame(step);
    };
    this.on(this.stage, 'pointermove', (e) => {
      if (e.pointerType !== 'mouse') return;
      const r = this.stage.getBoundingClientRect(); p.tx = e.clientX - r.left; p.ty = e.clientY - r.top;
      if (!p.on) { p.x = p.tx; p.y = p.ty; p.on = true; cur.classList.add('is-on'); }
      const t = e.target;
      cur.classList.toggle('is-view', !this.dragging && !!t.closest('.rw__hero.is-on [data-rw-zoom]'));
      cur.classList.toggle('is-link', !this.dragging && !!(t.closest('[data-rw-pin]') || t.closest('.rw__hit')));
      if (!this._craf) this._craf = requestAnimationFrame(step);
    });
    this.on(this.stage, 'pointerleave', () => { p.on = false; cur.classList.remove('is-on', 'is-link', 'is-view'); });
  }

  /* ---------- feet detection ---------- */
  detectFeet() {
    this.heroes.forEach((hero) => {
      const url = hero.dataset.probe; const look = Number(hero.dataset.index);
      const im = new Image(); im.crossOrigin = 'anonymous';
      im.onload = () => {
        try {
          const w = 48; const h = Math.max(1, Math.round((w * im.naturalHeight) / im.naturalWidth));
          const c = document.createElement('canvas'); c.width = w; c.height = h;
          const x = c.getContext('2d'); x.drawImage(im, 0, 0, w, h);
          const d = x.getImageData(0, 0, w, h).data;
          let last = -1;
          for (let y = h - 1; y >= 0 && last < 0; y--) for (let i = 0; i < w; i++) if (d[(y * w + i) * 4 + 3] > 40) { last = y; break; }
          if (last < 0) return;
          const foot = clamp((h - 1 - last) / h, 0, 0.4).toFixed(4);
          hero.style.setProperty('--rw-foot', foot);
          this.bodies.filter((s) => s.a % this.n === look).forEach((s) => s.el.style.setProperty('--rw-foot', foot));
        } catch { /* tainted canvas → keep 0 */ }
      };
      im.src = url;
    });
  }
}

if (!customElements.get('runway-section')) { customElements.define('runway-section', RunwaySection); }
if (!window.__runwayBag) { window.__runwayBag = true; Bag.init(); }
})();
