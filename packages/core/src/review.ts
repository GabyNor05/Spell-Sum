/**
 * Spaced review using boxes (Leitner style). Each correct answer moves an item
 * up a box and pushes its next review further out; a "not yet" sends it back
 * to box 0 so it returns the next day.
 */
export const REVIEW_INTERVAL_DAYS = [1, 3, 7, 14, 30] as const;

export interface ReviewState {
  box: number;
  dueOn: string; // ISO date, YYYY-MM-DD
  timesSeen: number;
  timesCorrect: number;
}

export function addDays(isoDate: string, days: number): string {
  const d = new Date(`${isoDate}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() + days);
  return d.toISOString().slice(0, 10);
}

export function newReviewState(today: string): ReviewState {
  return { box: 0, dueOn: today, timesSeen: 0, timesCorrect: 0 };
}

export function scheduleReview(prev: ReviewState, correct: boolean, today: string): ReviewState {
  const last = REVIEW_INTERVAL_DAYS.length - 1;
  const box = correct ? Math.min(prev.box + 1, last) : 0;
  const interval = correct ? REVIEW_INTERVAL_DAYS[box]! : REVIEW_INTERVAL_DAYS[0];
  return {
    box,
    dueOn: addDays(today, interval),
    timesSeen: prev.timesSeen + 1,
    timesCorrect: prev.timesCorrect + (correct ? 1 : 0),
  };
}

export function isDue(state: ReviewState, today: string): boolean {
  return state.dueOn <= today;
}
