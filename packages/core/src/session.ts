/**
 * Builds the tutor's "what happened while I wasn't there" summary from the
 * attempts recorded in one session. The same shape is produced by the
 * session_summaries view in the database.
 */
export interface AttemptRecord {
  itemId: string;
  itemLabel: string; // e.g. "look", "3 x 4", "half past 2"
  skillId: string;
  correct: boolean;
  verdict?: 'correct' | 'close' | 'wrong';
  hintsUsed: number;
  durationMs: number;
}

export interface SkillBreakdown {
  skillId: string;
  attempts: number;
  correct: number;
}

export interface SessionSummary {
  attempts: number;
  correct: number;
  accuracy: number; // 0..1
  minutesActive: number;
  hintsUsed: number;
  notYet: string[]; // labels still wrong at their last attempt
  closeSpellings: string[];
  bySkill: SkillBreakdown[];
}

export function summariseSession(attempts: AttemptRecord[]): SessionSummary {
  const last = new Map<string, AttemptRecord>();
  const bySkill = new Map<string, SkillBreakdown>();
  const close = new Set<string>();
  let correct = 0;
  let hints = 0;
  let ms = 0;

  for (const a of attempts) {
    last.set(a.itemId, a);
    if (a.correct) correct++;
    hints += a.hintsUsed;
    ms += a.durationMs;
    if (a.verdict === 'close') close.add(a.itemLabel);
    const s = bySkill.get(a.skillId) ?? { skillId: a.skillId, attempts: 0, correct: 0 };
    s.attempts++;
    if (a.correct) s.correct++;
    bySkill.set(a.skillId, s);
  }

  const notYet = [...last.values()].filter((a) => !a.correct).map((a) => a.itemLabel);

  return {
    attempts: attempts.length,
    correct,
    accuracy: attempts.length ? correct / attempts.length : 0,
    minutesActive: Math.round(ms / 60000),
    hintsUsed: hints,
    notYet,
    closeSpellings: [...close],
    bySkill: [...bySkill.values()],
  };
}
