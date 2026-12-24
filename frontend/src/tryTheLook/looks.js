// Rebuilds the runway's looks (figures, pins, ticks and the "in this look" lists) from the looks saved in
// Admin → Pages → Home → Banner, using real products from the catalogue (₹ prices, links to product pages).
// The custom element doesn't care where its markup came from, so the animation stays exactly the same.
const esc = (s = '') => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const inr = (n) => `₹${Number(n || 0).toLocaleString('en-IN')}`;
const ARROW = '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 12h14M13 6l6 6-6 6"/></svg>';

const modelImg = (L) => `<img src="${esc(L.image)}"${L.imageLarge ? ` srcset="${esc(L.image)} 640w, ${esc(L.imageLarge)} 1080w" sizes="(min-width: 1800px) 540px, (min-width: 750px) 420px, 320px"` : ''} loading="eager" decoding="async" width="1100" height="1956" draggable="false" data-model-image alt="${esc(L.name)}">`;

function card(p, n) {
  const href = `/product/${p.slug}`;
  const img = p.images?.[0]?.url || '';
  const sale = p.mrp > p.price;
  return `
    <li class="rw__item" data-rw-card="${n}" style="--i:${n}" data-title="${esc(p.name)}">
      ${p.isNewArrival ? '<span class="rw__tag"><span class="rw__tag-text">New</span></span>' : ''}
      <a class="rw__media" href="${href}" data-spa tabindex="-1" aria-hidden="true"><img src="${esc(img)}" loading="lazy" decoding="async" alt="" width="400" height="500"><span class="rw__num">${n}</span></a>
      <div class="rw__info">
        <span class="rw__type">${esc([p.category, p.subCategory].filter(Boolean).join(' · '))}</span>
        <a class="rw__name" href="${href}" data-spa>${esc(p.name)}</a>
        <span class="rw__price"><span>${inr(p.price)}</span>${sale ? ` <s style="opacity:.55">${inr(p.mrp)}</s>` : ''}</span>
      </div>
      <a class="rw__add" href="${href}" data-spa aria-label="View ${esc(p.name)}">${ARROW}</a>
    </li>`;
}

export function buildLooks(html, looks, byId) {
  const usable = looks
    .map((L) => ({ ...L, items: (L.pieces || []).map((x) => ({ ...x, p: byId[x.product] })).filter((x) => x.p) }))
    .filter((L) => L.image);
  if (!usable.length) return html;

  const doc = new DOMParser().parseFromString(`<div id="root">${html}</div>`, 'text/html');
  const $ = (sel) => doc.querySelector(sel);
  const actors = $('[data-rw-actors]');
  const heroes = $('[data-rw-heroes]');
  const ticks = $('.rw__ticks');
  const panelInner = $('.rw__panel-inner');
  if (!actors || !heroes || !ticks || !panelInner) return html;

  actors.innerHTML = usable.map((L, i) => `
    <div class="rw__model" data-rw-model data-index="${i}" aria-hidden="true">
      <span class="rw__shadow"></span>
      <div class="rw__figure" style="--rw-ar: 0.5625"><div class="rw__art">${modelImg(L)}<button class="rw__hit" data-rw-go="${i}" aria-label="Look ${i + 1}: ${esc(L.name)}" tabindex="-1"></button></div></div>
    </div>`).join('');

  heroes.innerHTML = usable.map((L, i) => `
    <div class="rw__hero${i === 0 ? ' is-on' : ''}" data-rw-hero data-index="${i}" data-name="${esc(L.name)}" data-label="Look ${i + 1}: ${esc(L.name)}" data-probe="${esc(L.image)}" aria-hidden="${i === 0 ? 'false' : 'true'}">
      <div class="rw__morph"><span class="rw__shadow"></span>
        <div class="rw__figure" style="--rw-ar: 0.5625"><div class="rw__art">${modelImg(L)}
          <button class="rw__zoom" data-rw-zoom aria-label="View look: ${esc(L.name)}" tabindex="${i === 0 ? 0 : -1}"></button>
          <div class="rw__pins">${L.items.map((x, k) => `<button class="rw__pin" data-rw-pin="${k + 1}" data-tip="${esc(x.p.name)}" style="left:${Number(x.x) || 50}%; top:${Number(x.y) || 50}%; --pi:${k + 1}" aria-label="${k + 1}: ${esc(x.p.name)}" tabindex="-1"><span class="rw__pin-dot">${k + 1}</span></button>`).join('')}</div>
        </div></div>
      </div>
    </div>`).join('');

  ticks.innerHTML = usable.map((L, i) => `<button class="rw__tick" data-rw-tick="${i}" aria-current="${i === 0}" aria-label="Look ${i + 1}: ${esc(L.name)}"><span class="rw__tick-bar"></span><span class="rw__tick-label">${String(i + 1).padStart(2, '0')}<span class="rw__tick-name">&nbsp;&nbsp;${esc(L.name)}</span></span></button>`).join('');

  const head = panelInner.querySelector('.rw__panel-head');
  if (head) head.querySelector('[data-rw-pieces]').textContent = `${usable[0].items.length} pieces`;
  panelInner.querySelectorAll('.rw__look-panel').forEach((el) => el.remove());
  panelInner.insertAdjacentHTML('beforeend', usable.map((L, i) => {
    const total = L.items.reduce((a, x) => a + (x.p.price || 0), 0);
    const pieces = `${L.items.length} piece${L.items.length === 1 ? '' : 's'}`;
    return `
    <div class="rw__look-panel${i === 0 ? ' is-in' : ''}" data-rw-panel="${i}"${i === 0 ? '' : ' hidden'}>
      <div class="rw__mhead"><span class="rw__mhead-title">${esc(L.name)}</span><span class="rw__label">${pieces}</span></div>
      <ul class="rw__items" role="list">${L.items.map((x, k) => card(x.p, k + 1)).join('')}</ul>
      ${L.items.length ? `<div class="rw__bundle has-rule">
        <div class="rw__bundle-row"><span class="rw__bundle-copy"><span class="rw__bundle-title">Complete the look</span><span class="rw__bundle-note">${pieces} · tap any piece to shop it</span></span><span class="rw__bundle-price"><strong>${inr(total)}</strong></span></div>
        <a class="rw__cta" href="/product/${L.items[0].p.slug}" data-spa><span class="rw__cta-add">Shop this look</span><span class="rw__cta-m">Shop this look — ${inr(total)}</span>${ARROW}</a>
      </div>` : ''}
      <template data-rw-pieces-text>${pieces}</template>
    </div>`;
  }).join(''));

  return doc.getElementById('root').innerHTML;
}
