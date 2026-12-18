import { describe, expect, it } from 'vitest';
import { checkTypedAnswer, differingPositions, editDistance } from './answers';
import { newReviewState, scheduleReview, isDue } from './review';
import { summariseSession } from './session';

describe('answers', () => {
  it('measures edit distance', () => {
    expect(editDistance('dog', 'dog')).toBe(0);
    expect(editDistance('dgo', 'dog')).toBe(2);
    expect(editDistance('bananna', 'banana')).toBe(1);
  });
  it('tells spelling mistakes from wrong words', () => {
    expect(checkTypedAnswer('Dog ', ['dog'])).toBe('correct');
    expect(checkTypedAnswer('a dog', ['dog'])).toBe('correct');
    expect(checkTypedAnswer('dag', ['dog'])).toBe('close');
    expect(checkTypedAnswer('cat', ['dog'])).toBe('wrong');
    expect(checkTypedAnswer('bananna', ['banana'])).toBe('close');
    expect(checkTypedAnswer('', ['dog'])).toBe('wrong');
  });
  it('finds letters to fix', () => {
    expect(differingPositions('dag', 'dog')).toEqual([1]);
  });
});

describe('review', () => {
  it('moves up on correct and resets on not yet', () => {
    let s = newReviewState('2026-11-20');
    expect(isDue(s, '2026-11-20')).toBe(true);
    s = scheduleReview(s, true, '2026-11-20');
    expect(s).toMatchObject({ box: 1, dueOn: '2026-11-23' });
    s = scheduleReview(s, true, '2026-11-23');
    expect(s).toMatchObject({ box: 2, dueOn: '2026-11-30' });
    s = scheduleReview(s, false, '2026-11-30');
    expect(s).toMatchObject({ box: 0, dueOn: '2026-12-01', timesSeen: 3, timesCorrect: 2 });
  });
});

describe('session summary', () => {
  it('reports accuracy and not-yet items by their last attempt', () => {
    const sum = summariseSession([
      { itemId: '1', itemLabel: 'look', skillId: 'sight', correct: false, hintsUsed: 0, durationMs: 20000 },
      { itemId: '1', itemLabel: 'look', skillId: 'sight', correct: true, hintsUsed: 1, durationMs: 10000 },
      { itemId: '2', itemLabel: 'the', skillId: 'sight', correct: false, hintsUsed: 0, durationMs: 30000 },
      { itemId: '3', itemLabel: '3 x 4', skillId: 'times', correct: true, verdict: 'correct', hintsUsed: 0, durationMs: 60000 },
    ]);
    expect(sum.attempts).toBe(4);
    expect(sum.correct).toBe(2);
    expect(sum.notYet).toEqual(['the']);
    expect(sum.minutesActive).toBe(2);
    expect(sum.bySkill).toEqual([
      { skillId: 'sight', attempts: 3, correct: 1 },
      { skillId: 'times', attempts: 1, correct: 1 },
    ]);
  });
});
