import { describe, expect, it } from 'vitest';
import { addSubtractItem, clockItem, seededRng, skipCountItem, timesTableItem } from './maths';
import { skillsFor } from './subjects';

describe('maths generators', () => {
  it('skip counts with gaps whose answers fit the pattern', () => {
    const item = skipCountItem(2, 2, 6, 2, seededRng(1));
    const filled = [...item.terms];
    let k = 0;
    for (let i = 0; i < filled.length; i++) if (filled[i] === null) filled[i] = item.answers[k++]!;
    expect(filled).toEqual([2, 4, 6, 8, 10, 12]);
    expect(item.terms.filter((t) => t === null)).toHaveLength(2);
    expect(item.terms[0]).toBe(2);
  });
  it('keeps add/subtract within range and never negative', () => {
    const rng = seededRng(7);
    for (let i = 0; i < 200; i++) {
      const s = addSubtractItem(20, rng);
      expect(s.answer).toBeGreaterThanOrEqual(0);
      expect(s.answer).toBeLessThanOrEqual(20);
    }
  });
  it('makes times table facts', () => {
    const s = timesTableItem(4, seededRng(3));
    const [n] = s.label.split(' × ').map(Number);
    expect(s.answer).toBe(n! * 4);
  });
  it('words clock times', () => {
    const rng = seededRng(11);
    for (let i = 0; i < 50; i++) {
      const c = clockItem('quarter', rng);
      expect(c.label).toMatch(/o'clock|half past|quarter past|quarter to/);
    }
  });
});

describe('skills', () => {
  it('filters by grade', () => {
    const g1 = skillsFor('maths', 1).map((s) => s.id);
    expect(g1).toContain('ma-skip-counting');
    expect(g1).not.toContain('ma-times-tables');
    expect(skillsFor('maths', 'R').map((s) => s.id)).toEqual(['ma-counting']);
  });
});
