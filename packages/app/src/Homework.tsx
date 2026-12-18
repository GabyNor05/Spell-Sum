import { useEffect, useRef, useState } from 'react';
import { checkTypedAnswer } from '@wq/core';
import { useQuest } from './AppContext';
import { HeroIcon, Icon, UiIcon } from './components/art';
import { spellOut } from './services/speech';
import { PhotoCapture } from './PhotoProof';
import { store, type Homework, type HwTask, type Learner, type TaskOpts, type WordResult } from './services/store';

export const QUEST_NAMES: Record<string, { name: string; icon: string }> = {
  sight: { name: 'Sight Words', icon: 'Sight words' },
  cards: { name: 'Word Cards', icon: 'Word cards' },
  guess: { name: "What's This?", icon: "What's this?" },
  hunt: { name: 'Word Hunt', icon: 'Word hunt' },
  match: { name: 'Match It', icon: 'Match it' },
  form: { name: 'Write It Right', icon: 'Letters' },
  letters: { name: 'Letter Names', icon: 'English' },
  magic: { name: 'Magic E', icon: 'Reading' },
  sounds: { name: 'Sounds & Blends', icon: 'Sounds & blends' },
  sentence: { name: 'Sentence Builder', icon: 'Sentence builder' },
  clock: { name: 'Telling Time', icon: 'Telling the time' },
  skip: { name: 'Skip Counting', icon: 'Skip counting' },
  times: { name: 'Times Tables', icon: 'Times tables' },
  addsub: { name: 'Add & Subtract', icon: 'Add & subtract' },
};

export function taskLabel(t: HwTask) {
  if (t.kind === 'spell') return `Spelling: ${(t.words ?? []).join(', ')}`;
  if (t.kind === 'form') return `Letter shapes: ${t.text}`;
  return QUEST_NAMES[t.quest ?? '']?.name ?? 'Activity';
}

function taskIcon(t: HwTask) {
  if (t.kind === 'spell') return 'Sight words';
  if (t.kind === 'form') return 'Letters';
  return QUEST_NAMES[t.quest ?? '']?.icon ?? 'Quest done';
}

function niceDay(day: string) {
  const [y, m, d] = day.split('-').map(Number);
  return new Date(y!, m! - 1, d!).toLocaleDateString(undefined, { weekday: 'long', day: 'numeric', month: 'long' });
}

/** Plain-text progress a parent can paste into WhatsApp for the tutor. */
export function progressText(l: Learner) {
  const lines = [`${l.name}'s homework (Spell & Sum)`];
  for (const h of store.data.homework.filter((x) => x.learnerIds.includes(l.id)).sort((a, b) => (a.day > b.day ? 1 : -1))) {
    const p = store.progressOf(h.id, l.id);
    lines.push(`${h.day} · ${h.title}`);
    for (const t of store.tasksFor(h, l.id)) {
      const tp = p.tasks[t.id];
      let extra = '';
      if (tp?.results?.length) {
        const ok = tp.results.filter((r) => r.ok).length;
        const miss = tp.results.filter((r) => !r.ok).map((r) => `${r.word}${r.typed ? ` (wrote "${r.typed}")` : ''}`);
        extra = ` · ${ok}/${tp.results.length} right${miss.length ? ` · practise: ${miss.join(', ')}` : ''}`;
      }
      lines.push(`  ${tp?.done ? '✓' : '○'} ${taskLabel(t)}${extra}`);
    }
  }
  return lines.join('\n');
}

