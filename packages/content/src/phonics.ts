/**
 * Phonics content: magic e, sounds (digraphs, blends, vowel teams), letters and sentences.
 * Pictures are emoji placeholders until the illustration set exists.
 */

/** Magic e: the short word, the long word, and the vowel that changes. */
export interface MagicPair {
  short: string;
  long: string;
  vowel: 'a' | 'i' | 'o' | 'u';
}
export const MAGIC_E: MagicPair[] = [
  { short: 'cap', long: 'cape', vowel: 'a' }, { short: 'tap', long: 'tape', vowel: 'a' }, { short: 'mad', long: 'made', vowel: 'a' },
  { short: 'can', long: 'cane', vowel: 'a' }, { short: 'hat', long: 'hate', vowel: 'a' }, { short: 'plan', long: 'plane', vowel: 'a' },
  { short: 'kit', long: 'kite', vowel: 'i' }, { short: 'bit', long: 'bite', vowel: 'i' }, { short: 'pin', long: 'pine', vowel: 'i' },
  { short: 'rid', long: 'ride', vowel: 'i' }, { short: 'slid', long: 'slide', vowel: 'i' }, { short: 'dim', long: 'dime', vowel: 'i' },
  { short: 'hop', long: 'hope', vowel: 'o' }, { short: 'not', long: 'note', vowel: 'o' }, { short: 'rob', long: 'robe', vowel: 'o' },
  { short: 'cub', long: 'cube', vowel: 'u' }, { short: 'tub', long: 'tube', vowel: 'u' }, { short: 'cut', long: 'cute', vowel: 'u' },
];

/** The long vowel says its own name. Respelled so every voice says it the same way. */
export const VOWEL_NAME_SAYS: Record<MagicPair['vowel'], string> = { a: 'ay', i: 'eye', o: 'oh', u: 'you' };

export interface SoundGroup {
  id: string;
  name: string;
  sub: string;
  sounds: string[];
  words: { w: string; emoji: string }[];
}
export const SOUND_GROUPS: SoundGroup[] = [
  {
    id: 'digraphs', name: 'Two letters, one sound', sub: 'sh  ch  th  wh', sounds: ['sh', 'ch', 'th', 'wh'],
    words: [
      { w: 'ship', emoji: '🚢' }, { w: 'shell', emoji: '🐚' }, { w: 'sheep', emoji: '🐑' }, { w: 'shoe', emoji: '👟' }, { w: 'fish', emoji: '🐟' },
      { w: 'chair', emoji: '🪑' }, { w: 'cheese', emoji: '🧀' }, { w: 'chick', emoji: '🐤' },
      { w: 'thumb', emoji: '👍' }, { w: 'bath', emoji: '🛁' },
      { w: 'whale', emoji: '🐋' }, { w: 'wheel', emoji: '🛞' },
    ],
  },
  {
    id: 'blends', name: 'Blends', sub: 'bl  cl  fl  st  tr  dr', sounds: ['bl', 'cl', 'fl', 'st', 'tr', 'dr', 'gr', 'sn', 'sp'],
    words: [
      { w: 'block', emoji: '🧱' }, { w: 'clap', emoji: '👏' }, { w: 'clock', emoji: '🕰️' }, { w: 'flag', emoji: '🚩' }, { w: 'flower', emoji: '🌸' },
      { w: 'star', emoji: '⭐' }, { w: 'stamp', emoji: '📮' }, { w: 'tree', emoji: '🌳' }, { w: 'train', emoji: '🚆' }, { w: 'truck', emoji: '🚚' },
      { w: 'drum', emoji: '🥁' }, { w: 'dress', emoji: '👗' }, { w: 'grapes', emoji: '🍇' }, { w: 'snake', emoji: '🐍' }, { w: 'snail', emoji: '🐌' },
      { w: 'spoon', emoji: '🥄' }, { w: 'spider', emoji: '🕷️' },
    ],
  },
  {
    id: 'vowels', name: 'Vowel teams', sub: 'ai  ee  ea  oa', sounds: ['ai', 'ee', 'ea', 'oa'],
    words: [
      { w: 'rain', emoji: '🌧️' }, { w: 'snail', emoji: '🐌' }, { w: 'train', emoji: '🚆' }, { w: 'mail', emoji: '✉️' },
      { w: 'tree', emoji: '🌳' }, { w: 'bee', emoji: '🐝' }, { w: 'sheep', emoji: '🐑' }, { w: 'feet', emoji: '🦶' },
      { w: 'leaf', emoji: '🍃' }, { w: 'tea', emoji: '🍵' }, { w: 'seal', emoji: '🦭' }, { w: 'beach', emoji: '🏖️' },
      { w: 'boat', emoji: '⛵' }, { w: 'goat', emoji: '🐐' }, { w: 'coat', emoji: '🧥' }, { w: 'soap', emoji: '🧼' },
    ],
  },
];

/** Key word for each letter ("a for apple"). Lowercase letters first, as the girls learn them at school. */
export const LETTER_WORDS: Record<string, { w: string; emoji: string }> = {
  a: { w: 'apple', emoji: '🍎' }, b: { w: 'ball', emoji: '⚽' }, c: { w: 'cat', emoji: '🐱' }, d: { w: 'dog', emoji: '🐶' },
  e: { w: 'egg', emoji: '🥚' }, f: { w: 'fish', emoji: '🐟' }, g: { w: 'goat', emoji: '🐐' }, h: { w: 'house', emoji: '🏠' },
  i: { w: 'ice cream', emoji: '🍦' }, j: { w: 'juice', emoji: '🧃' }, k: { w: 'kite', emoji: '🪁' }, l: { w: 'lion', emoji: '🦁' },
  m: { w: 'moon', emoji: '🌙' }, n: { w: 'nose', emoji: '👃' }, o: { w: 'orange', emoji: '🍊' }, p: { w: 'pig', emoji: '🐷' },
  q: { w: 'queen', emoji: '👸' }, r: { w: 'rabbit', emoji: '🐰' }, s: { w: 'sun', emoji: '☀️' }, t: { w: 'tiger', emoji: '🐯' },
  u: { w: 'umbrella', emoji: '☂️' }, v: { w: 'van', emoji: '🚐' }, w: { w: 'web', emoji: '🕸️' }, x: { w: 'box', emoji: '📦' },
  y: { w: 'yellow', emoji: '🟡' }, z: { w: 'zebra', emoji: '🦓' },
};

/** Sentences for the sentence builder, easiest first. Words are lowercase; the app adds the capital and full stop. */
export const SENTENCES: { level: number; words: string[]; end?: '?' | '!' }[] = [
  { level: 1, words: ['the', 'cat', 'sat'] },
  { level: 1, words: ['I', 'see', 'a', 'dog'] },
  { level: 1, words: ['we', 'can', 'run'] },
  { level: 1, words: ['the', 'sun', 'is', 'hot'] },
  { level: 2, words: ['the', 'cat', 'sat', 'on', 'the', 'mat'] },
  { level: 2, words: ['I', 'like', 'my', 'red', 'hat'] },
  { level: 2, words: ['the', 'frog', 'can', 'jump', 'high'] },
  { level: 2, words: ['we', 'play', 'in', 'the', 'park'] },
  { level: 3, words: ['the', 'little', 'bird', 'sat', 'in', 'the', 'tree'] },
  { level: 3, words: ['she', 'went', 'to', 'the', 'shop', 'with', 'her', 'mom'] },
  { level: 3, words: ['they', 'are', 'my', 'good', 'friends'] },
  { level: 3, words: ['can', 'you', 'see', 'the', 'big', 'moon'], end: '?' },
];
