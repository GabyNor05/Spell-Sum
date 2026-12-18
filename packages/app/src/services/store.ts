/**
 * Local store: everything saved in this browser (localStorage).
 * The shapes match what Firebase will hold later (learners, sessions with
 * attempts), so swapping the backend only changes this file.
 */
import { useSyncExternalStore } from 'react';
import type { HelpLanguage } from '@wq/content';

export type Mode = 'with_tutor' | 'independent';
export type BuddyId = 'kami' | 'pip' | 'bubba' | 'dot';

export interface Learner {
  id: string;
  name: string;
  grade: string;
  help: HelpLanguage | 'off';
  buddy: BuddyId;
  stars: number;
  prefs: Record<string, string | number>;
  familyId?: string;
}

export interface Family {
  id: string;
  name: string;
  code: string;
}

/** One step a tutor sets: spelling words, letter shapes, or one of the app's activities. */
export interface HwTask {
  id: string;
  kind: 'spell' | 'form' | 'quest';
  words?: string[];
  text?: string;
  quest?: string;
}

export interface Homework {
  id: string;
  title: string;
  note: string;
  learnerIds: string[];
  /** yyyy-mm-dd: the day it appears for the child */
  day: string;
  created: number;
  tasks: HwTask[];
}

export interface WordResult {
  word: string;
  ok: boolean;
  typed?: string;
  verdict?: 'correct' | 'close' | 'wrong';
}

export interface HwProgress {
  seen?: number;
  tasks: Record<string, { done?: number; results?: WordResult[] }>;
}

export interface Attempt {
  t: number;
  skill: string;
  item: string;
  correct: boolean;
  verdict?: 'correct' | 'close' | 'wrong';
  hints: number;
  ms: number;
  by: 'app' | 'tutor';
}

export interface BookTask {
  quest: string;
  prompt: string;
  done: number | null;
}

export interface Session {
  id: string;
  learnerId: string;
  mode: Mode;
  start: number;
  end: number | null;
  attempts: Attempt[];
  quests: { q: string; t: number }[];
  book: BookTask[];
}

export type Theme = 'auto' | 'light' | 'dark';

interface Data {
  learners: Learner[];
  sessions: Session[];
  pin: string | null;
  theme: Theme;
  families: Family[];
  /** The family this device is linked to with a family code. */
  deviceFamily: string | null;
  homework: Homework[];
  /** progress[homeworkId][learnerId] */
  progress: Record<string, Record<string, HwProgress>>;
  contribPoints: number;
  contribDone: string[];
  /** Families whose parent agreed to the consent screen on this device. */
  consented: string[];
}

const KEY = 'wq_pwa_v1';
const EMPTY: Data = {
  learners: [],
  sessions: [],
  pin: null,
  theme: 'auto',
  families: [],
  deviceFamily: null,
  homework: [],
  progress: {},
  contribPoints: 0,
  contribDone: [],
  consented: [],
};

/** Local calendar date as yyyy-mm-dd (never UTC). */
export function today(offsetDays = 0) {
  const d = new Date();
  d.setDate(d.getDate() + offsetDays);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

function makeCode() {
  const A = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  return Array.from({ length: 6 }, () => A[Math.floor(Math.random() * A.length)]).join('');
}

function load(): Data {
  try {
    const raw = localStorage.getItem(KEY);
    return raw ? { ...EMPTY, ...JSON.parse(raw) } : { ...EMPTY };
  } catch {
    return { ...EMPTY };
  }
}

let data: Data = load();
let version = 0;
const listeners = new Set<() => void>();
export let saveFailed = false;

function commit() {
  version++;
  try {
    localStorage.setItem(KEY, JSON.stringify(data));
  } catch {
    saveFailed = true;
  }
  listeners.forEach((l) => l());
}

export function useStoreVersion(): number {
  return useSyncExternalStore(
    (cb) => {
      listeners.add(cb);
      return () => listeners.delete(cb);
    },
    () => version,
  );
}

export const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 7);