/** Homework list on the learner's home screen, with the "new homework" notice. */
export function HomeworkPanel({ learner, onOpen, speak, limit = 3 }: { learner: Learner; onOpen: (hw: Homework, task: HwTask) => void; speak: (t: string) => void; limit?: number }) {
  const list = store.homeworkFor(learner.id);
  const unseen = store.unseenFor(learner.id);
  if (!list.length) return null;
  return (
    <div className="hw">
      {unseen.length > 0 && (
        <div className="notice" role="status">
          <span className="bell" aria-hidden="true">
            <UiIcon name="Star" size={30} />
          </span>
          <div className="grow">
            <b>New homework!</b>
            <span>Your tutor sent you something to do.</span>
          </div>
          <button className="hear" aria-label="Read it to me" onClick={() => speak('You have new homework from your tutor. Tap a task to start.')}>
            <Icon name="speaker" size={24} />
          </button>
        </div>
      )}
      {list.slice(0, limit).map((h) => {
        const p = store.progressOf(h.id, learner.id);
        const mine = store.tasksFor(h, learner.id);
        const doneCount = mine.filter((t) => p.tasks[t.id]?.done).length;
        return (
          <div className="card hwcard" key={h.id}>
            <div className="hwhead">
              <div>
                <h2>{h.title}</h2>
                <div className="small">{niceDay(h.day)}</div>
              </div>
              <div className="hwcount">
                {doneCount} of {mine.length}
              </div>
            </div>
            {h.note && <p className="hwnote">{h.note}</p>}
            <div className="hwtasks">
              {mine.map((t, i) => {
                const done = !!p.tasks[t.id]?.done;
                return (
                  <button
                    key={t.id}
                    className={`hwtask${done ? ' done' : ''}`}
                    onClick={() => {
                      if (!p.seen) store.updateProgress(h.id, learner.id, (x) => (x.seen = Date.now()));
                      onOpen(h, t);
                    }}
                  >
                    <HeroIcon name={taskIcon(t)} size={44} />
                    <span className="grow">
                      <small>Step {i + 1}</small>
                      {taskLabel(t)}
                    </span>
                    {done ? (
                      <span className="tick" aria-label="Done">
                        <Icon name="check" size={22} />
                      </span>
                    ) : (
                      <span className="go">Start</span>
                    )}
                  </button>
                );
              })}
            </div>
          </div>
        );
      })}
    </div>
  );
}

type Step = 'look' | 'say' | 'write' | 'check' | 'type' | 'photo';
const STEPS: [Step, string][] = [
  ['look', 'Look'],
  ['say', 'Say'],
  ['write', 'Cover and write'],
  ['check', 'Check'],
  ['type', 'Type it'],
];

