import { useState } from 'react';
import type { HelpLanguage } from '@wq/content';
import { summariseSession, type AttemptRecord } from '@wq/core';
import { BUDDIES, Buddy } from './components/art';
import { NumberPad, type PadKey } from './components/NumberPad';
import { STICKERS, stickersEarned } from '@wq/content';
import { usePhotoURL, deletePhotoBlob } from './services/photos';
import { store, today, uid, type BuddyId, type Family, type HwTask, type Learner, type PhotoMeta, type Session, type SpellStep, type TaskOpts, type Theme } from './services/store';
import { useSyncStatus } from './services/sync';
import { QUEST_NAMES, progressText, taskLabel } from './Homework';

function fmt(t: number) {
  const d = new Date(t);
  return `${d.toLocaleDateString(undefined, { weekday: 'short', day: 'numeric', month: 'short' })} ${d.toLocaleTimeString(undefined, { hour: '2-digit', minute: '2-digit' })}`;
}

export function summarise(s: Session) {
  const records: AttemptRecord[] = s.attempts.map((a) => ({
    itemId: `${a.skill}|${a.item}`,
    itemLabel: a.item,
    skillId: a.skill,
    correct: a.correct,
    verdict: a.verdict,
    hintsUsed: a.hints,
    durationMs: a.ms,
  }));
  const sum = summariseSession(records);
  const span = (s.end ?? s.start) - s.start;
  return {
    ...sum,
    pct: Math.round(sum.accuracy * 100),
    minutes: Math.max(Math.round(Math.max(span, sum.minutesActive * 60000) / 60000), s.attempts.length ? 1 : 0),
    bookDone: s.book.filter((b) => b.done).length,
    bookAll: s.book.length,
    quests: s.quests.length,
  };
}

function reportText(l: Learner, s: Session) {
  const m = summarise(s);
  const lines = [
    `${l.name} · ${fmt(s.start)} · ${s.mode === 'independent' ? 'on their own' : 'with tutor'}`,
    `${m.correct}/${m.attempts} correct (${m.pct}%), about ${m.minutes} min, ${m.quests} quests, book tasks ${m.bookDone}/${m.bookAll}`,
    ...m.bySkill.map((k) => `- ${k.skillId}: ${k.correct}/${k.attempts}`),
  ];
  if (m.notYet.length) lines.push(`Not yet: ${m.notYet.join(', ')}`);
  if (m.closeSpellings.length) lines.push(`Close spellings: ${m.closeSpellings.join(', ')}`);
  const tasks = s.book.map((b) => `${b.done ? '✓' : '○'} ${b.prompt}`);
  if (tasks.length) lines.push('Book tasks:', ...tasks);
  return lines.join('\n');
}

export function TutorPin({ onUnlock, toast }: { onUnlock: () => void; toast: (m: string) => void }) {
  const hasPin = !!store.data.pin;
  const [stage, setStage] = useState<'enter' | 'set1' | 'set2'>(hasPin ? 'enter' : 'set1');
  const [buf, setBuf] = useState('');
  const [first, setFirst] = useState('');

  function onKey(k: PadKey) {
    if (k === 'del') return setBuf((b) => b.slice(0, -1));
    if (k === 'go') return;
    const next = (buf + k).slice(0, 4);
    setBuf(next);
    if (next.length < 4) return;
    setTimeout(() => {
      setBuf('');
      if (stage === 'enter') {
        if (next === store.data.pin) onUnlock();
        else toast('Wrong PIN');
      } else if (stage === 'set1') {
        setFirst(next);
        setStage('set2');
      } else if (next === first) {
        store.setPin(next);
        toast('PIN saved');
        onUnlock();
      } else {
        toast("PINs didn't match. Try again.");
        setStage('set1');
      }
    }, 150);
  }

  return (
    <div className="card">
      <h2>{stage === 'enter' ? 'Tutor PIN' : 'Set a tutor PIN'}</h2>
      <p className="small">
        {stage === 'enter' ? 'Enter your 4-digit PIN.' : stage === 'set1' ? 'Choose 4 digits only you know.' : 'Type the same 4 digits again.'}
      </p>
      <div className="answer pinshow" aria-label={`${buf.length} of 4 digits`}>
        {'●'.repeat(buf.length)}
        {'○'.repeat(4 - buf.length)}
      </div>
      <NumberPad onKey={onKey} hideGo />
    </div>
  );
}

type Sec = 'homework' | 'progress' | 'photos' | 'children' | 'settings';
const SECTIONS: [Sec, string][] = [
  ['homework', 'Set homework'],
  ['progress', 'Progress'],
  ['photos', 'Book photos'],
  ['children', 'Children and families'],
  ['settings', 'Settings'],
];

