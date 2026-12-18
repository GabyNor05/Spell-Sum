/**
 * Local store: everything saved in this browser (localStorage).
 * The shapes match what Firebase will hold later (learners, sessions with
 * attempts), so swapping the backend only changes this file.
 */
import { useSyncExternalStore } from 'react';
import { stickersEarned, type HelpLanguage } from '@wq/content';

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
  /** Photo proof of book work. On unless the tutor switches it off for this child. */
  photoProof?: boolean;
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
  /** Tutor's switches for this step. Anything left out uses the default. */
  opts?: TaskOpts;
}

export type SpellStep = 'look' | 'say' | 'write' | 'check' | 'type';

export interface TaskOpts {
  /** Photo of the book work: after every word, once at the end, or not needed. */
  photo?: 'each' | 'end' | 'off';
  /** Which spelling steps to include (default: all). */
  steps?: SpellStep[];
  /** Only these children get this step (default: everyone the homework is for). */
  forIds?: string[];
  /** Read the step aloud automatically. Default: the child's own setting. */
  read?: boolean;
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
  photoId?: string;
}

/** Details of a saved photo of book work. The picture is in IndexedDB (services/photos.ts). */
export interface PhotoMeta {
  id: string;
  learnerId: string;
  label: string;
  prompt: string;
  t: number;
  hwId?: string;
  taskId?: string;
  /** Tutor's verdict: looks good, or please do it again. */
  review?: 'good' | 'again';
  note?: string;
  /** Set once the picture is in Firebase Storage. */
  path?: string;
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
  photos: PhotoMeta[];
  /** Family ids this device joined from the tutor's device (its homework comes from the cloud). */
  joined: string[];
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
  photos: [],
  joined: [],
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

export function subscribeStore(cb: () => void): () => void {
  listeners.add(cb);
  return () => listeners.delete(cb);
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
  removeLearner(id: string) {
    data.learners = data.learners.filter((x) => x.id !== id);
    data.sessions = data.sessions.filter((x) => x.learnerId !== id);
    data.photos = data.photos.filter((x) => x.learnerId !== id);
    for (const h of data.homework) h.learnerIds = h.learnerIds.filter((x) => x !== id);
    data.homework = data.homework.filter((h) => h.learnerIds.length > 0);
    for (const hid of Object.keys(data.progress)) delete data.progress[hid]?.[id];
    commit();
  },
  updateFamily(id: string, patch: { name?: string; code?: string }): { error: string } | null {
    const f = data.families.find((x) => x.id === id);
    if (!f) return { error: 'Family not found' };
    if (patch.name !== undefined) {
      if (!patch.name.trim()) return { error: 'Type a family name' };
      f.name = patch.name.trim();
    }
    if (patch.code !== undefined) {
      const c = patch.code.trim().toUpperCase().replace(/[^A-Z0-9]/g, '');
      if (c.length < 4 || c.length > 12) return { error: 'Use 4 to 12 letters or numbers for the code' };
      if (data.families.some((x) => x.id !== id && x.code === c)) return { error: 'That code is already used by another family' };
      f.code = c;
    }
    commit();
    return null;
  },
  /** Removes the family but keeps its children (they become unassigned). */
  removeFamily(id: string) {
    data.families = data.families.filter((x) => x.id !== id);
    for (const l of data.learners) if (l.familyId === id) l.familyId = undefined;
    data.consented = data.consented.filter((x) => x !== id);
    if (data.deviceFamily === id) data.deviceFamily = null;
    commit();
  },
  setPref(id: string, key: string, value: string | number) {
    const l = data.learners.find((x) => x.id === id);
    if (l) l.prefs = { ...l.prefs, [key]: value };
    commit();
  },
  /** Adds stars and returns how many NEW stickers that earned (0 if none). */
  addStars(id: string, n: number): number {
    const l = data.learners.find((x) => x.id === id);
    if (!l) return 0;
    const before = stickersEarned(l.stars);
    l.stars += n;
    commit();
    return stickersEarned(l.stars) - before;
  },
  /** Whether this child has to send a photo for book work. */
  needsPhoto(id: string | undefined): boolean {
    return data.learners.find((x) => x.id === id)?.photoProof !== false;
  },
  addPhoto(m: PhotoMeta) {
    data.photos.push(m);
    commit();
  },
  reviewPhoto(id: string, review: PhotoMeta['review'], note?: string) {
    const p = data.photos.find((x) => x.id === id);
    if (p) {
      p.review = review;
      if (note !== undefined) p.note = note;
    }
    commit();
  },
  removePhoto(id: string) {
    data.photos = data.photos.filter((x) => x.id !== id);
    commit();
  },
  photosFor(learnerId?: string): PhotoMeta[] {
    return data.photos.filter((p) => !learnerId || p.learnerId === learnerId).sort((a, b) => b.t - a.t);
  },
  /** The steps of a homework that apply to this child. */
  tasksFor(h: Homework, learnerId: string): HwTask[] {
    return h.tasks.filter((t) => !t.opts?.forIds || t.opts.forIds.includes(learnerId));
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
  // A family's code is its permanent key: it is never regenerated, and it will be the Firestore document id,
  // so devices that already typed it keep working. Pass `code` to reuse one you already gave a family.
  addFamily(name: string, code?: string): Family | { error: string } {
    let c = makeCode();
    if (code && code.trim()) {
      c = code.trim().toUpperCase().replace(/[^A-Z0-9]/g, '');
      if (c.length < 4 || c.length > 12) return { error: 'Use 4 to 12 letters or numbers for the code' };
      if (data.families.some((x) => x.code === c)) return { error: 'That code is already used by another family' };
    }
    const f: Family = { id: uid(), name, code: c };
    data.families.push(f);
    commit();
    return f;
  },
  /** Everything another device needs to join this family (until a shared database exists). */
  exportFamily(familyId: string): string | null {
    const f = data.families.find((x) => x.id === familyId);
    if (!f) return null;
    const learners = data.learners.filter((l) => l.familyId === f.id).map(({ stars, ...l }) => l);
    const ids = new Set(learners.map((l) => l.id));
    const homework = data.homework.filter((h) => h.learnerIds.some((i) => ids.has(i)));
    const json = JSON.stringify({ v: 1, family: f, learners, homework });
    return btoa(unescape(encodeURIComponent(json))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
  },
  /** Joins a family from an exported link. Keeps the same family id, code, children and homework ids. */
  importFamily(token: string): Family | undefined {
    try {
      const b64 = token.replace(/-/g, '+').replace(/_/g, '/');
      const o = JSON.parse(decodeURIComponent(escape(atob(b64 + '='.repeat((4 - (b64.length % 4)) % 4)))));
      if (o?.v !== 1 || !o.family?.id) return undefined;
      const f: Family = o.family;
      if (!data.families.some((x) => x.id === f.id)) {
        data.families.push(f);
        if (!data.joined.includes(f.id)) data.joined.push(f.id);
      }
      for (const l of o.learners as Learner[]) {
        const old = data.learners.find((x) => x.id === l.id);
        if (old) Object.assign(old, { ...l, stars: old.stars, prefs: old.prefs });
        else data.learners.push({ ...l, stars: 0, prefs: l.prefs ?? {} });
      }
      for (const h of o.homework as Homework[]) if (!data.homework.some((x) => x.id === h.id)) data.homework.push(h);
      data.deviceFamily = f.id;
      commit();
      return f;
    } catch {
      return undefined;
    }
  },
  // ---- cloud sync (see services/sync.ts) ----
  /** Takes the tutor's family document (family, children, homework) onto this device. */
  applyFamilyDoc(d: { family: Family; learners: Learner[]; homework: Homework[] }, join: boolean): Family {
    const f = d.family;
    const have = data.families.find((x) => x.id === f.id);
    if (have) Object.assign(have, f);
    else data.families.push({ ...f });
    if (join && !have && !data.joined.includes(f.id)) data.joined.push(f.id);
    const ids = new Set(d.learners.map((l) => l.id));
    data.learners = data.learners.filter((l) => l.familyId !== f.id || ids.has(l.id));
    for (const l of d.learners) {
      const old = data.learners.find((x) => x.id === l.id);
      if (old) Object.assign(old, { ...l, stars: old.stars, prefs: old.prefs });
      else data.learners.push({ ...l, stars: 0, prefs: {} });
    }
    const hwIds = new Set(d.homework.map((h) => h.id));
    data.homework = data.homework.filter((h) => !h.learnerIds.every((i) => ids.has(i)) || hwIds.has(h.id));
    for (const h of d.homework) {
      const i = data.homework.findIndex((x) => x.id === h.id);
      if (i >= 0) data.homework[i] = h;
      else data.homework.push(h);
    }
    if (join) data.deviceFamily = f.id;
    commit();
    return f;
  },
  /** Merges one child's progress from the cloud: stars take the higher, sessions and progress are combined. */
  applyKidDoc(learnerId: string, k: { stars?: number; prefs?: Record<string, string | number>; sessions?: Session[]; progress?: Record<string, HwProgress> }) {
    const l = data.learners.find((x) => x.id === learnerId);
    if (!l) return;
    l.stars = Math.max(l.stars, k.stars ?? 0);
    if (k.prefs) l.prefs = { ...k.prefs };
    for (const rs of k.sessions ?? []) {
      const i = data.sessions.findIndex((x) => x.id === rs.id);
      if (i < 0) data.sessions.push(rs);
      else if (rs.attempts.length + rs.book.length > data.sessions[i]!.attempts.length + data.sessions[i]!.book.length) data.sessions[i] = rs;
    }
    for (const [hid, rp] of Object.entries(k.progress ?? {})) {
      const mine = ((data.progress[hid] ??= {})[learnerId] ??= { tasks: {} });
      mine.seen = Math.max(mine.seen ?? 0, rp.seen ?? 0) || undefined;
      for (const [tid, rt] of Object.entries(rp.tasks ?? {})) {
        const lt = mine.tasks[tid];
        if (!lt) mine.tasks[tid] = rt;
        else {
          lt.done = Math.max(lt.done ?? 0, rt.done ?? 0) || undefined;
          if ((rt.results?.length ?? 0) > (lt.results?.length ?? 0)) lt.results = rt.results;
        }
      }
    }
    commit();
  },
  applyPhotoDocs(list: PhotoMeta[]) {
    let changed = false;
    for (const r of list) {
      const m = data.photos.find((x) => x.id === r.id);
      if (!m) {
        data.photos.push(r);
        changed = true;
      } else {
        for (const key of ['review', 'note', 'path'] as const) {
          if (r[key] !== undefined && m[key] !== r[key]) {
            (m as unknown as Record<string, unknown>)[key] = r[key];
            changed = true;
          }
        }
      }
    }
    if (changed) commit();
  },
  markUploaded(photoId: string, path: string) {
    const m = data.photos.find((x) => x.id === photoId);
    if (m) {
      m.path = path;
      commit();
    }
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
