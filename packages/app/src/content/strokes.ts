/**
 * How each letter and number is formed, stroke by stroke, in writing order.
 * Coordinates sit on the "cat lines":
 *   y 10  = top of the cat's head (tall letters, capitals and numbers start here)
 *   y 50  = top of the cat's tummy (small letters start here)
 *   y 90  = bottom of the tummy (the line everything sits on)
 *   y 130 = the bottom of the cat's tail (tail letters go down to here)
 * Print shapes follow the usual foundation-phase order: start at the top, go down first.
 */
export interface Glyph {
  w: number;
  strokes: string[];
}

const L = (x1: number, y1: number, x2: number, y2: number) => `M${x1} ${y1} L${x2} ${y2}`;
const dot = (x: number, y: number) => `M${x} ${y} L${x} ${y + 0.5}`;
/** A full anticlockwise circle starting at the top right, like the start of a, d, g, o and q. */
const ring = (cx: number, cy: number, r: number) => {
  const a = (-50 * Math.PI) / 180;
  const sx = +(cx + r * Math.cos(a)).toFixed(1);
  const sy = +(cy + r * Math.sin(a)).toFixed(1);
  const ox = +(cx - r * Math.cos(a)).toFixed(1);
  const oy = +(cy - r * Math.sin(a)).toFixed(1);
  return `M${sx} ${sy} A${r} ${r} 0 0 0 ${ox} ${oy} A${r} ${r} 0 0 0 ${sx} ${sy}`;
};