export const store = {
  get data(): Readonly<Data> {
    return data;
  },
  learner(id: string | null): Learner | undefined {
    return data.learners.find((l) => l.id === id);
  },
  session(id: string | null): Session | undefined {
    return data.sessions.find((s) => s.id === id);
  },
  addLearner(l: Omit<Learner, 'id' | 'stars' | 'prefs'>): Learner {
    const learner: Learner = { ...l, id: uid(), stars: 0, prefs: {} };
    data.learners.push(learner);
    commit();
    return learner;
  },
  updateLearner(id: string, patch: Partial<Learner>) {
    const l = data.learners.find((x) => x.id === id);
    if (l) Object.assign(l, patch);
    commit();
  },
  setPref(id: string, key: string, value: string | number) {
    const l = data.learners.find((x) => x.id === id);
    if (l) l.prefs = { ...l.prefs, [key]: value };
    commit();
  },
  addStars(id: string, n: number) {
    const l = data.learners.find((x) => x.id === id);
    if (l) l.stars += n;
    commit();
  },
  startSession(learnerId: string, mode: Mode): Session {
    const s: Session = { id: uid(), learnerId, mode, start: Date.now(), end: null, attempts: [], quests: [], book: [] };
    data.sessions.push(s);
    commit();
    return s;
  },
  touch(sessionId: string, fn: (s: Session) => void) {
    const s = data.sessions.find((x) => x.id === sessionId);
    if (!s) return;
    fn(s);
    s.end = Date.now();
    commit();
  },
  setPin(pin: string) {
    data.pin = pin;
    commit();
  },
  setTheme(theme: Theme) {
    data.theme = theme;
    commit();
  },
  addFamily(name: string): Family {
    const f: Family = { id: uid(), name, code: makeCode() };
    data.families.push(f);
    commit();
    return f;
  },
  linkDevice(code: string): Family | undefined {
    const f = data.families.find((x) => x.code === code.trim().toUpperCase());
    if (f) {
      data.deviceFamily = f.id;
      commit();
    }
    return f;
  },
  consent(familyId: string) {
    if (!data.consented.includes(familyId)) data.consented = [...data.consented, familyId];
    commit();
  },
  unlinkDevice() {
    data.deviceFamily = null;
    commit();
  },
  /** Learners this device shows: its family, or everyone if it isn't linked. */
  deviceLearners(): Learner[] {
    const fam = data.deviceFamily;
    return fam ? data.learners.filter((l) => l.familyId === fam) : data.learners;
  },
  addHomework(h: Omit<Homework, 'id' | 'created'>): Homework {
    const hw: Homework = { ...h, id: uid(), created: Date.now() };
    data.homework.push(hw);
    commit();
    return hw;
  },
  removeHomework(id: string) {
    data.homework = data.homework.filter((h) => h.id !== id);
    delete data.progress[id];
    commit();
  },
  /** Homework a learner can see today, newest day first. */
  homeworkFor(learnerId: string): Homework[] {
    const t = today();
    return data.homework.filter((h) => h.learnerIds.includes(learnerId) && h.day <= t).sort((a, b) => (a.day < b.day ? 1 : -1));
  },
  progressOf(hwId: string, learnerId: string): HwProgress {
    return data.progress[hwId]?.[learnerId] ?? { tasks: {} };
  },
  updateProgress(hwId: string, learnerId: string, fn: (p: HwProgress) => void) {
    const byHw = (data.progress[hwId] ??= {});
    const p = (byHw[learnerId] ??= { tasks: {} });
    fn(p);
    commit();
  },
  /** Homework the learner hasn't opened yet: the in-app notification. */
  unseenFor(learnerId: string): Homework[] {
    return store.homeworkFor(learnerId).filter((h) => !store.progressOf(h.id, learnerId).seen);
  },
  contribReview(itemId: string, points: number) {
    data.contribDone = [...data.contribDone, itemId];
    data.contribPoints += points;
    commit();
  },
  /** Fills the device with a sample family and homework for trying the flows. */
  seedDemo() {
    if (data.families.some((f) => f.name === 'Daniels family')) return;
    const fam: Family = { id: uid(), name: 'Daniels family', code: 'K74Q9M' };
    data.families.push(fam);
    const mk = (name: string, grade: string, buddy: BuddyId): Learner => ({ id: uid(), name, grade, help: 'ar', buddy, stars: 0, prefs: {}, familyId: fam.id });
    const kids = [mk('Zara', '2', 'kami'), mk('Noor', 'R', 'pip'), mk('Lia', '4', 'dot')];
    data.learners.push(...kids);
    const t = uid;
    data.homework.push(
      {
        id: t(),
        title: "Today's homework",
        note: 'Have a lovely holiday! Do a little every day.',
        learnerIds: [kids[0].id, kids[2].id],
        day: today(),
        created: Date.now(),
        tasks: [
          { id: t(), kind: 'spell', words: ['said', 'they', 'because', 'friend'] },
          { id: t(), kind: 'form', text: 'friend' },
          { id: t(), kind: 'quest', quest: 'clock' },
        ],
      },
      {
        id: t(),
        title: "Today's homework",
        note: 'Watch the letters, then write them in your book.',
        learnerIds: [kids[1].id],
        day: today(),
        created: Date.now(),
        tasks: [
          { id: t(), kind: 'form', text: 'a c d' },
          { id: t(), kind: 'spell', words: ['the', 'and', 'cat'] },
          { id: t(), kind: 'quest', quest: 'sight' },
        ],
      },
    );
    if (!data.pin) data.pin = '1234';
    commit();
  },
};

/** Ask the browser not to clear our data under storage pressure. */
export function requestPersistentStorage() {
  try {
    navigator.storage?.persist?.();
  } catch {
    /* not supported */
  }
}
