/**
 * Cloud sync with Firestore. The family code is the key: families/{CODE}.
 *  families/{CODE}            tutor's document: family, children, homework (written by the tutor's device)
 *  families/{CODE}/kids/{id}  one child's stars, preferences, sessions and homework progress (written by their device)
 *  families/{CODE}/photos/{id} details of book-work photos; the pictures are in Storage at photos/{CODE}/{id}.jpg
 * Security rules are in test mode for now. Tighten them before real families rely on it.
 */
import { useSyncExternalStore } from 'react';
import { store, subscribeStore, type Family, type Learner, type PhotoMeta } from './store';
import { getPhotoBlob } from './photos';
import { firestore, storage } from './firebase';

/** The built-in demo family stays on this device only. */
const DEMO_CODE = 'K74Q9M';

type Status = { state: 'off' | 'ok' | 'error'; msg: string; at: number };
let status: Status = { state: 'off', msg: 'Not started', at: 0 };
const sl = new Set<() => void>();
function setStatus(s: Partial<Status>) {
  status = { ...status, ...s, at: Date.now() };
  sl.forEach((f) => f());
}
export function useSyncStatus(): Status {
  return useSyncExternalStore(
    (cb) => (sl.add(cb), () => sl.delete(cb)),
    () => status,
  );
}

const TIMEOUT = Symbol('timeout');
/** Firestore waits forever when offline, so give each step a limit and report it. */
function limit<T>(p: Promise<T>, ms = 9000): Promise<T> {
  return Promise.race([p, new Promise<T>((_, rej) => setTimeout(() => rej(Object.assign(new Error('offline'), { code: TIMEOUT })), ms))]);
}
const isTimeout = (e: unknown) => (e as { code?: unknown })?.code === TIMEOUT;
const clean = <T,>(x: T): T => JSON.parse(JSON.stringify(x));
const sent = new Map<string, string>();
const ready = new Set<string>();
const watched = new Set<string>();
let timer: number | undefined;
let started = false;

const errText = (e: unknown) => {
  const c = (e as { code?: string })?.code;
  return c ? c.replace('firestore/', '').replace('storage/', '') : String((e as Error)?.message ?? e);
};

function myFamilies(): Family[] {
  return store.data.families.filter((f) => f.code !== DEMO_CODE);
}
const owned = (f: Family) => !store.data.joined.includes(f.id);

function tutorDoc(f: Family) {
  const learners = store.data.learners.filter((l) => l.familyId === f.id).map(({ stars, prefs, ...l }) => l);
  const ids = new Set(learners.map((l) => l.id));
  const homework = store.data.homework.filter((h) => h.learnerIds.some((i) => ids.has(i)));
  return clean({ family: f, learners, homework, updatedAt: Date.now() });
}
function kidDoc(l: Learner) {
  const progress: Record<string, unknown> = {};
  for (const [hid, byKid] of Object.entries(store.data.progress)) if (byKid[l.id]) progress[hid] = byKid[l.id];
  const sessions = store.data.sessions.filter((s) => s.learnerId === l.id).sort((a, b) => b.start - a.start).slice(0, 60);
  return clean({ stars: l.stars, prefs: l.prefs, sessions, progress, updatedAt: Date.now() });
}

async function fsm() {
  return import('firebase/firestore');
}

