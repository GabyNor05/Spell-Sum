import { createContext, useContext } from 'react';
import type { HelpLanguage } from '@wq/content';
import type { Learner, Session } from './services/store';

export interface QuestApi {
  learner: Learner;
  session: Session;
  /** Help language for translations and subtitles, or null when off. */
  help: HelpLanguage | null;
  say: (en: string, ar?: string, silent?: boolean) => void;
  praise: (extra?: string) => void;
  toast: (msg: string) => void;
  confetti: () => void;
  speak: (text: string, lang?: string) => void;
  /** Read a word in the learner's help language (Arabic or Afrikaans). */
  speakHelp: (text: string) => void;
  /** Call when a new question appears, so attempt timing starts there. */
  markItem: () => void;
  logAttempt: (
    skill: string,
    item: string,
    correct: boolean,
    extra?: { verdict?: 'correct' | 'close' | 'wrong'; hints?: number; by?: 'app' | 'tutor' },
  ) => void;
  questDone: (quest: string) => void;
  addStars: (n: number) => void;
  bookTask: (quest: string, prompt: string, after?: () => void) => void;
  /** Photo proof for the current activity: 'each' item, once at the 'end', or 'off'. */
  proof: 'each' | 'end' | 'off';
  /** Which homework step this is (so a saved photo can be linked to it). */
  hwCtx?: { hwId: string; taskId: string };
  /** The tutor's switch for this step, e.g. which spelling steps to show. */
  taskOpts?: import('./services/store').TaskOpts;
  pref: <T extends string | number>(key: string, fallback: T) => T;
  setPref: (key: string, value: string | number) => void;
}

export const QuestContext = createContext<QuestApi | null>(null);

export function useQuest(): QuestApi {
  const ctx = useContext(QuestContext);
  if (!ctx) throw new Error('useQuest must be used inside a quest');
  return ctx;
}
