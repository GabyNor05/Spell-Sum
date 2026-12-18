/**
 * Maths items are generated, not stored one by one. Every generator takes a
 * random function so tests (and repeatable worksheets) can pass a seeded one.
 * Each item has a stable id so attempts and reviews can point at it.
 */
export type Rng = () => number;

export const seededRng = (seed: number): Rng => {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 2 ** 32;
  };
};

const pickInt = (rng: Rng, min: number, max: number) => min + Math.floor(rng() * (max - min + 1));

export interface SequenceItem {
  kind: 'sequence';
  id: string;
  label: string;
  /** null marks a gap the learner fills in. */
  terms: (number | null)[];
  answers: number[];
}

/** e.g. step 2 from 2: 2, 4, _, 8, _ */
export function skipCountItem(step: number, start: number, length: number, gaps: number, rng: Rng): SequenceItem {
  const full = Array.from({ length }, (_, i) => start + i * step);
  const gapIdx = new Set<number>();
  while (gapIdx.size < Math.min(gaps, length - 1)) gapIdx.add(pickInt(rng, 1, length - 1));
  const sorted = [...gapIdx].sort((a, b) => a - b);
  return {
    kind: 'sequence',
    id: `seq:${step}:${start}:${length}:${sorted.join('-')}`,
    label: `count in ${step}s from ${start}`,
    terms: full.map((n, i) => (gapIdx.has(i) ? null : n)),
    answers: sorted.map((i) => full[i]!),
  };
}

export interface SumItem {
  kind: 'sum';
  id: string;
  label: string;
  answer: number;
}

export function timesTableItem(table: number, rng: Rng, maxFactor = 12): SumItem {
  const n = pickInt(rng, 1, maxFactor);
  return { kind: 'sum', id: `mul:${n}x${table}`, label: `${n} × ${table}`, answer: n * table };
}

/** Adding or subtracting within a limit, never below zero. */
export function addSubtractItem(limit: number, rng: Rng): SumItem {
  const a = pickInt(rng, 0, limit);
  if (rng() < 0.5) {
    const b = pickInt(rng, 0, limit - a);
    return { kind: 'sum', id: `add:${a}+${b}`, label: `${a} + ${b}`, answer: a + b };
  }
  const b = pickInt(rng, 0, a);
  return { kind: 'sum', id: `sub:${a}-${b}`, label: `${a} − ${b}`, answer: a - b };
}

export interface ClockItem {
  kind: 'clock';
  id: string;
  label: string;
  hour: number;
  minute: number;
}

const HOUR_WORDS = ['twelve', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten', 'eleven'];

/** o'clock (grade 1), half past (grade 1-2), quarter past/to (grade 2-3). */
export function clockItem(level: 'hour' | 'half' | 'quarter', rng: Rng): ClockItem {
  const hour = pickInt(rng, 1, 12);
  const minutes = level === 'hour' ? [0] : level === 'half' ? [0, 30] : [0, 15, 30, 45];
  const minute = minutes[pickInt(rng, 0, minutes.length - 1)]!;
  const cur = HOUR_WORDS[hour % 12]!;
  const next = HOUR_WORDS[(hour + 1) % 12]!;
  const label =
    minute === 0 ? `${cur} o'clock`
    : minute === 30 ? `half past ${cur}`
    : minute === 15 ? `quarter past ${cur}`
    : `quarter to ${next}`;
  return { kind: 'clock', id: `clock:${hour}:${minute}`, label, hour, minute };
}