export function TutorDashboard({ toast, onChangePin }: { toast: (m: string) => void; onChangePin: () => void }) {
  const d = store.data;
  const [name, setName] = useState('');
  const [grade, setGrade] = useState('R');
  const [help, setHelp] = useState<HelpLanguage | 'off'>('ar');
  const [buddy, setBuddy] = useState<BuddyId>('kami');
  const [open, setOpen] = useState<Record<string, boolean>>({});
  const [sec, setSec] = useState<Sec>('homework');
  const [editing, setEditing] = useState<string | null>(null);
  const [famName, setFamName] = useState('');
  const [famCode, setFamCode] = useState('');
  const [famId, setFamId] = useState(() => store.data.families[0]?.id ?? '');

  function add() {
    const n = name.trim();
    if (!n) return toast('Type a first name');
    store.addLearner({ name: n, grade, help, buddy, familyId: famId || undefined });
    setName('');
    toast(`${n} added`);
  }

  async function copy(l: Learner, s: Session) {
    try {
      await navigator.clipboard.writeText(reportText(l, s));
      toast('Report copied');
    } catch {
      toast("Couldn't copy on this device");
    }
  }

  return (
    <div className="tdash">
      <nav className="tnav" aria-label="Tutor sections">
        {SECTIONS.map(([id, label]) => (
          <button key={id} className={sec === id ? 'on' : ''} aria-current={sec === id ? 'page' : undefined} onClick={() => setSec(id)}>
            {label}
            {id === 'photos' && d.photos.length > 0 && <b className="count">{d.photos.length}</b>}
          </button>
        ))}
      </nav>
      <div className="tmain">
      {sec === 'homework' && <HomeworkBuilder toast={toast} />}
      {sec === 'progress' && <HomeworkProgress toast={toast} />}
      {sec === 'photos' && <PhotoGallery />}
      {sec === 'children' && (
      <div className="tgrid">
      <div className="panel">
        <h2>Families</h2>
        <p className="small">Each family gets one permanent code that never changes, so devices keep working when we add syncing. Type it once on each of the family&#39;s devices, and those devices only show that family&#39;s children.</p>
        {d.families.map((f) => (
          <FamilyRow key={f.id} f={f} toast={toast} />
        ))}
        <div className="row start">
          <label className="field grow">
            New family name
            <input value={famName} placeholder="e.g. Daniels family" onChange={(e) => setFamName(e.target.value)} />
          </label>
          <label className="field">
            Code (optional)
            <input value={famCode} maxLength={12} placeholder="Keep the one they have" onChange={(e) => setFamCode(e.target.value.toUpperCase())} />
          </label>
          <button
            className="btn sm"
            onClick={() => {
              const n = famName.trim();
              if (!n) return toast('Type a family name');
              const f = store.addFamily(n, famCode);
              if ('error' in f) return toast(f.error);
              setFamId(f.id);
              setFamName('');
              setFamCode('');
              toast(`${n}: code ${f.code}`);
            }}
          >
            Add family
          </button>
        </div>
      </div>

      <div className="panel">
        <h2>Learners</h2>
        {!d.learners.length && <p className="small">No learners yet. Add one below.</p>}
        {d.learners.map((l) => {
          const sessions = d.sessions
            .filter((s) => s.learnerId === l.id && (s.attempts.length || s.book.length))
            .sort((a, b) => b.start - a.start);
          const shown = open[l.id] ? sessions : sessions.slice(0, 3);
          return (
            <div className="panel inner" key={l.id}>
              <div className="lrow">
                <Buddy id={l.buddy} size={52} />
                <div style={{ flex: 1 }}>
                  <b className="lname">{l.name}</b>
                  <button className="btn plain sm" onClick={() => setEditing(editing === l.id ? null : l.id)}>
                    {editing === l.id ? 'Close' : 'Edit'}
                  </button>
                  <div className="small">
                    Grade {l.grade} · {l.stars} stars · {stickersEarned(l.stars)}/{STICKERS.length} stickers · {sessions.length} sessions
                  </div>
                  <button
                    className="chip"
                    aria-pressed={l.photoProof !== false}
                    onClick={() => store.updateLearner(l.id, { photoProof: l.photoProof === false })}
                    title="When on, book work needs a photo before it counts"
                  >
                    Photo proof of book work: {l.photoProof !== false ? 'on' : 'off'}
                  </button>
                </div>
                <label className="field compact">
                  Help
                  <select value={l.help} onChange={(e) => store.updateLearner(l.id, { help: e.target.value as Learner['help'] })}>
                    <option value="ar">Arabic</option>
                    <option value="af">Afrikaans</option>
                    <option value="off">Off</option>
                  </select>
                </label>
              </div>
              {editing === l.id && <LearnerEditor l={l} toast={toast} onDone={() => setEditing(null)} />}
              {!sessions.length && <p className="small">No sessions yet.</p>}
              {shown.map((s) => {
                const m = summarise(s);
                return (
                  <div className="sess" key={s.id}>
                    <div className="meta">
                      <span className={`tag ${s.mode === 'independent' ? 'ind' : 'tut'}`}>{s.mode === 'independent' ? 'On their own' : 'With tutor'}</span>
                      <span className="tag">{fmt(s.start)}</span>
                    </div>
                    <div className="kv">
                      <div><b>{m.correct}/{m.attempts}</b><span>correct</span></div>
                      <div><b>{m.pct}%</b><span>accuracy</span></div>
                      <div><b>{m.minutes}</b><span>minutes</span></div>
                      <div><b>{m.bookDone}/{m.bookAll}</b><span>book tasks</span></div>
                    </div>
                    {m.bySkill.length > 0 && <div className="small">{m.bySkill.map((k) => `${k.skillId}: ${k.correct}/${k.attempts}`).join(' · ')}</div>}
                    {m.notYet.length > 0 && <div className="small"><b>Not yet:</b> {m.notYet.join(', ')}</div>}
                    {m.closeSpellings.length > 0 && <div className="small"><b>Close spellings:</b> {m.closeSpellings.join(', ')}</div>}
                    {s.book.length > 0 && (
                      <div className="small">
                        <b>Book:</b> {s.book.map((b) => `${b.done ? '✓' : '○'} ${b.prompt}`).join(' · ')}
                      </div>
                    )}
                    <div>
                      <button className="btn plain sm" onClick={() => copy(l, s)}>Copy report</button>
                    </div>
                  </div>
                );
              })}
              {sessions.length > 3 && !open[l.id] && (
                <button className="btn plain sm" onClick={() => setOpen((o) => ({ ...o, [l.id]: true }))}>
                  Show all {sessions.length} sessions
                </button>
              )}
            </div>
          );
        })}
      </div>

      <div className="panel">
        <h2>Add a learner</h2>
        <label className="field">
          First name
          <input value={name} maxLength={20} onChange={(e) => setName(e.target.value)} />
        </label>
        <label className="field">
          Family
          <select value={famId} onChange={(e) => setFamId(e.target.value)}>
            <option value="">No family (shows on every device)</option>
            {d.families.map((f) => (
              <option key={f.id} value={f.id}>
                {f.name}
              </option>
            ))}
          </select>
        </label>
        <label className="field">
          Grade
          <select value={grade} onChange={(e) => setGrade(e.target.value)}>
            {['R', '1', '2', '3', '4', '5', '6', '7'].map((g) => <option key={g}>{g}</option>)}
            <option value="adult">Adult</option>
          </select>
        </label>
        <label className="field">
          Home-language help (translations and read-aloud)
          <select value={help} onChange={(e) => setHelp(e.target.value as HelpLanguage | 'off')}>
            <option value="ar">Arabic</option>
            <option value="af">Afrikaans</option>
            <option value="off">Off</option>
          </select>
        </label>
        <div className="field">
          Buddy
          <div className="chips">
            {(Object.keys(BUDDIES) as BuddyId[]).map((k) => (
              <button key={k} className="chip buddychip" aria-pressed={k === buddy} onClick={() => setBuddy(k)}>
                <Buddy id={k} size={28} /> {BUDDIES[k].name}
              </button>
            ))}
          </div>
        </div>
        <button className="btn" onClick={add}>Add learner</button>
      </div>

      </div>
      )}
      {sec === 'settings' && (
      <div className="panel narrowpanel">
        <h2>Settings</h2>
        <SyncLine />
        <label className="field">
          Theme
          <select value={d.theme} onChange={(e) => store.setTheme(e.target.value as Theme)}>
            <option value="auto">Match device</option>
            <option value="light">Light</option>
            <option value="dark">Dark</option>
          </select>
        </label>
        <button className="btn plain sm" onClick={onChangePin}>Change PIN</button>
        <p className="small">
          Progress is saved on this device. Install Spell &amp; Sum on each iPad (Share → Add to Home Screen) and always open it from the icon.
        </p>
      </div>
      )}
      </div>
    </div>
  );
}

