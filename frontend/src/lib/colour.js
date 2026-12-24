// Turns a product's colour name ("Ruby red", "Navy check", "Blue floral") into a swatch colour.
const NAMED = {
  gold: '#c9a227', mulberry: '#7a2048', ruby: '#9b111e', scarlet: '#d0202a', teal: '#0f7c80', emerald: '#1d7a4f',
  ivory: '#f4efe1', blush: '#e8b4b8', crimson: '#b0122b', indigo: '#33416e', sky: '#87bce6', grey: '#8a8d91',
  gray: '#8a8d91', navy: '#1f2a4d', charcoal: '#36393d', black: '#111111', white: '#ffffff', cream: '#f3e9d2',
  beige: '#d9c7a7', maroon: '#6d1a2a', mustard: '#d4a017', olive: '#6b6b2a', peach: '#f5b895', pink: '#e98fa8',
  red: '#c62828', blue: '#2f5fb3', green: '#2e7d4f', yellow: '#f2c230', orange: '#e57a2e', purple: '#6a3d9a',
  lavender: '#b9a5d6', brown: '#6d4c35', tan: '#c19a6b', rust: '#b5502b', wine: '#5e1a2e', silver: '#c0c0c0',
  multicolour: 'conic-gradient(#d0202a 0 25%, #f2c230 0 50%, #1d7a4f 0 75%, #2f5fb3 0)',
};

export function swatch(name = '') {
  const words = name.toLowerCase().split(/[\s/-]+/).filter(Boolean);
  for (const w of words) if (NAMED[w]) return NAMED[w];
  const css = words.join('');
  if (typeof CSS !== 'undefined' && CSS.supports?.('color', css)) return css;
  return null;
}