export const GLYPHS: Record<string, Glyph> = {
  a: { w: 48, strokes: [ring(25, 70, 18), L(43, 52, 43, 90)] },
  b: { w: 48, strokes: [L(8, 10, 8, 90), 'M8 70 A18 18 0 1 1 26 88 A18 18 0 0 1 8 74'] },
  c: { w: 44, strokes: ['M40 58 A18 18 0 1 0 40 82'] },
  d: { w: 48, strokes: [ring(25, 70, 18), L(43, 10, 43, 90)] },
  e: { w: 46, strokes: ['M8 70 L42 70 A17 17 0 1 0 38 83'] },
  f: { w: 38, strokes: ['M36 16 C30 6 18 8 18 22 L18 90', L(6, 50, 32, 50)] },
  g: { w: 48, strokes: [ring(25, 70, 18), 'M43 52 L43 116 C43 134 14 136 8 122'] },
  h: { w: 48, strokes: [L(8, 10, 8, 90), 'M8 66 C10 50 40 46 40 64 L40 90'] },
  i: { w: 24, strokes: [L(12, 50, 12, 90), dot(12, 33)] },
  j: { w: 32, strokes: ['M22 50 L22 118 C22 134 6 134 2 124', dot(22, 33)] },
  k: { w: 44, strokes: [L(8, 10, 8, 90), L(38, 50, 8, 74), L(17, 67, 40, 90)] },
  l: { w: 24, strokes: [L(12, 10, 12, 90)] },
  m: { w: 60, strokes: [L(6, 50, 6, 90), 'M6 62 C8 48 30 46 30 62 L30 90', 'M30 62 C32 48 54 46 54 62 L54 90'] },
  n: { w: 48, strokes: [L(8, 50, 8, 90), 'M8 64 C10 48 40 46 40 64 L40 90'] },
  o: { w: 48, strokes: [ring(24, 70, 19)] },
  p: { w: 48, strokes: [L(8, 50, 8, 130), 'M8 70 A18 18 0 1 1 26 88 A18 18 0 0 1 8 74'] },
  q: { w: 48, strokes: [ring(25, 70, 18), 'M43 52 L43 130 L50 124'] },
  r: { w: 38, strokes: [L(8, 50, 8, 90), 'M8 66 C12 50 28 46 36 54'] },
  s: { w: 42, strokes: ['M37 56 C31 46 9 48 9 59 C9 70 37 68 37 80 C37 93 11 95 5 84'] },
  t: { w: 38, strokes: ['M18 20 L18 82 C18 91 28 93 34 86', L(6, 50, 32, 50)] },
  u: { w: 48, strokes: ['M8 50 L8 76 C8 94 40 94 40 72', L(40, 50, 40, 90)] },
  v: { w: 46, strokes: ['M5 50 L23 90 L41 50'] },
  w: { w: 60, strokes: ['M4 50 L16 90 L30 58 L44 90 L56 50'] },
  x: { w: 44, strokes: [L(6, 50, 38, 90), L(38, 50, 6, 90)] },
  y: { w: 46, strokes: [L(6, 50, 24, 88), L(40, 50, 12, 130)] },
  z: { w: 44, strokes: ['M6 50 L38 50 L6 90 L38 90'] },

  A: { w: 52, strokes: [L(26, 10, 6, 90), L(26, 10, 46, 90), L(14, 62, 38, 62)] },
  B: { w: 48, strokes: [L(8, 10, 8, 90), 'M8 10 L26 10 C44 10 44 50 26 50 L8 50', 'M8 50 L28 50 C48 50 48 90 28 90 L8 90'] },
  C: { w: 50, strokes: ['M44 24 C32 2 6 12 6 50 C6 88 32 98 44 76'] },
  D: { w: 50, strokes: [L(8, 10, 8, 90), 'M8 10 L20 10 C50 10 50 90 20 90 L8 90'] },
  E: { w: 44, strokes: [L(8, 10, 8, 90), L(8, 10, 40, 10), L(8, 50, 34, 50), L(8, 90, 40, 90)] },
  F: { w: 44, strokes: [L(8, 10, 8, 90), L(8, 10, 40, 10), L(8, 50, 34, 50)] },
  G: { w: 52, strokes: ['M44 24 C32 2 6 12 6 50 C6 88 40 98 44 72 L44 54 L28 54'] },
  H: { w: 48, strokes: [L(8, 10, 8, 90), L(40, 10, 40, 90), L(8, 50, 40, 50)] },
  I: { w: 40, strokes: [L(20, 10, 20, 90), L(6, 10, 34, 10), L(6, 90, 34, 90)] },
  J: { w: 44, strokes: ['M30 10 L30 72 C30 94 6 94 6 76', L(16, 10, 42, 10)] },
  K: { w: 46, strokes: [L(8, 10, 8, 90), L(40, 10, 8, 58), L(18, 48, 42, 90)] },
  L: { w: 42, strokes: ['M8 10 L8 90 L38 90'] },
  M: { w: 56, strokes: [L(6, 10, 6, 90), 'M6 10 L28 62 L50 10 L50 90'] },
  N: { w: 50, strokes: [L(8, 10, 8, 90), 'M8 10 L42 90 L42 10'] },
  O: { w: 54, strokes: ['M27 10 C3 10 3 90 27 90 C51 90 51 10 27 10'] },
  P: { w: 46, strokes: [L(8, 10, 8, 90), 'M8 10 L26 10 C46 10 46 52 26 52 L8 52'] },
  Q: { w: 54, strokes: ['M27 10 C3 10 3 90 27 90 C51 90 51 10 27 10', L(30, 68, 48, 94)] },
  R: { w: 48, strokes: [L(8, 10, 8, 90), 'M8 10 L26 10 C46 10 46 52 26 52 L8 52', L(22, 52, 44, 90)] },
  S: { w: 46, strokes: ['M40 20 C32 6 8 8 8 28 C8 46 40 48 40 70 C40 94 10 94 6 78'] },
  T: { w: 48, strokes: [L(4, 10, 44, 10), L(24, 10, 24, 90)] },
  U: { w: 50, strokes: ['M8 10 L8 66 C8 96 42 96 42 66 L42 10'] },
  V: { w: 50, strokes: ['M5 10 L25 90 L45 10'] },
  W: { w: 62, strokes: ['M4 10 L16 90 L31 36 L46 90 L58 10'] },
  X: { w: 48, strokes: [L(6, 10, 42, 90), L(42, 10, 6, 90)] },
  Y: { w: 48, strokes: [L(6, 10, 24, 50), L(42, 10, 24, 50), L(24, 50, 24, 90)] },
  Z: { w: 46, strokes: ['M6 10 L40 10 L6 90 L40 90'] },

  '0': { w: 46, strokes: ['M23 10 C3 10 3 90 23 90 C43 90 43 10 23 10'] },
  '1': { w: 36, strokes: ['M8 26 L22 10 L22 90'] },
  '2': { w: 46, strokes: ['M8 28 C10 6 40 6 38 30 C36 50 8 68 6 90 L40 90'] },
  '3': { w: 46, strokes: ['M8 18 C20 4 40 12 36 30 C34 44 22 48 18 48 C30 48 42 56 40 72 C38 92 12 94 6 82'] },
  '4': { w: 48, strokes: ['M30 10 L6 64 L44 64', L(32, 36, 32, 90)] },
  '5': { w: 46, strokes: ['M38 10 L12 10 L10 46 C26 36 42 46 40 66 C38 92 10 92 6 80'] },
  '6': { w: 46, strokes: ['M38 14 C22 4 6 28 6 60 C6 92 40 94 40 68 C40 46 10 46 7 64'] },
  '7': { w: 46, strokes: ['M6 10 L40 10 L16 90'] },
  '8': { w: 46, strokes: ['M38 24 C36 6 8 8 10 24 C12 40 38 44 38 66 C38 92 6 92 6 66 C6 44 36 40 38 24'] },
  '9': { w: 46, strokes: ['M38 30 C36 6 8 8 8 30 C8 52 38 50 38 30 L36 90'] },
};

export const TALL = new Set('bdfhklt'.split(''));
export const TAILS = new Set('gjpqy'.split(''));

export type Zone = 'tummy' | 'tall' | 'tail' | 'capital' | 'number';
export function zoneOf(ch: string): Zone {
  if (/[0-9]/.test(ch)) return 'number';
  if (/[A-Z]/.test(ch)) return 'capital';
  if (TAILS.has(ch)) return 'tail';
  if (TALL.has(ch)) return 'tall';
  return 'tummy';
}

export const ZONE_TIPS: Record<Zone, string> = {
  tummy: 'Small letters stay in the cat’s tummy.',
  tall: 'Tall letters stretch up into the cat’s head.',
  tail: 'Tail letters hang down into the cat’s tail.',
  capital: 'Capital letters start at the top of the head and stop at the bottom of the tummy.',
  number: 'Numbers start at the top of the head and stop at the bottom of the tummy.',
};

export function startPoint(d: string) {
  const m = /^M\s*([-\d.]+)[ ,]+([-\d.]+)/.exec(d);
  return m ? { x: +m[1]!, y: +m[2]! } : { x: 0, y: 0 };
}
