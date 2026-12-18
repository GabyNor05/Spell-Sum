import { useState } from 'react';
import type { HelpLanguage } from '@wq/content';
import { summariseSession, type AttemptRecord } from '@wq/core';
import { BUDDIES, Buddy } from './components/art';
import { NumberPad, type PadKey } from './components/NumberPad';
import { store, today, uid, type BuddyId, type HwTask, type Learner, type Session, type Theme } from './services/store';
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

export function TutorDashboard({ toast, onChangePin }: { toast: (m: string) => void; onChangePin: () => void }) {
  const d = store.data;
  const [name, setName] = useState('');
  const [grade, setGrade] = useState('R');
  const [help, setHelp] = useState<HelpLanguage | 'off'>('ar');
  const [buddy, setBuddy] = useState<BuddyId>('kami');
  const [open, setOpen] = useState<Record<string, boolean>>({});
  const [famName, setFamName] = useState('');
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
    <>
      <HomeworkBuilder toast={toast} />
      <HomeworkProgress toast={toast} />

      <div className="panel">
        <h2>Families</h2>
        <p className="small">Each family gets one code. Type it once on each of the family&#39;s devices, and those devices only show that family&#39;s children.</p>
        {d.families.map((f) => (
          <div className="famrow" key={f.id}>
            <b>{f.name}</b>
            <span className="famcode">{f.code}</span>
            <span className="small">{d.learners.filter((l) => l.familyId === f.id).map((l) => l.name).join(', ') || 'No children yet'}</span>
          </div>
        ))}
        <div className="row start">
          <label className="field grow">
            New family name
            <input value={famName} placeholder="e.g. Daniels family" onChange={(e) => setFamName(e.target.value)} />
          </label>
          <button
            className="btn sm"
            onClick={() => {
              const n = famName.trim();
              if (!n) return toast('Type a family name');
              const f = store.addFamily(n);
              setFamId(f.id);
              setFamName('');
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
                  <div className="small">
                    Grade {l.grade} · {l.stars} stars · {sessions.length} sessions
                  </div>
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
        <h3>Add a learner</h3>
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

      <div className="panel">
        <h3>Settings</h3>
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
    </>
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

  return (
    <div className="panel hwbuilder">
      <h2>Set homework</h2>
      <div className="field">
        For
        <div className="chips">
          {d.learners.map((l) => (
            <button key={l.id} className="chip" aria-pressed={who.includes(l.id)} onClick={() => setWho((w) => (w.includes(l.id) ? w.filter((x) => x !== l.id) : [...w, l.id]))}>
              {l.name}
            </button>
          ))}
          {!d.learners.length && <span className="small">Add a learner first.</span>}
        </div>
      </div>
      <label className="field">
        Title
        <input value={title} onChange={(e) => setTitle(e.target.value)} />
      </label>
      <label className="field">
        Note for the child (read aloud to them)
        <input value={note} placeholder="e.g. Have a lovely holiday! A little every day." onChange={(e) => setNote(e.target.value)} />
      </label>

      <div className="addstep">
        <h3>Spelling words</h3>
        <p className="small">They look, say, cover and write each word in their book, check it, then type it.</p>
        <textarea rows={2} value={words} placeholder="said, they, because, friend" onChange={(e) => setWords(e.target.value)} aria-label="Spelling words" />
        <div className="row start">
          <button className="btn sm" onClick={() => addSpelling(false)}>Add spelling</button>
          <button className="btn sm plain" onClick={() => addSpelling(true)}>Add spelling + letter shapes</button>
        </div>
      </div>
      <div className="addstep">
        <h3>Letter and number shapes</h3>
        <p className="small">The shapes draw themselves on the cat lines, then they copy them into their book.</p>
        <div className="row start">
          <input value={shape} placeholder="a b d, or 123, or friend" onChange={(e) => setShape(e.target.value)} aria-label="Letters, numbers or a word" />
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
        <div className="row start">
          <select value={quest} onChange={(e) => setQuest(e.target.value)} aria-label="Activity">
            {QUEST_OPTIONS.map(([id, q]) => (
              <option key={id} value={id}>
                {q.name}
              </option>
            ))}
          </select>
          <button className="btn sm" onClick={() => setTasks((t) => [...t, { id: uid(), kind: 'quest', quest }])}>
            Add activity
          </button>
        </div>
      </div>

      {tasks.length > 0 && (
        <ol className="steplist">
          {tasks.map((t) => (
            <li key={t.id}>
              <span className="grow">{taskLabel(t)}</span>
              <button className="btn plain sm" onClick={() => setTasks((x) => x.filter((y) => y.id !== t.id))}>
                Remove
              </button>
            </li>
          ))}
        </ol>
      )}
      <div className="row start">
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
      <button className="btn lime" onClick={save}>
        Send homework
      </button>
    </div>
  );
}

function HomeworkProgress({ toast }: { toast: (m: string) => void }) {
  const d = store.data;
  const t0 = today();
  const list = [...d.homework].sort((a, b) => (a.day < b.day ? 1 : -1));
  if (!list.length) return null;
  async function copy(l: Learner) {
    try {
      await navigator.clipboard.writeText(progressText(l));
      toast('Progress copied');
    } catch {
      toast("Couldn't copy on this device");
    }
  }
  return (
    <div className="panel">
      <h2>Homework progress</h2>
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
            const done = h.tasks.filter((t) => p.tasks[t.id]?.done).length;
            const missed = h.tasks.flatMap((t) => (p.tasks[t.id]?.results ?? []).filter((r) => !r.ok).map((r) => r.word));
            return (
              <div className="sess" key={id}>
                <div className="meta">
                  <b>{l.name}</b>
                  <span className={`tag ${done === h.tasks.length ? 'tut' : ''}`}>
                    {done}/{h.tasks.length} done
                  </span>
                  <span className="tag">{p.seen ? 'Opened' : 'Not opened yet'}</span>
                </div>
                <div className="small">{h.tasks.map((t) => `${p.tasks[t.id]?.done ? '✓' : '○'} ${taskLabel(t)}`).join(' · ')}</div>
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
  );
}
