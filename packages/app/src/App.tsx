import { useEffect, useRef, useState, type ReactNode } from 'react';
import { HELP_VOICE } from '@wq/content';
import { QuestContext, type QuestApi } from './AppContext';
import { Buddy, HeroIcon, Icon, StarIcon, UiIcon } from './components/art';
import { pick } from './services/random';
import { plainText, speak as speakRaw, stopSpeaking, unlockSpeech } from './services/speech';
import { requestPersistentStorage, saveFailed, store, useStoreVersion, type Learner } from './services/store';
import { joinByCode, startSync } from './services/sync';
import { Clock } from './quests/Clock';
import { MatchIt } from './quests/MatchIt';
import { SightWords } from './quests/SightWords';
import { SkipCounting } from './quests/SkipCounting';
import { Sums } from './quests/Sums';
import { WhatsThis } from './quests/WhatsThis';
import { WordCards } from './quests/WordCards';
import { WordHunt } from './quests/WordHunt';
import { TutorDashboard, TutorPin } from './Tutor';
import { Formation, FormationPractice } from './quests/Formation';
import { PhotoCapture } from './PhotoProof';
import { MeTab, StickerBook, TabBar, type Tab } from './Shell';
import { STICKERS, stickersEarned } from '@wq/content';
import { Letters } from './quests/Letters';
import { MagicE } from './quests/MagicE';
import { SentenceBuilder } from './quests/SentenceBuilder';
import { Sounds } from './quests/Sounds';
import { HomeworkPanel, SpellingPractice, progressText, taskLabel } from './Homework';
import type { Homework, HwTask } from './services/store';

type QuestId = 'sight' | 'cards' | 'guess' | 'hunt' | 'match' | 'form' | 'letters' | 'magic' | 'sounds' | 'sentence' | 'skip' | 'times' | 'addsub' | 'clock';
type Screen = 'join' | 'consent' | 'who' | 'home' | 'homework' | 'stickers' | 'me' | 'pin' | 'tutor' | 'hwtask' | QuestId;
const TAB_SCREENS: Screen[] = ['home', 'homework', 'stickers', 'me'];

interface QuestInfo {
  id: QuestId;
  name: string;
  ar: string;
  sub: string;
  icon: string;
  cls: string;
}

const QUESTS: Record<'en' | 'ma', QuestInfo[]> = {
  en: [
    { id: 'sight', name: 'Sight Words', ar: 'كلمات البصر', sub: 'Read it, find it', icon: 'Sight words', cls: 't-lime' },
    { id: 'cards', name: 'Word Cards', ar: 'بطاقات الكلمات', sub: 'Flip and listen', icon: 'Word cards', cls: 't-sun' },
    { id: 'guess', name: "What's This?", ar: 'ما هذا؟', sub: 'Type the word', icon: "What's this?", cls: 't-sea' },
    { id: 'hunt', name: 'Word Hunt', ar: 'ابحث عن الكلمة', sub: 'Find hidden words', icon: 'Word hunt', cls: 't-coral' },
    { id: 'match', name: 'Match It', ar: 'صِل الصورة بالكلمة', sub: 'Draw the lines', icon: 'Match it', cls: 't-sky' },
    { id: 'form', name: 'Write It Right', ar: 'اكتب الحروف', sub: 'Letters on the cat lines', icon: 'Letters', cls: 't-lime' },
    { id: 'letters', name: 'Letter Names', ar: 'أسماء الحروف', sub: 'Hear a, b, c', icon: 'English', cls: 't-sun' },
    { id: 'magic', name: 'Magic E', ar: 'حرف e السحري', sub: 'cap → cape', icon: 'Reading', cls: 't-coral' },
    { id: 'sounds', name: 'Sounds & Blends', ar: 'الأصوات', sub: 'sh, ch, bl, ai, ee', icon: 'Sounds & blends', cls: 't-sea' },
    { id: 'sentence', name: 'Sentence Builder', ar: 'بناء الجملة', sub: 'Put words in order', icon: 'Sentence builder', cls: 't-sky' },
  ],
  ma: [
    { id: 'clock', name: 'Telling Time', ar: 'قراءة الساعة', sub: 'Read, set and play', icon: 'Telling the time', cls: 't-sky' },
    { id: 'skip', name: 'Skip Counting', ar: 'العد بالقفز', sub: '1s, 2s, 5s, 10s', icon: 'Skip counting', cls: 't-lime' },
    { id: 'times', name: 'Times Tables', ar: 'جدول الضرب', sub: '2× to 10×', icon: 'Times tables', cls: 't-sun' },
    { id: 'addsub', name: 'Add & Subtract', ar: 'الجمع والطرح', sub: 'Within 10 or 20', icon: 'Add & subtract', cls: 't-coral' },
  ],
};
const ALL_QUESTS = [...QUESTS.en, ...QUESTS.ma];
const PRAISE: [string, string][] = [
  ['Well done!', 'أحسنت!'],
  ['Super!', 'رائع!'],
  ['You got it!', 'ممتاز!'],
  ['Great job!', 'عمل رائع!'],
];