function SyncLine() {
  const st = useSyncStatus();
  return (
    <p className={st.state === 'error' ? 'small warn' : 'small'} role="status">
      Cloud sync: <b>{st.state === 'ok' ? 'working' : st.state === 'error' ? 'problem' : 'starting'}</b> · {st.msg}
    </p>
  );
}

function Confirm({ label, onYes }: { label: string; onYes: () => void }) {
  const [ask, setAsk] = useState(false);
  return ask ? (
    <span className="confirm">
      <button className="btn sm danger" onClick={onYes}>Yes, {label.toLowerCase()}</button>
      <button className="btn plain sm" onClick={() => setAsk(false)}>Cancel</button>
    </span>
  ) : (
    <button className="btn plain sm" onClick={() => setAsk(true)}>{label}</button>
  );
}

function FamilyRow({ f, toast }: { f: Family; toast: (m: string) => void }) {
  const d = store.data;
  const [edit, setEdit] = useState(false);
  const [name, setName] = useState(f.name);
  const [code, setCode] = useState(f.code);
  const kids = d.learners.filter((l) => l.familyId === f.id);
  async function join() {
    const t = store.exportFamily(f.id);
    if (!t) return;
    const base = (import.meta.env.VITE_MOBILE_URL ? new URL(import.meta.env.VITE_MOBILE_URL as string, location.href).href : `${location.origin}${location.pathname.replace(/[^/]*$/, '')}app/`).replace(/#.*$/, '');
    const url = `${base}#join=${t}`;
    try {
      if (navigator.share) await navigator.share({ title: 'Spell & Sum', text: `Join ${f.name} on Spell & Sum`, url });
      else {
        await navigator.clipboard.writeText(url);
        toast('Join link copied. Send it on WhatsApp.');
      }
    } catch {
      /* cancelled */
    }
  }
  return (
    <div className="panel inner">
      <div className="famrow">
        <b>{f.name}</b>
        <span className="famcode">{f.code}</span>
        <span className="small">{kids.map((l) => l.name).join(', ') || 'No children yet'}</span>
      </div>
      <div className="row start">
        <button className="btn sm lime" onClick={join}>Send join link</button>
        <button className="btn plain sm" onClick={() => setEdit(!edit)}>{edit ? 'Close' : 'Edit family'}</button>
      </div>
      {edit && (
        <div className="editbox">
          <label className="field">
            Family name
            <input value={name} onChange={(e) => setName(e.target.value)} />
          </label>
          <label className="field">
            Family code
            <input value={code} maxLength={12} onChange={(e) => setCode(e.target.value.toUpperCase())} />
          </label>
          {code !== f.code && <p className="small warn">Changing the code means devices that already joined must use the new one or a new join link.</p>}
          <div className="row start">
            <button
              className="btn sm"
              onClick={() => {
                const err = store.updateFamily(f.id, { name, ...(code !== f.code ? { code } : {}) });
                if (err) return toast(err.error);
                toast('Family saved');
                setEdit(false);
              }}
            >
              Save family
            </button>
            <Confirm label="Delete family" onYes={() => { store.removeFamily(f.id); toast('Family deleted. The children are kept.'); }} />
          </div>
        </div>
      )}
    </div>
  );
}

function LearnerEditor({ l, toast, onDone }: { l: Learner; toast: (m: string) => void; onDone: () => void }) {
  const d = store.data;
  const [name, setName] = useState(l.name);
  const [grade, setGrade] = useState(l.grade);
  const [buddy, setBuddy] = useState<BuddyId>(l.buddy);
  const [fam, setFam] = useState(l.familyId ?? '');
  return (
    <div className="editbox">
      <div className="twocol">
        <label className="field">
          First name
          <input value={name} maxLength={20} onChange={(e) => setName(e.target.value)} />
        </label>
        <label className="field">
          Grade
          <select value={grade} onChange={(e) => setGrade(e.target.value)}>
            {['R', '1', '2', '3', '4', '5', '6', '7'].map((g) => <option key={g}>{g}</option>)}
            <option value="adult">Adult</option>
          </select>
        </label>
        <label className="field">
          Family
          <select value={fam} onChange={(e) => setFam(e.target.value)}>
            <option value="">No family</option>
            {d.families.map((f) => <option key={f.id} value={f.id}>{f.name}</option>)}
          </select>
        </label>
      </div>
      <div className="field">
        Buddy
        <div className="chips">
          {(Object.keys(BUDDIES) as BuddyId[]).map((k) => (
            <button key={k} className="chip buddychip" aria-pressed={k === buddy} onClick={() => setBuddy(k)}>
              <Buddy id={k} size={28} /> {BUDDIES[k].name}
            </button>
          ))}
        </div>
      </div>
      <div className="row start">
        <button
          className="btn sm"
          onClick={() => {
            if (!name.trim()) return toast('Type a first name');
            store.updateLearner(l.id, { name: name.trim(), grade, buddy, familyId: fam || undefined });
            toast('Saved');
            onDone();
          }}
        >
          Save changes
        </button>
        <Confirm label="Remove child" onYes={() => { store.removeLearner(l.id); toast(`${l.name} removed`); }} />
      </div>
    </div>
  );
}

function addDays(day: string, n: number) {
  const [y, m, d] = day.split('-').map(Number);
  const dt = new Date(y!, m! - 1, d! + n);
  return `${dt.getFullYear()}-${String(dt.getMonth() + 1).padStart(2, '0')}-${String(dt.getDate()).padStart(2, '0')}`;
}

const QUEST_OPTIONS = Object.entries(QUEST_NAMES);

/** Quick homework: pick children, add steps, choose how many days. */
function HomeworkBuilder({ toast }: { toast: (m: string) => void }) {
  const d = store.data;
  const [who, setWho] = useState<string[]>([]);
  const [title, setTitle] = useState("Today's homework");
  const [note, setNote] = useState('');
  const [words, setWords] = useState('');
  const [shape, setShape] = useState('');
  const [quest, setQuest] = useState('sight');
  const [tasks, setTasks] = useState<HwTask[]>([]);
  const [start, setStart] = useState(today());
  const [days, setDays] = useState(1);

  function addSpelling(alsoShapes: boolean) {
    const list = words
      .split(/[\n,;]+/)
      .map((w) => w.trim())
      .filter(Boolean);
    if (!list.length) return toast('Type some spelling words');
    const next: HwTask[] = [{ id: uid(), kind: 'spell', words: list }];
    if (alsoShapes) next.push({ id: uid(), kind: 'form', text: list.join(' ') });
    setTasks((t) => [...t, ...next]);
    setWords('');
  }

  function save() {
    if (!who.length) return toast('Pick at least one child');
    if (!tasks.length) return toast('Add at least one step');
    for (let i = 0; i < days; i++) {
      store.addHomework({
        title: days > 1 ? `${title} · day ${i + 1} of ${days}` : title,
        note,
        learnerIds: who,
        day: addDays(start, i),
        tasks: tasks.map((t) => ({ ...t, id: uid() })),
      });
    }
    const names = d.learners.filter((l) => who.includes(l.id)).map((l) => l.name).join(', ');
    toast(`Homework set for ${names}. They'll see "New homework" when they open the app.`);
    setTasks([]);
    setNote('');
  }

  const names = d.learners.filter((l) => who.includes(l.id)).map((l) => l.name);
  const move = (id: string, by: number) =>
    setTasks((t) => {
      const i = t.findIndex((x) => x.id === id);
      const j = i + by;
      if (i < 0 || j < 0 || j >= t.length) return t;
      const c = [...t];
      [c[i], c[j]] = [c[j]!, c[i]!];
      return c;
    });

  return (
    <div className="hwgrid">
      <div className="hwleft">
        <div className="panel">
          <h2>
            <span className="stepno">1</span> Who is it for?
          </h2>
          <div className="chips">
            {d.learners.map((l) => (
              <button key={l.id} className="chip big" aria-pressed={who.includes(l.id)} onClick={() => setWho((w) => (w.includes(l.id) ? w.filter((x) => x !== l.id) : [...w, l.id]))}>
                {l.name}
              </button>
            ))}
            {d.learners.length > 1 && (
              <button className="chip big" onClick={() => setWho(who.length === d.learners.length ? [] : d.learners.map((l) => l.id))}>
                {who.length === d.learners.length ? 'Clear' : 'Everyone'}
              </button>
            )}
            {!d.learners.length && <span className="small">Add a child first (Children and families).</span>}
          </div>
          <div className="twocol">
            <label className="field">
              Title
              <input value={title} onChange={(e) => setTitle(e.target.value)} />
            </label>
            <label className="field">
              Note for the child (read aloud to them)
              <input value={note} placeholder="e.g. Have a lovely holiday! A little every day." onChange={(e) => setNote(e.target.value)} />
            </label>
          </div>
        </div>

        <div className="panel">
          <h2>
            <span className="stepno">2</span> What should they do?
          </h2>
          <div className="addgrid">
            <div className="addstep">
              <h3>Spelling words</h3>
              <p className="small">Look, say, cover and write, check, type it.</p>
              <textarea rows={3} value={words} placeholder="said, they, because, friend" onChange={(e) => setWords(e.target.value)} aria-label="Spelling words" />
              <div className="row start">
                <button className="btn sm" onClick={() => addSpelling(false)}>Add spelling</button>
                <button className="btn sm plain" onClick={() => addSpelling(true)}>+ letter shapes</button>
              </div>
            </div>
            <div className="addstep">
              <h3>Letter and number shapes</h3>
              <p className="small">Drawn on the cat lines, then copied into their book.</p>
              <input value={shape} placeholder="a b d, or 123, or friend" onChange={(e) => setShape(e.target.value)} aria-label="Letters, numbers or a word" />
              <div className="row start">
                <button
                  className="btn sm"
                  onClick={() => {
                    if (!shape.trim()) return toast('Type letters, numbers or a word');
                    setTasks((t) => [...t, { id: uid(), kind: 'form', text: shape.trim() }]);
                    setShape('');
                  }}
                >
                  Add shapes
                </button>
              </div>
            </div>
            <div className="addstep">
              <h3>An activity from the app</h3>
              <p className="small">Magic E, sounds, sentences, clocks and more.</p>
              <select value={quest} onChange={(e) => setQuest(e.target.value)} aria-label="Activity">
                {QUEST_OPTIONS.map(([id, q]) => (
                  <option key={id} value={id}>
                    {q.name}
                  </option>
                ))}
              </select>
              <div className="row start">
                <button className="btn sm" onClick={() => setTasks((t) => [...t, { id: uid(), kind: 'quest', quest }])}>
                  Add activity
                </button>
              </div>
            </div>
          </div>
        </div>

        <div className="panel">
          <h2>
            <span className="stepno">3</span> Their steps {tasks.length > 0 && <span className="count">{tasks.length}</span>}
          </h2>
          {tasks.length === 0 ? (
            <p className="small">Nothing yet. Add spelling, shapes or an activity above and it appears here, where you can set it up for each child.</p>
          ) : (
            <ol className="steplist">
              {tasks.map((t, i) => (
                <li key={t.id} className="stepitem">
                  <div className="lrow">
                    <span className="stepno sm">{i + 1}</span>
                    <b className="grow">{taskLabel(t)}</b>
                    <button className="btn plain sm" onClick={() => move(t.id, -1)} disabled={i === 0} aria-label="Move up">
                      ↑
                    </button>
                    <button className="btn plain sm" onClick={() => move(t.id, 1)} disabled={i === tasks.length - 1} aria-label="Move down">
                      ↓
                    </button>
                    <button className="btn plain sm" onClick={() => setTasks((x) => x.filter((y) => y.id !== t.id))}>
                      Remove
                    </button>
                  </div>
                  <StepOptions task={t} who={who} onChange={(opts) => setTasks((x) => x.map((y) => (y.id === t.id ? { ...y, opts } : y)))} />
                </li>
              ))}
            </ol>
          )}
        </div>
      </div>

      <aside className="hwright">
        <div className="panel sendbox">
          <h2>
            <span className="stepno">4</span> Send it
          </h2>
          <div className="twocol">
            <label className="field">
              Starts
              <input type="date" value={start} onChange={(e) => setStart(e.target.value || today())} />
            </label>
            <label className="field">
              Repeat
              <select value={days} onChange={(e) => setDays(+e.target.value)}>
                <option value={1}>Just once</option>
                <option value={3}>Every day for 3 days</option>
                <option value={5}>Every day for 5 days</option>
                <option value={7}>Every day for a week</option>
                <option value={14}>Every day for 2 weeks</option>
              </select>
            </label>
          </div>
          <p className="small">
            For: <b>{names.length ? names.join(', ') : 'nobody yet'}</b> · {tasks.length} step{tasks.length === 1 ? '' : 's'}
            {days > 1 ? ` · ${days} days` : ''}
          </p>
          <button className="btn lime big" onClick={save} disabled={!who.length || !tasks.length}>
            Send homework
          </button>
        </div>
        <div className="panel previewbox">
          <h3>What they will see</h3>
          <div className="phonecard">
            <div className="pc-title">{title || 'Homework'}</div>
            {note && <div className="pc-note">{note}</div>}
            {tasks.length === 0 && <div className="small">Your steps show up here.</div>}
            {tasks.map((t, i) => {
              const o = t.opts ?? {};
              const book = t.kind !== 'quest' || ['sentence', 'magic', 'sounds', 'letters'].includes(t.quest ?? '');
              const photo = !book ? 'off' : (o.photo ?? (t.kind === 'spell' ? 'end' : 'each'));
              return (
                <div className="pc-step" key={t.id}>
                  <div>
                    <small>Step {i + 1}</small>
                    <b>{taskLabel(t)}</b>
                    <span className="pc-tags">
                      {photo !== 'off' && <i>Photo{photo === 'end' ? ' at end' : ''}</i>}
                      {o.read === false && <i>No read-aloud</i>}
                      {o.forIds && <i>{o.forIds.length} child{o.forIds.length > 1 ? 'ren' : ''}</i>}
                    </span>
                  </div>
                  <span className="pc-start">Start</span>
                </div>
              );
            })}
          </div>
        </div>
      </aside>
    </div>
  );
}

function HomeworkProgress({ toast }: { toast: (m: string) => void }) {
  const d = store.data;
  const t0 = today();
  const list = [...d.homework].sort((a, b) => (a.day < b.day ? 1 : -1));
  async function copy(l: Learner) {
    try {
      await navigator.clipboard.writeText(progressText(l));
      toast('Progress copied');
    } catch {
      toast("Couldn't copy on this device");
    }
  }
  return (
    <div className="progwrap">
    <div className="kidcards">
      {d.learners.map((l) => {
        const open = store.homeworkFor(l.id).reduce((n, h) => n + store.tasksFor(h, l.id).filter((t) => !store.progressOf(h.id, l.id).tasks[t.id]?.done).length, 0);
        return (
          <div className="kidcard" key={l.id}>
            <Buddy id={l.buddy} size={48} />
            <div>
              <b>{l.name}</b>
              <div className="small">
                {l.stars} stars · {stickersEarned(l.stars)} stickers
              </div>
              <div className="small">
                {open} step{open === 1 ? '' : 's'} to do · {store.photosFor(l.id).length} photos
              </div>
            </div>
          </div>
        );
      })}
    </div>
    <div className="panel">
      <h2>Homework progress</h2>
      {!list.length && <p className="small">No homework set yet. When you send some, you will see here who has opened it and what is done.</p>}
      {list.slice(0, 8).map((h) => (
        <div className="panel inner" key={h.id}>
          <div className="lrow">
            <div style={{ flex: 1 }}>
              <b>{h.title}</b>
              <div className="small">
                {h.day === t0 ? 'Today' : h.day > t0 ? `Shows on ${h.day}` : h.day} · {h.tasks.length} steps
              </div>
            </div>
            <button className="btn plain sm" onClick={() => store.removeHomework(h.id)}>
              Delete
            </button>
          </div>
          {h.learnerIds.map((id) => {
            const l = store.learner(id);
            if (!l) return null;
            const p = store.progressOf(h.id, id);
            const mine = store.tasksFor(h, l.id);
            const done = mine.filter((t) => p.tasks[t.id]?.done).length;
            const missed = mine.flatMap((t) => (p.tasks[t.id]?.results ?? []).filter((r) => !r.ok).map((r) => r.word));
            const photoN = store.data.photos.filter((x) => x.hwId === h.id && x.learnerId === l.id).length;
            return (
              <div className="sess" key={id}>
                <div className="meta">
                  <b>{l.name}</b>
                  <span className={`tag ${done === mine.length ? 'tut' : ''}`}>
                    {done}/{mine.length} done
                  </span>
                  <span className="tag">{photoN} photo{photoN === 1 ? '' : 's'}</span>
                  <span className="tag">{p.seen ? 'Opened' : 'Not opened yet'}</span>
                </div>
                <div className="small">{mine.map((t) => `${p.tasks[t.id]?.done ? '✓' : '○'} ${taskLabel(t)}`).join(' · ')}</div>
                {missed.length > 0 && (
                  <div className="small">
                    <b>Practise again:</b> {missed.join(', ')}
                  </div>
                )}
                <div>
                  <button className="btn plain sm" onClick={() => copy(l)}>
                    Copy {l.name}&#39;s progress
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      ))}
    </div>
    </div>
  );
}


const SPELL_STEPS: [SpellStep, string][] = [
  ['look', 'Look'],
  ['say', 'Say'],
  ['write', 'Cover and write'],
  ['check', 'Check'],
  ['type', 'Type it'],
];

/** Switches for one homework step: which parts to show, photo proof, read-aloud, and who it is for. */
function StepOptions({ task, who, onChange }: { task: HwTask; who: string[]; onChange: (o: TaskOpts) => void }) {
  const o = task.opts ?? {};
  const set = (patch: Partial<TaskOpts>) => onChange({ ...o, ...patch });
  const steps = o.steps ?? SPELL_STEPS.map((x) => x[0]);
  const bookWork = task.kind !== 'quest' || ['form', 'sentence', 'magic', 'sounds', 'letters'].includes(task.quest ?? '');
  return (
    <div className="stepopts">
      {task.kind === 'spell' && (
        <div className="field">
          Steps to include
          <div className="chips">
            {SPELL_STEPS.map(([id, name]) => (
              <button
                key={id}
                className="chip"
                aria-pressed={steps.includes(id)}
                onClick={() => {
                  const next = steps.includes(id) ? steps.filter((x) => x !== id) : SPELL_STEPS.map((x) => x[0]).filter((x) => x === id || steps.includes(x));
                  if (next.length) set({ steps: next });
                }}
              >
                {name}
              </button>
            ))}
          </div>
        </div>
      )}
      {bookWork && (
        <label className="field compact">
          Photo of their book work
          <select value={o.photo ?? (task.kind === 'spell' ? 'end' : 'each')} onChange={(e) => set({ photo: e.target.value as TaskOpts['photo'] })}>
            {task.kind === 'spell' && <option value="end">One photo at the end</option>}
            <option value="each">{task.kind === 'spell' ? 'A photo after every word' : 'Required'}</option>
            <option value="off">Not needed</option>
          </select>
        </label>
      )}
      <button className="chip" aria-pressed={o.read !== false} onClick={() => set({ read: o.read === false ? true : false })}>
        Read aloud: {o.read !== false ? 'on' : 'off'}
      </button>
      {who.length > 1 && (
        <div className="field">
          This step is for
          <div className="chips">
            {who.map((id) => {
              const l = store.learner(id);
              const ids = o.forIds ?? who;
              return (
                <button
                  key={id}
                  className="chip"
                  aria-pressed={ids.includes(id)}
                  onClick={() => {
                    const next = ids.includes(id) ? ids.filter((x) => x !== id) : [...ids, id];
                    if (next.length) set({ forIds: next.length === who.length ? undefined : next });
                  }}
                >
                  {l?.name}
                </button>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}

/** Photos of book work. They live on this device until Firebase is added. */
function PhotoGallery() {
  const d = store.data;
  const [who, setWho] = useState<string>('all');
  const [open, setOpen] = useState<PhotoMeta | null>(null);
  const list = store.photosFor(who === 'all' ? undefined : who);
  if (!d.photos.length) {
    return (
      <div className="panel">
        <h2>Book photos</h2>
        <p className="small">When a child sends a photo of their writing it shows up here, so you can see how they form their letters.</p>
      </div>
    );
  }
  return (
    <div className="panel">
      <h2>Book photos</h2>
      <p className="small">Photos stay on this device until the online version is switched on.</p>
      <div className="chips">
        <button className="chip" aria-pressed={who === 'all'} onClick={() => setWho('all')}>
          Everyone
        </button>
        {d.learners.map((l) => (
          <button key={l.id} className="chip" aria-pressed={who === l.id} onClick={() => setWho(l.id)}>
            {l.name} ({store.photosFor(l.id).length})
          </button>
        ))}
      </div>
      <div className="photogrid">
        {list.map((p) => (
          <Thumb key={p.id} p={p} onOpen={() => setOpen(p)} />
        ))}
      </div>
      {open && <PhotoViewer p={d.photos.find((x) => x.id === open.id) ?? open} onClose={() => setOpen(null)} />}
    </div>
  );
}

function Thumb({ p, onOpen }: { p: PhotoMeta; onOpen: () => void }) {
  const url = usePhotoURL(p.id, p.path);
  const l = store.learner(p.learnerId);
  return (
    <button className="thumb" onClick={onOpen} aria-label={`${l?.name}: ${p.label}`}>
      {url ? <img src={url} alt="" /> : <span className="small">…</span>}
      <span className="cap">
        <b>{l?.name}</b> {p.label}
      </span>
      {p.review && <span className={`rv ${p.review}`}>{p.review === 'good' ? '✓ Good' : '↻ Again'}</span>}
    </button>
  );
}

function PhotoViewer({ p, onClose }: { p: PhotoMeta; onClose: () => void }) {
  const url = usePhotoURL(p.id, p.path);
  const l = store.learner(p.learnerId);
  const [note, setNote] = useState(p.note ?? '');
  return (
    <div className="modal" onClick={(e) => e.target === e.currentTarget && onClose()}>
      <div className="sheet viewer" role="dialog" aria-label="Photo">
        <b>
          {l?.name} · {p.label}
        </b>
        <div className="small">{fmt(p.t)}</div>
        {url && <img className="photobig" src={url} alt={`${l?.name}'s book page`} />}
        <input value={note} placeholder="Note for the child (optional)" onChange={(e) => setNote(e.target.value)} aria-label="Note" />
        <div className="row">
          <button
            className="btn lime"
            onClick={() => {
              store.reviewPhoto(p.id, 'good', note);
              onClose();
            }}
          >
            Looks good
          </button>
          <button
            className="btn coral"
            onClick={() => {
              store.reviewPhoto(p.id, 'again', note);
              onClose();
            }}
          >
            Do it again
          </button>
        </div>
        <div className="row">
          <button
            className="btn plain sm"
            onClick={() => {
              store.removePhoto(p.id);
              void deletePhotoBlob(p.id);
              onClose();
            }}
          >
            Delete photo
          </button>
          <button className="btn plain sm" onClick={onClose}>
            Close
          </button>
        </div>
      </div>
    </div>
  );
}