/** Look, say, cover, write, check, then type it: one word at a time. */
export function SpellingPractice({ words, opts, onDone }: { words: string[]; opts?: TaskOpts; onDone: (results: WordResult[]) => void }) {
  const q = useQuest();
  // The tutor can switch steps off. The steps that stay keep their order.
  const on = (opts?.steps?.length ? opts.steps : STEPS.map((x) => x[0])) as Step[];
  const flow = STEPS.filter(([s]) => on.includes(s));
  const silent = opts?.read === false;
  const proof = q.proof;
  const [i, setI] = useState(0);
  const [step, setStep] = useState<Step>(flow[0]![0]);
  const [typed, setTyped] = useState('');
  const [verdict, setVerdict] = useState<'' | 'correct' | 'close' | 'wrong'>('');
  const [tries, setTries] = useState(0);
  const results = useRef<WordResult[]>([]);
  const selfOk = useRef(true);
  const word = words[i] ?? '';
  const spelled = spellOut(word);

  function sayFor(s: Step) {
    if (s === 'look') q.say(`Look at the word. ${word}. ${spelled}. ${word}.`, 'انظر إلى الكلمة', silent);
    if (s === 'say') q.say(`Now you say it, and spell it out loud: ${word}.`, 'قلها وتهجّها', silent);
    if (s === 'write') q.say(`I covered it! Write ${word} in your book.`, 'اكتبها في دفترك', silent);
    if (s === 'check') q.say('Check your book. Did you get it right?', 'تحقق من دفترك', silent);
    if (s === 'type') q.say(`Now type ${word}.`, 'اكتب الكلمة', silent);
    if (s === 'photo') q.say('Take a photo of your spelling page.', 'صوّر صفحة التهجئة', silent);
  }

  /** The next step the tutor left on, or null when the word is finished. */
  function after(s: Step): Step | null {
    const k = flow.findIndex(([x]) => x === s);
    return flow[k + 1]?.[0] ?? null;
  }

  function advance(s: Step) {
    const n = after(s);
    if (n) to(n);
    else finishWord(selfOk.current);
  }

  useEffect(() => {
    q.markItem();
    sayFor(flow[0]![0]);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [i]);

  function to(s: Step) {
    setStep(s);
    sayFor(s);
  }

  function nextWord(r: WordResult) {
    results.current.push(r);
    q.logAttempt('Spelling homework', word, r.ok, { verdict: r.verdict });
    if (i + 1 < words.length) {
      setTimeout(() => {
        setI(i + 1);
        setStep(flow[0]![0]);
        setTyped('');
        setVerdict('');
        setTries(0);
        selfOk.current = true;
      }, 1300);
    } else {
      setTimeout(() => {
        if (proof === 'end') to('photo');
        else onDone(results.current);
      }, 1300);
    }
  }

  /** When the tutor turned off "type it", the child's own check decides. */
  function finishWord(ok: boolean) {
    q.addStars(ok ? 2 : 1);
    q.praise(`${word}!`);
    nextWord({ word, ok });
  }

  function submit() {
    const v = typed.trim();
    if (!v) return;
    const res = checkTypedAnswer(v, [word]);
    setVerdict(res);
    if (res === 'correct') {
      q.addStars(selfOk.current && tries === 0 ? 2 : 1);
      q.praise(`${word}!`);
      nextWord({ word, ok: tries === 0, typed: v, verdict: 'correct' });
    } else if (tries === 0) {
      setTries(1);
      q.say(res === 'close' ? 'So close! Look at each letter and try again.' : 'Not quite. Try once more.', 'حاول مرة أخرى');
    } else {
      q.say(`It's spelled ${spelled}. We'll practise it again.`, 'سنتدرب عليها مرة أخرى');
      nextWord({ word, ok: false, typed: v, verdict: res });
    }
  }

  return (
    <div className="card spell">
      <div className="count">
        Word {i + 1} of {words.length}
      </div>
      <ol className="steps" aria-label="Steps">
        {flow.map(([s, name]) => (
          <li key={s} className={s === step ? 'on' : flow.findIndex((x) => x[0] === s) < flow.findIndex((x) => x[0] === step) || step === 'photo' ? 'past' : ''}>
            {name}
          </li>
        ))}
      </ol>

      {step === 'photo' ? null : step === 'write' ? (
        <div className="coverword" aria-label="The word is covered">
          <span>?</span>
        </div>
      ) : step !== 'type' ? (
        <div className="bigword spellword">{word}</div>
      ) : verdict && verdict !== 'correct' && tries > 0 ? (
        <div className="bigword spellword faint">{word}</div>
      ) : null}

      <div className="row" hidden={step === 'photo'}>
        <button className="btn plain" onClick={() => q.speak(word)}>
          <Icon name="speaker" size={22} /> Hear it
        </button>
        <button className="btn plain" onClick={() => q.speak(`${word}. ${spelled}. ${word}.`)}>
          Spell it to me
        </button>
      </div>

      {step === 'look' && (
        <button className="btn lime big" onClick={() => advance('look')}>
          I looked at it
        </button>
      )}
      {step === 'say' && (
        <button className="btn lime big" onClick={() => advance('say')}>
          I said it out loud
        </button>
      )}
      {step === 'write' &&
        (proof === 'each' ? (
          <PhotoCapture label={`Spelling: ${word}`} prompt={`Write ${word} in your book`} onSaved={() => advance('write')} />
        ) : (
          <button className="btn lime big" onClick={() => advance('write')}>
            <Icon name="book" size={24} /> I wrote it in my book
          </button>
        ))}
      {step === 'photo' && (
        <PhotoCapture label={`Spelling: ${words.join(', ')}`} prompt="Photo of your spelling page" onSaved={() => onDone(results.current)} />
      )}
      {step === 'check' && (
        <div className="row">
          <button className="btn lime" onClick={() => advance('check')}>
            Yes, I got it
          </button>
          <button
            className="btn plain"
            onClick={() => {
              selfOk.current = false;
              to(flow[0]![0]);
            }}
          >
            Not yet, show me again
          </button>
        </div>
      )}
      {step === 'type' && (
        <form
          className="typeit"
          onSubmit={(e) => {
            e.preventDefault();
            submit();
          }}
        >
          <label className="sr-only" htmlFor="spellin">
            Type the word
          </label>
          <input
            id="spellin"
            className={`answer ${verdict}`}
            value={typed}
            autoCapitalize="off"
            autoCorrect="off"
            autoComplete="off"
            spellCheck={false}
            onChange={(e) => {
              setTyped(e.target.value);
              setVerdict('');
            }}
            autoFocus
          />
          <button className="btn lime" type="submit">
            <Icon name="check" size={22} /> Check
          </button>
        </form>
      )}
    </div>
  );
}
