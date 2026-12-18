/** Read-aloud with the device's own voices (works offline). */
let voices: SpeechSynthesisVoice[] = [];
const synth = typeof window !== 'undefined' && 'speechSynthesis' in window ? window.speechSynthesis : null;

function loadVoices() {
  try {
    voices = synth ? synth.getVoices() : [];
  } catch {
    voices = [];
  }
}
if (synth) {
  loadVoices();
  synth.onvoiceschanged = loadVoices;
}

export type SpeakResult = 'ok' | 'no-voice' | 'unsupported';

/** Pick the best voice: exact match, then South African English for English, then any voice in that language. */
function pickVoice(lang: string): SpeechSynthesisVoice | null {
  const want = lang.toLowerCase();
  const prefix = want.slice(0, 2);
  const norm = (v: SpeechSynthesisVoice) => (v.lang || '').toLowerCase().replace('_', '-');
  const order = prefix === 'en' ? [want, 'en-za', 'en-gb', 'en-au', 'en-us'] : [want];
  for (const tag of order) {
    const v = voices.find((x) => norm(x) === tag);
    if (v) return v;
  }
  return voices.find((x) => norm(x).startsWith(prefix)) ?? null;
}

/**
 * Letter NAMES, respelled so every voice says them the same way ("ay", "bee", "see"),
 * never the capital-letter or "uh" reading a voice gives a lone "a". Lowercase letters
 * and capitals have the same name, so the child hears the same thing for both.
 */
const LETTER_NAMES: Record<string, string> = {
  a: 'ay', b: 'bee', c: 'see', d: 'dee', e: 'ee', f: 'eff', g: 'jee', h: 'aitch', i: 'eye',
  j: 'jay', k: 'kay', l: 'el', m: 'em', n: 'en', o: 'oh', p: 'pee', q: 'cue', r: 'ar',
  s: 'ess', t: 'tee', u: 'you', v: 'vee', w: 'double you', x: 'ex', y: 'why', z: 'zed',
};
export function letterName(ch: string): string {
  return LETTER_NAMES[ch.toLowerCase()] ?? ch;
}

/** Marks the place where a spelled-out word goes inside a sentence. Each letter is its own utterance. */
export const BREAK = '\n';
/** "cat" -> "\nc\na\nt\n": drop it into a sentence and each letter is said by name on its own, slowly. */
export function spellOut(word: string): string {
  return BREAK + [...word].join(BREAK) + BREAK;
}
/** One letter inside a sentence, said by name: `The magic ${L('e')} …` */
export const L = (ch: string) => BREAK + ch + BREAK;
/** The same text for reading on screen (no break marks). */
export function plainText(text: string): string {
  return text.replace(/\s*\n\s*/g, ' ').replace(/\s+([.,!?])/g, '$1').replace(/\s+/g, ' ').trim();
}
/** A list like "a b c" or "a, b" said as letter names. */
export function nameLetters(text: string): string {
  return text.replace(/[A-Za-z]/g, (c) => letterName(c));
}

/** Break the text into separate utterances (at BREAK), so spelled letters get a small pause between them. */
function toParts(text: string): string[] {
  const parts = text.split(BREAK).map((t) => t.replace(/^[\s.,]+|[\s,]+$/g, '').trim()).filter((t) => /[\p{L}\p{N}]/u.test(t));
  // A lone letter marked with BREAK is a letter, so say its name. A bare "a" or "I" is a word and is left alone.
  return text.includes(BREAK) ? parts.map((t) => (/^[A-Za-z]$/.test(t) ? letterName(t) : t)) : parts;
}

export function speak(text: string, lang = 'en-ZA', rate = 0.82): SpeakResult {
  if (!synth) return 'unsupported';
  loadVoices();
  const voice = pickVoice(lang);
  if (!voice && !lang.toLowerCase().startsWith('en') && voices.length) return 'no-voice';
  try {
    synth.cancel();
    const parts = toParts(text);
    for (const part of parts.length ? parts : [text]) {
      const u = new SpeechSynthesisUtterance(part);
      u.lang = voice?.lang ?? lang;
      if (voice) u.voice = voice;
      // spelled letters go a little slower so each one is clear
      u.rate = part.length <= 9 && parts.length > 2 ? Math.min(rate, 0.75) : rate;
      synth.speak(u);
    }
  } catch {
    /* ignore */
  }
  return 'ok';
}

/** iPad Safari only allows speech after a tap. Call once from the first tap to unlock it. */
let unlocked = false;
export function unlockSpeech() {
  if (unlocked || !synth) return;
  unlocked = true;
  try {
    const u = new SpeechSynthesisUtterance(' ');
    u.volume = 0;
    synth.speak(u);
  } catch {
    /* ignore */
  }
}

export function stopSpeaking() {
  try {
    synth?.cancel();
  } catch {
    /* ignore */
  }
}
