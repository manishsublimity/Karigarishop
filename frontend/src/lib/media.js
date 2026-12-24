// Editorial imagery (Unsplash, free licence). Swap these for your own shoot when ready.
export const unsplash = (id, w = 1200, h) =>
  `https://images.unsplash.com/photo-${id}?w=${w}${h ? `&h=${h}` : ''}&q=80&auto=format&fit=crop`;

export const MEDIA = {
  heroMen: '1617137968427-85924c800a22',
  heroWomen: '1583391733956-3750e0ff4e8b',
  heroSaree: '1610030469983-98e550d6193c',
  catMen: '1617137984095-74e4e5e3613f',
  catWomen: '1617627143750-d86bc21e42bb',
  catAccessories: '1606760227091-3dd870d97f1d',
  catBespoke: '1598808503746-f34c53b9323e',
  tailoring: '1593030761757-71fae45fa0e7',
  atelier: '1558769132-cb1aea458c5e',
  suitsRack: '1600091166971-7f9faad6c1e2',
  weddingA: '1612336307429-8a898d10e223',
  weddingB: '1507679799987-c73779587ccf',
  look1: '1619086303291-0ef7699e4b31',
  look2: '1611601322175-ef8ec8c85f01',
  look3: '1515886657613-9f3515b0c78f',
  look4: '1520975954732-35dd22299614',
  look5: '1552374196-1ab2a1c593e8',
  look6: '1597983073493-88cd35cf93b0',
  styleSaree: '1610030469983-98e550d6193c',
  styleAnarkali: '1583391733956-3750e0ff4e8b',
  styleGown: '1612336307429-8a898d10e223',
  styleDress: '1595777457583-95e059d581b8',
  styleSuit: '1594938298603-c8148c4dae35',
  styleBlazer: '1592878904946-b3cd8ae243d0',
  styleShirt: '1620012253295-c15cc3e65df4',
  styleJewellery: '1606760227091-3dd870d97f1d',
  authMen: '1594938298603-c8148c4dae35',
  authWomen: '1609357605129-26f69add5d6e',
};

// Cloudinary URLs can be resized on the fly; Unsplash URLs too. Anything else is returned as-is.
export function sized(url, w) {
  if (!url) return url;
  if (url.includes('res.cloudinary.com')) return url.replace('/upload/', `/upload/w_${w},c_limit,q_auto,f_auto/`);
  // the hero looks come in two sizes: a 60 KB one is plenty for a card, the full one is up to 1.2 MB
  if (w <= 800) url = url.replace(/\/original-look-(\d+)\.webp$/, '/model-$1-640.webp');
  if (url.includes('images.unsplash.com')) return url.replace(/w=\d+/, `w=${w}`);
  if (url.includes('images.pexels.com')) {
    // keep the crop's aspect ratio when asking for a different width
    const W = Number(/[?&]w=(\d+)/.exec(url)?.[1]);
    const H = Number(/[?&]h=(\d+)/.exec(url)?.[1]);
    let out = url.replace(/([?&])w=\d+/, `$1w=${w}`);
    if (W && H) out = out.replace(/([?&])h=\d+/, `$1h=${Math.round((w * H) / W)}`);
    return out;
  }
  return url;
}