async function pushAll() {
  try {
    const [fs, db] = await Promise.all([fsm(), firestore()]);
    for (const f of myFamilies()) {
      const base = ['families', f.code] as const;
      const put = async (path: string[], data: Record<string, unknown>) => {
        const key = path.join('/');
        const body = JSON.stringify({ ...data, updatedAt: 0 });
        if (sent.get(key) === body) return;
        await limit(fs.setDoc(fs.doc(db, path[0]!, ...path.slice(1)), data, { merge: true }));
        sent.set(key, body);
      };
      if (owned(f)) await put([...base], tutorDoc(f));
      if (ready.has(`${f.code}/kids`)) {
        for (const l of store.data.learners.filter((x) => x.familyId === f.id)) await put([...base, 'kids', l.id], kidDoc(l));
      }
      if (ready.has(`${f.code}/photos`)) {
        const kids = new Set(store.data.learners.filter((x) => x.familyId === f.id).map((x) => x.id));
        for (const p of store.data.photos.filter((x) => kids.has(x.learnerId))) {
          if (!p.path) {
            const blob = await getPhotoBlob(p.id);
            if (blob) {
              try {
                const st = await import('firebase/storage');
                const path = `photos/${f.code}/${p.id}.jpg`;
                await st.uploadBytes(st.ref(await storage(), path), blob, { contentType: 'image/jpeg' });
                store.markUploaded(p.id, path);
              } catch (e) {
                setStatus({ state: 'error', msg: `Photos could not upload (${errText(e)}). Check that Storage is turned on.` });
              }
            }
          }
          const m = store.data.photos.find((x) => x.id === p.id)!;
          await put([...base, 'photos', p.id], clean(m) as unknown as Record<string, unknown>);
        }
      }
    }
    if (status.state !== 'error') setStatus({ state: 'ok', msg: 'Synced' });
  } catch (e) {
    if (isTimeout(e)) setStatus({ state: 'error', msg: "Can't reach the cloud right now. Your changes are saved here and will send when you are online." });
    else setStatus({ state: 'error', msg: `Could not sync (${errText(e)})` });
  }
}

let pushing = false;
let again = false;
function schedule() {
  window.clearTimeout(timer);
  timer = window.setTimeout(async () => {
    if (pushing) {
      again = true;
      return;
    }
    pushing = true;
    try {
      await watch();
      await pushAll();
    } catch (e) {
      setStatus({ state: 'error', msg: `Could not sync (${errText(e)})` });
    } finally {
      pushing = false;
      if (again) {
        again = false;
        schedule();
      }
    }
  }, 1200);
}

async function watch() {
  const [fs, db] = await Promise.all([fsm(), firestore()]);
  for (const f of myFamilies()) {
    if (watched.has(f.code)) continue;
    watched.add(f.code);
    const code = f.code;
    const err = (e: unknown) => setStatus({ state: 'error', msg: `Could not sync (${errText(e)})` });
    if (!owned(f)) {
      fs.onSnapshot(fs.doc(db, 'families', code), (snap) => {
        if (snap.metadata.hasPendingWrites || !snap.exists()) return;
        const d = snap.data() as { family: Family; learners: Learner[]; homework: never[] };
        sent.set(`families/${code}`, JSON.stringify({ ...d, updatedAt: 0 }));
        store.applyFamilyDoc(d, false);
      }, err);
    }
    fs.onSnapshot(fs.collection(db, 'families', code, 'kids'), (snap) => {
      snap.docChanges().forEach((c) => {
        if (c.doc.metadata.hasPendingWrites) return;
        store.applyKidDoc(c.doc.id, c.doc.data());
      });
      ready.add(`${code}/kids`);
      schedule();
    }, err);
    fs.onSnapshot(fs.collection(db, 'families', code, 'photos'), (snap) => {
      const list = snap.docs.filter((d) => !d.metadata.hasPendingWrites).map((d) => d.data() as PhotoMeta);
      store.applyPhotoDocs(list);
      ready.add(`${code}/photos`);
      schedule();
    }, err);
  }
}

/** Starts syncing. Safe to call more than once. */
export function startSync() {
  if (started) return;
  started = true;
  subscribeStore(schedule);
  schedule();
}

/** Joins a family by its code from any device: looks it up in the cloud. */
export async function joinByCode(code: string): Promise<Family | undefined> {
  const local = store.linkDevice(code);
  if (local) return local;
  try {
    const [fs, db] = await Promise.all([fsm(), firestore()]);
    const snap = await limit(fs.getDoc(fs.doc(db, 'families', code.trim().toUpperCase())), 10000);
    if (!snap.exists()) return undefined;
    const f = store.applyFamilyDoc(snap.data() as never, true);
    schedule();
    return f;
  } catch (e) {
    setStatus({ state: 'error', msg: isTimeout(e) ? "Can't reach the cloud. Check the internet." : `Could not reach the cloud (${errText(e)})` });
    return undefined;
  }
}