type Modal =
  | { kind: 'mode'; learner: Learner }
  | { kind: 'book'; quest: string; prompt: string; after?: () => void; index: number }
  | null;

export function App({ entry = 'learner', onExit }: { entry?: 'learner' | 'tutor'; onExit?: () => void }) {
  useStoreVersion();
  const data = store.data;
  const [learnerId, setLearnerId] = useState<string | null>(null);
  const [sessionId, setSessionId] = useState<string | null>(null);
  const [screen, setScreen] = useState<Screen>(() =>
    entry === 'tutor' ? 'tutor' : !store.data.deviceFamily ? 'join' : store.data.deviceFamily && !store.data.consented.includes(store.data.deviceFamily) ? 'consent' : 'who',
  );
  const [hw, setHw] = useState<{ hw: Homework; task: HwTask } | null>(null);
  const [code, setCode] = useState('');
  const [tab, setTab] = useState<'en' | 'ma'>('en');
  const [bubble, setBubble] = useState<{ en: string; raw?: string; ar?: string } | null>(null);
  const [toastMsg, setToastMsg] = useState('');
  const [bursts, setBursts] = useState<{ id: number; bits: { left: number; dx: number; r: number; c: string; delay: number }[] }[]>([]);
  const [modal, setModal] = useState<Modal>(null);
  const [starPop, setStarPop] = useState(0);
  const [newSticker, setNewSticker] = useState<number | null>(null);
  const contentRef = useRef<HTMLElement>(null);
  const itemStart = useRef(Date.now());
  const toastTimer = useRef<number | undefined>(undefined);

  const learner = store.learner(learnerId);
  const session = store.session(sessionId);
  const help = learner && learner.help !== 'off' && learner.prefs.translations !== 0 ? learner.help : null;

  useEffect(() => {
    const m = location.hash.match(/^#join=(.+)$/);
    if (!m || entry === 'tutor') return;
    const f = store.importFamily(m[1]!);
    history.replaceState(null, '', location.pathname + location.search);
    if (f) {
      setLearnerId(null);
      setScreen(store.data.consented.includes(f.id) ? 'who' : 'consent');
      toast(`Joined the ${f.name}`);
    } else toast("That link didn't work. Ask your tutor to send it again.");
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    startSync();
  }, []);

  useEffect(() => {
    requestPersistentStorage();
    const unlock = () => unlockSpeech();
    window.addEventListener('pointerdown', unlock, { once: true });
    return () => window.removeEventListener('pointerdown', unlock);
  }, []);

  useEffect(() => {
    const root = document.documentElement;
    if (data.theme === 'auto') root.removeAttribute('data-theme');
    else root.setAttribute('data-theme', data.theme);
  }, [data.theme]);

  useEffect(() => {
    document.body.classList.toggle('no-ar', help !== 'ar');
  }, [help]);

  function toast(msg: string) {
    setToastMsg(msg);
    window.clearTimeout(toastTimer.current);
    toastTimer.current = window.setTimeout(() => setToastMsg(''), 2800);
  }

  const warnedSave = useRef(false);
  useEffect(() => {
    if (saveFailed && !warnedSave.current) {
      warnedSave.current = true;
      toast("This browser can't save progress. Keep the app open.");
    }
  });

  const autoRead = !!learner && learner.prefs.autoRead !== 0;

  function speak(text: string, lang = 'en-ZA') {
    const r = speakRaw(text, lang);
    if (r === 'unsupported') toast("Read-aloud isn't available in this browser");
    if (r === 'no-voice') toast(`This device has no ${lang.startsWith('ar') ? 'Arabic' : lang.startsWith('af') ? 'Afrikaans' : ''} voice installed`);
  }

  function confetti() {
    if (window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) return;
    const cols = ['#F8CF7A', '#F2A68E', '#CDD08A', '#BFE0DE', '#3B57A6'];
    const id = Date.now();
    const bits = Array.from({ length: 24 }, () => ({
      left: Math.random() * 100,
      dx: Math.random() * 120 - 60,
      r: Math.random() * 720 - 360,
      c: pick(cols),
      delay: Math.random() * 0.25,
    }));
    setBursts((b) => [...b, { id, bits }]);
    setTimeout(() => setBursts((b) => b.filter((x) => x.id !== id)), 1800);
  }

  function go(s: Screen) {
    stopSpeaking();
    setBubble(null);
    setScreen(s);
    if (TAB_SCREENS.includes(s) || s === 'who') setHw(null);
    window.scrollTo(0, 0);
    contentRef.current?.scrollTo(0, 0);
  }

  /** Adds stars; a new sticker pops up when a child earns one. */
  function award(n: number) {
    if (!n || !learner) return;
    const gained = store.addStars(learner.id, n);
    setStarPop((x) => x + 1);
    if (gained > 0) {
      setNewSticker(stickersEarned(store.learner(learner.id)!.stars) - 1);
      confetti();
      setTimeout(() => speak('You earned a new sticker!'), 400);
    }
  }

  function finish() {
    if (session && learner && session.attempts.length) {
      const right = session.attempts.filter((a) => a.correct).length;
      toast(`${learner.name}: ${right} of ${session.attempts.length} correct this session. Saved.`);
    }
    setSessionId(null);
    setLearnerId(null);
    go('who');
  }

  function startWith(l: Learner, mode: 'with_tutor' | 'independent') {
    const s = store.startSession(l.id, mode);
    setLearnerId(l.id);
    setSessionId(s.id);
    setModal(null);
    go('home');
  }

  const api: QuestApi | null =
    learner && session
      ? {
          learner,
          session,
          help,
          say: (en, ar, silent) => {
            setBubble({ en: plainText(en), raw: en, ar });
            if (autoRead && !silent) speak(en);
          },
          praise: (extra) => {
            const p = pick(PRAISE);
            const en = extra ? `${p[0]} ${extra}` : p[0];
            setBubble({ en, ar: p[1] });
            if (autoRead) speak(en);
          },
          toast,
          confetti,
          speak,
          speakHelp: (text) => help && speak(text, HELP_VOICE[help]),
          markItem: () => {
            itemStart.current = Date.now();
          },
          logAttempt: (skill, item, correct, extra = {}) => {
            const ms = Math.min(Date.now() - itemStart.current, 300000);
            store.touch(session.id, (s) =>
              s.attempts.push({ t: Date.now(), skill, item, correct, verdict: extra.verdict, hints: extra.hints ?? 0, ms, by: extra.by ?? 'app' }),
            );
            itemStart.current = Date.now();
          },
          questDone: (quest) => {
            store.touch(session.id, (s) => s.quests.push({ q: quest, t: Date.now() }));
            if (hw && hw.task.kind === 'quest' && hw.task.quest === quest) markHwDone();
          },
          addStars: award,
          proof: !store.needsPhoto(learner.id) ? 'off' : hw?.task.opts?.photo ?? (hw?.task.kind === 'spell' ? 'end' : 'each'),
          hwCtx: hw ? { hwId: hw.hw.id, taskId: hw.task.id } : undefined,
          taskOpts: hw?.task.opts,
          bookTask: (quest, prompt, after) => {
            store.touch(session.id, (s) => s.book.push({ quest, prompt, done: null }));
            setModal({ kind: 'book', quest, prompt, after, index: store.session(session.id)!.book.length - 1 });
            if (autoRead) setTimeout(() => speak(`Book time! ${prompt}`), 1600);
          },
          pref: <T extends string | number>(key: string, fallback: T) => (learner.prefs[key] as T) ?? fallback,
          setPref: (key, value) => store.setPref(learner.id, key, value),
        }
      : null;

  function markHwDone(results?: import('./services/store').WordResult[]) {
    if (!hw || !learner) return;
    const { hw: h, task } = hw;
    store.updateProgress(h.id, learner.id, (p) => {
      p.tasks[task.id] = { done: Date.now(), results: results ?? p.tasks[task.id]?.results };
    });
    const p = store.progressOf(h.id, learner.id);
    const all = store.tasksFor(h, learner.id).every((t) => p.tasks[t.id]?.done);
    toast(all ? 'All your homework is done for today!' : 'Step done! Back to your homework.');
    if (all) confetti();
  }

  function openHomework(h: Homework, task: HwTask) {
    setHw({ hw: h, task });
    if (task.kind === 'quest' && task.quest) go(task.quest as Screen);
    else go('hwtask');
  }

  async function sendProgress() {
    if (!learner) return;
    try {
      await navigator.clipboard.writeText(progressText(learner));
      toast('Copied! Paste it into WhatsApp for your tutor.');
    } catch {
      toast("Couldn't copy on this device");
    }
  }

  const quest = ALL_QUESTS.find((x) => x.id === screen);
  const inTutor = screen === 'pin' || screen === 'tutor';
  const famName = data.families.find((f) => f.id === data.deviceFamily)?.name;
  const title = quest ? quest.name : screen === 'hwtask' && hw ? 'Homework' : inTutor ? 'Tutor' : 'Spell & Sum';
  const kids = store.deviceLearners();
  const todoCount = learner
    ? store.homeworkFor(learner.id).reduce((n, h) => {
        const p = store.progressOf(h.id, learner.id);
        return n + store.tasksFor(h, learner.id).filter((t) => !p.tasks[t.id]?.done).length;
      }, 0)
    : 0;
  const tabScreen = !!learner && !!session && TAB_SCREENS.includes(screen);

  let body: ReactNode = null;
  if (screen === 'join') {
    body = (
      <section className="screen narrow center">
        <Buddy id="kami" size={120} />
        <h1 className="hero">Type your family code</h1>
        <button className="btn plain sm" onClick={() => speak('Type your family code. Your tutor gives each family one code.')}>
          <UiIcon name="Hear it" size={22} /> Read this to me
        </button>
        <form
          className="codeform"
          onSubmit={async (e) => {
            e.preventDefault();
            const f = await joinByCode(code);
            if (!f) return toast("That code didn't work. Check it with your tutor, and that you are online.");
            go(store.data.consented.includes(f.id) ? 'who' : 'consent');
          }}
        >
          <label className="sr-only" htmlFor="famcode">
            Family code
          </label>
          <input id="famcode" className="codein" value={code} maxLength={12} autoCapitalize="characters" autoComplete="off" spellCheck={false} onChange={(e) => setCode(e.target.value.toUpperCase().replace(/[^A-Z0-9]/g, ''))} placeholder="Your code" />
          <button className="btn lime big" type="submit">
            Join
          </button>
        </form>
        <p className="small">Your tutor gives each family one code. Ask them for it.</p>
        {data.learners.some((l) => !l.familyId) && (
          <button className="btn plain sm" onClick={() => go('who')}>
            Continue without a code (learners already on this iPad)
          </button>
        )}
        <div className="demo">
          <b>Trying it out?</b>
          <button
            className="btn sm"
            onClick={() => {
              store.seedDemo();
              setCode('K74Q9M');
            }}
          >
            Use the demo family (K74Q9M)
          </button>
        </div>
      </section>
    );
  } else if (screen === 'consent' && data.deviceFamily) {
    const fid = data.deviceFamily;
    body = (
      <section className="screen narrow">
        <h1 className="hero">Before the kids start</h1>
        <p className="lead">For parents and guardians. Your tutor added the {famName}. Here is what Spell &amp; Sum keeps, in plain words.</p>
        <div className="consent">
          {[
            ['What we keep', "First names, grades, answers, time spent and photos of book work. We never record your child's voice.", 'sea'],
            ['Who can see it', 'You and your tutor (and their company, if they work for one). Other families never can.', 'sky'],
            ["What it's for", 'Choosing the next lesson and showing your tutor what was practised at home.', 'lime'],
            ['What we never do', "No ads. We don't sell data, make public profiles or message your kids.", 'coral'],
            ['Your choices', "Download or delete your family's data, or leave, at any time. You can change your mind about photos in the tutor settings.", 'sun'],
          ].map(([t, d, c]) => (
            <div className={`csec c-${c}`} key={t}>
              <b>{t}</b>
              <span>{d}</span>
            </div>
          ))}
        </div>
        <p className="small">Questions? Ask your tutor. Your information is looked after under South Africa&#39;s POPIA law.</p>
        <ConsentAgree
          onAgree={(photos) => {
            store.consent(fid);
            if (!photos) store.data.learners.filter((l) => l.familyId === fid).forEach((l) => store.updateLearner(l.id, { photoProof: false }));
            go('who');
          }}
        />
      </section>
    );
  } else if (screen === 'who') {
    body = (
      <section className="screen">
        <div>
          {famName && <p className="lead">{famName}</p>}
          <h1 className="hero">Who's learning today?</h1>
          <p className="lead">Tap your picture.</p>
        </div>
        <div className="who">
          {kids.length === 0 && (
            <div className="empty">
              No learners yet. Tap <b>Tutor</b> to add the children who use this device.
            </div>
          )}
          {kids.map((l) => (
            <button key={l.id} className="kid" onClick={() => setModal({ kind: 'mode', learner: l })}>
              {store.unseenFor(l.id).length > 0 && <span className="newbadge">New homework</span>}
              <Buddy id={l.buddy} size={84} />
              <b>{l.name}</b>
              <span>
                Grade {l.grade} · {l.stars} stars
              </span>
            </button>
          ))}
        </div>
        <div className="row start">
          <button className="btn plain sm" onClick={() => go('pin')}>
            <UiIcon name="Lock" size={20} /> Tutor
          </button>
          {data.deviceFamily && (
            <button
              className="btn plain sm"
              onClick={() => {
                store.unlinkDevice();
                setCode('');
                go('join');
              }}
            >
              Change family code
            </button>
          )}
        </div>
      </section>
    );
  } else if (screen === 'home' && learner && session) {
    const done = new Set(session.quests.map((x) => x.q));
    const booksDone = session.book.filter((b) => b.done).length;
    body = (
      <section className="screen">
        <div className="hello">
          <h1>Hi {learner.name}!</h1>
          <span className="modechip">{session.mode === 'independent' ? 'On my own' : 'With my tutor'}</span>
        </div>
        {todoCount > 0 && (
          <button className="todobanner" onClick={() => go('homework')}>
            <UiIcon name="Book" size={26} />
            <span className="grow">
              <b>{todoCount} homework step{todoCount > 1 ? 's' : ''} to do</b>
              <small>Tap to see them</small>
            </span>
            <span className="go">Go</span>
          </button>
        )}
        <div className="tabs" role="tablist">
          <button role="tab" aria-selected={tab === 'en'} onClick={() => setTab('en')}>
            English
          </button>
          <button role="tab" aria-selected={tab === 'ma'} onClick={() => setTab('ma')}>
            Maths
          </button>
        </div>
        <div className="grid">
          {QUESTS[tab].map((q) => (
            <div key={q.id} className="tilewrap">
              <button className={`tile ${q.cls}`} onClick={() => go(q.id)}>
                {done.has(q.id) && (
                  <span className="done-badge" aria-label="Done today">
                    <Icon name="check" size={18} />
                  </span>
                )}
                <HeroIcon name={q.icon} size={44} />
                <span>
                  <h2>{q.name}</h2>
                  <div className="ar ar-help" lang="ar">
                    {q.ar}
                  </div>
                  <div className="sub">{q.sub}</div>
                </span>
              </button>
              <button className="tilehear" aria-label={`Hear: ${q.name}`} onClick={() => speak(q.name)}>
                <UiIcon name="Hear it" size={24} />
              </button>
            </div>
          ))}
        </div>
      </section>
    );
  } else if (screen === 'homework' && learner && session) {
    const list = store.homeworkFor(learner.id);
    body = (
      <section className="screen narrow">
        <h1 className="hero">My homework</h1>
        {list.length ? (
          <HomeworkPanel learner={learner} onOpen={openHomework} speak={speak} limit={10} />
        ) : (
          <div className="card empty">
            <b>No homework right now.</b>
            <span>Go and play an activity!</span>
            <button className="btn" onClick={() => go('home')}>
              Play
            </button>
          </div>
        )}
      </section>
    );
  } else if (screen === 'stickers' && learner && session) {
    body = <StickerBook learner={learner} speak={speak} />;
  } else if (screen === 'me' && learner && session) {
    body = (
      <MeTab
        learner={learner}
        autoRead={autoRead}
        onToggleRead={() => {
          store.setPref(learner.id, 'autoRead', autoRead ? 0 : 1);
          if (!autoRead) speak('I will read to you.');
        }}
        onSend={sendProgress}
        onSwitch={finish}
        hasHomework={store.homeworkFor(learner.id).length > 0}
      />
    );
  } else if (screen === 'pin') {
    body = (
      <section className="screen narrow">
        <TutorPin toast={toast} onUnlock={() => go('tutor')} />
      </section>
    );
  } else if (screen === 'tutor') {
    body = (
      <section className="screen tutorscreen">
        <TutorDashboard
          toast={toast}
          onChangePin={() => {
            store.setPin('');
            go('pin');
          }}
        />
      </section>
    );
  } else if (screen === 'hwtask' && hw && api) {
    const t = hw.task;
    body = (
      <section className="screen narrow" key={t.id}>
        <div className="hwtitle">
          <small>{hw.hw.title}</small>
          <b>{taskLabel(t)}</b>
        </div>
        {t.kind === 'spell' ? (
          <SpellingPractice
            words={t.words ?? []}
            opts={t.opts}
            onDone={(results) => {
              markHwDone(results);
              go('home');
            }}
          />
        ) : (
          <FormationPractice
            text={t.text ?? ''}
            onDone={() => {
              markHwDone();
              setTimeout(() => go('home'), 900);
            }}
          />
        )}
      </section>
    );
  } else if (quest && api) {
    const map: Record<QuestId, ReactNode> = {
      sight: <SightWords />,
      cards: <WordCards />,
      guess: <WhatsThis />,
      hunt: <WordHunt />,
      match: <MatchIt />,
      form: <Formation />,
      letters: <Letters />,
      magic: <MagicE />,
      sounds: <Sounds />,
      sentence: <SentenceBuilder />,
      skip: <SkipCounting />,
      times: <Sums kind="times" />,
      addsub: <Sums kind="addsub" />,
      clock: <Clock />,
    };
    body = (
      <section className="screen narrow" key={screen}>
        {map[quest.id]}
      </section>
    );
  }

  return (
    <QuestContext.Provider value={api}>
      <div className={`app shell${entry === 'tutor' ? ' wide' : ''}`}>
        <header className="top">
          {screen === 'tutor' && entry === 'tutor' && onExit ? (
            <button className="btn plain sm" onClick={onExit}>
              Log out
            </button>
          ) : (
            screen !== 'who' &&
            !TAB_SCREENS.includes(screen) &&
            screen !== 'join' &&
            screen !== 'consent' && (
              <button className="iconbtn" aria-label="Back" onClick={() => go(learner && session ? 'home' : 'who')}>
                <Icon name="back" size={22} />
              </button>
            )
          )}
          {quest || screen === 'hwtask' || inTutor ? (
            <div className="brand">{title}</div>
          ) : (
            <div className="brand logo" aria-label="Spell and Sum">
              <span className="amp">&amp;</span>
            </div>
          )}
          {learner && !inTutor && (
            <>
              <button className="bell" onClick={() => go('homework')} aria-label={todoCount ? `${todoCount} homework steps` : 'Homework'}>
                <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                  <path d="M6 9a6 6 0 0 1 12 0c0 6 2.5 7.5 2.5 7.5h-17S6 15 6 9z" />
                  <path d="M10 20a2 2 0 0 0 4 0" />
                </svg>
                {todoCount > 0 && <b className="dot">{todoCount}</b>}
              </button>
              <div className="pill" key={starPop} data-pop={starPop > 0}>
                <StarIcon /> {learner.stars}
              </div>
              <button className="me" onClick={() => go('me')} aria-label={`${learner.name}: my page`}>
                <Buddy id={learner.buddy} className="b" />
              </button>
            </>
          )}
        </header>
        <main className="content" ref={contentRef}>
          {body}
        </main>
        {bubble && (quest || screen === 'hwtask') && learner && (
          <div className="say">
            <Buddy id={learner.buddy} size={58} />
            <div className="bubble" aria-live="polite">
              <button className="bubblehear" aria-label="Read it to me" onClick={() => speak(bubble.raw ?? bubble.en)}>
                <UiIcon name="Hear it" size={24} />
              </button>
              {bubble.en}
              {bubble.ar && (
                <span className="ar ar-help" lang="ar">
                  {bubble.ar}
                </span>
              )}
            </div>
          </div>
        )}
        {tabScreen && <TabBar tab={screen as Tab} onTab={(t) => go(t)} todo={todoCount} />}
      </div>

      {newSticker !== null && STICKERS[newSticker] && (
        <div className="modal" onClick={() => setNewSticker(null)}>
          <div className="sheet" role="dialog" aria-label="New sticker">
            <div className="bigsticker">{STICKERS[newSticker]!.emoji}</div>
            <h3>New sticker!</h3>
            <div className="task">{STICKERS[newSticker]!.name}</div>
            <div className="row">
              <button
                className="btn sun"
                onClick={() => {
                  setNewSticker(null);
                  if (learner && session) go('stickers');
                }}
              >
                Put it in my book
              </button>
              <button className="btn plain sm" onClick={() => setNewSticker(null)}>
                Keep playing
              </button>
            </div>
          </div>
        </div>
      )}

      {modal?.kind === 'mode' && (
        <div className="modal" onClick={(e) => e.target === e.currentTarget && setModal(null)}>
          <div className="sheet light compact" role="dialog" aria-label="Who is with you?">
            <Buddy id={modal.learner.buddy} size={56} />
            <h3>Hi {modal.learner.name}!</h3>
            <p className="small">Who is with you right now?</p>
            <div className="row">
              <button className="btn lime" onClick={() => startWith(modal.learner, 'with_tutor')}>
                With my tutor
              </button>
              <button className="btn" onClick={() => startWith(modal.learner, 'independent')}>
                On my own
              </button>
            </div>
          </div>
        </div>
      )}
      {modal?.kind === 'book' && learner && session && (
        <div className="modal">
          <div className="sheet" role="dialog" aria-label="Book time">
            <Buddy id={learner.buddy} size={84} />
            <h3>Book time!</h3>
            <div className="task">{modal.prompt}</div>
            <button className="btn plain sm" onClick={() => speak(`Book time! ${modal.prompt}`)}>
              <UiIcon name="Hear it" size={22} /> Read it to me
            </button>
            <div className="ar ar-help" lang="ar">
              اكتب في دفترك
            </div>
            {api && api.proof !== 'off' ? (
              <PhotoCapture
                label={modal.quest}
                prompt={modal.prompt}
                onSaved={(photoId) => {
                  const idx = modal.index;
                  store.touch(session.id, (s) => {
                    if (s.book[idx]) {
                      s.book[idx].done = Date.now();
                      s.book[idx].photoId = photoId;
                    }
                  });
                  const after = modal.after;
                  setModal(null);
                  after?.();
                }}
              />
            ) : (
              <div className="row">
                <button
                  className="btn sun"
                  onClick={() => {
                    const idx = modal.index;
                    store.touch(session.id, (s) => {
                      if (s.book[idx]) s.book[idx].done = Date.now();
                    });
                    award(2);
                    confetti();
                    const after = modal.after;
                    setModal(null);
                    after?.();
                  }}
                >
                  I did it
                </button>
                <button
                  className="btn plain sm"
                  onClick={() => {
                    const after = modal.after;
                    setModal(null);
                    after?.();
                  }}
                >
                  Later
                </button>
              </div>
            )}
          </div>
        </div>
      )}
      <div className={`toast${toastMsg ? ' show' : ''}`} role="status">
        {toastMsg}
      </div>
      <div className="confetti" aria-hidden="true">
        {bursts.flatMap((b) =>
          b.bits.map((x, k) => (
            <i
              key={`${b.id}-${k}`}
              style={{ left: `${x.left}vw`, background: x.c, animationDelay: `${x.delay}s`, ['--dx' as string]: `${x.dx}px`, ['--r' as string]: `${x.r}deg` }}
            />
          )),
        )}
      </div>
    </QuestContext.Provider>
  );
}

function ConsentAgree({ onAgree }: { onAgree: (photos: boolean) => void }) {
  const [ok, setOk] = useState(false);
  const [photos, setPhotos] = useState(true);
  const [sum] = useState(() => {
    const x = 12 + Math.floor(Math.random() * 8);
    const y = 6 + Math.floor(Math.random() * 4);
    return { x, y, ans: x * y };
  });
  const [typed, setTyped] = useState('');
  const gate = typed.trim() === String(sum.ans);
  return (
    <div className="agree">
      <div className="gate">
        <b>Grown-up check</b>
        <span>
          Please type the answer so we know a grown-up is here: {sum.x} × {sum.y} =
        </span>
        <input inputMode="numeric" value={typed} onChange={(e) => setTyped(e.target.value.replace(/\D/g, ''))} aria-label={`${sum.x} times ${sum.y}`} />
        {gate && <small className="gateok">Thank you</small>}
      </div>
      <label className="agreebox">
        <input type="checkbox" checked={ok} disabled={!gate} onChange={(e) => setOk(e.target.checked)} />
        <span>I&#39;m the parent or guardian. I agree that Spell &amp; Sum keeps my children&#39;s first names, grades, answers and progress, as described above.</span>
      </label>
      <label className="agreebox">
        <input type="checkbox" checked={photos} disabled={!gate} onChange={(e) => setPhotos(e.target.checked)} />
        <span>Photos of book work: my children may take photos of their homework in their book so the tutor can see them. Only the tutor sees them. (You can untick this.)</span>
      </label>
      <button className="btn lime big" disabled={!ok || !gate} onClick={() => onAgree(photos)}>
        Agree and continue
      </button>
    </div>
  );
}
