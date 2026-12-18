/** The sticker book. One sticker for every STICKER_EVERY stars, in this order. Emoji are placeholders until the illustrated set exists. */
export const STICKER_EVERY = 10;

export interface Sticker {
  id: string;
  name: string;
  emoji: string;
}

export const STICKERS: Sticker[] = [
  { id: 'giraffe', name: 'Giraffe', emoji: '🦒' },
  { id: 'elephant', name: 'Elephant', emoji: '🐘' },
  { id: 'zebra', name: 'Zebra', emoji: '🦓' },
  { id: 'lion', name: 'Lion', emoji: '🦁' },
  { id: 'penguin', name: 'Penguin', emoji: '🐧' },
  { id: 'hippo', name: 'Hippo', emoji: '🦛' },
  { id: 'cheetah', name: 'Cheetah', emoji: '🐆' },
  { id: 'rhino', name: 'Rhino', emoji: '🦏' },
  { id: 'chameleon', name: 'Chameleon', emoji: '🦎' },
  { id: 'flamingo', name: 'Flamingo', emoji: '🦩' },
  { id: 'tortoise', name: 'Tortoise', emoji: '🐢' },
  { id: 'monkey', name: 'Monkey', emoji: '🐒' },
  { id: 'parrot', name: 'Parrot', emoji: '🦜' },
  { id: 'whale', name: 'Whale', emoji: '🐋' },
  { id: 'croc', name: 'Crocodile', emoji: '🐊' },
  { id: 'protea', name: 'Flower', emoji: '🌸' },
  { id: 'mountain', name: 'Mountain', emoji: '⛰️' },
  { id: 'rainbow', name: 'Rainbow', emoji: '🌈' },
  { id: 'kite', name: 'Kite', emoji: '🪁' },
  { id: 'balloon', name: 'Balloon', emoji: '🎈' },
  { id: 'icecream', name: 'Ice cream', emoji: '🍦' },
  { id: 'rocket', name: 'Rocket', emoji: '🚀' },
  { id: 'trophy', name: 'Trophy', emoji: '🏆' },
  { id: 'star', name: 'Super star', emoji: '🌟' },
];

/** How many stickers a child has earned with this many stars. */
export function stickersEarned(stars: number): number {
  return Math.min(STICKERS.length, Math.floor(stars / STICKER_EVERY));
}
