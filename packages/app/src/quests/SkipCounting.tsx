import { useEffect, useRef, useState } from 'react';
import { useQuest } from '../AppContext';
import { NumberPad, type PadKey } from '../components/NumberPad';
import { rint } from '../services/random';

const STEPS = [1, 2, 3, 4, 5, 10];
const ROUNDS = 5;

function makeItem(step: number) {
  const len = 6;
  const start = step === 1 ? rint(1, 15) : step * rint(1, step >= 5 ? 3 : 6);
  const full = Array.from({ length: len }, (_, i) => start + i * step);
  const gaps = new Set<number>();
  while (gaps.size < 2) gaps.add(rint(1, len - 1));
  return { full, gaps: [...gaps].sort((a, b) => a - b) };
}

export function SkipCounting() {
  const q = useQuest();
  const [step, setStepState] = useState<number>(() => q.pref<number>('skStep', 2));
  const [round, setRound] = useState(0);
  const [item, setItem] = useState(() => makeItem(step));
  const [fill, setFill] = useState<string[]>(['', '']);
  const [active, setActive] = useState(0);
  const wrong = useRef(false);
  const busy = useRef(false);

  function fresh(s: number, r: number) {
    setItem(makeItem(s));
    setFill(['', '']);
    setActive(0);
    setRound(r);
    wrong.current = false;
    busy.current = false;
    q.markItem();
  }

  useEffect(() => {
    q.say('Fill in the missing numbers.', 'أكمل الأرقام الناقصة');
    q.markItem();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  function setStep(s: number) {
    setStepState(s);
    q.setPref('skStep', s);
    fresh(s, 0);
  }

  function onKey(k: PadKey) {
    if (busy.current) return;
    if (k === 'del') return setFill((f) => f.map((v, i) => (i === active ? v.slice(0, -1) : v)));
    if (k !== 'go') return setFill((f) => f.map((v, i) => (i === active && v.length < 3 ? v + k : v)));
    const empty = fill.findIndex((f) => !f);
    if (empty >= 0) {
      setActive(empty);
      q.say('Fill in every gap first.', 'أكمل كل الفراغات');
      return;
    }
    const ok = item.gaps.every((g, i) => Number(fill[i]) === item.full[g]);
    const label = `count in ${step}s: ${item.full.map((n, i) => (item.gaps.includes(i) ? '_' : n)).join(', ')}`;
    if (ok) {
      busy.current = true;
      q.logAttempt('Skip counting', label, !wrong.current);
      if (!wrong.current) q.addStars(1);
      q.praise();
      q.speak(item.full.join(', '));
      setTimeout(() => {
        if (round < ROUNDS - 1) fresh(step, round + 1);
        else {
          q.questDone('skip');
          q.confetti();
          q.bookTask('Skip counting', `Write counting in ${step}s from ${step} to ${step * 10}`, () => fresh(step, 0));
        }
      }, 1300);
    } else {
      wrong.current = true;
      const next = fill.map((v, i) => (Number(v) === item.full[item.gaps[i]] ? v : ''));
      setFill(next);
      setActive(Math.max(0, next.findIndex((v) => !v)));
      q.say('Some numbers need fixing. Count again.', 'حاول مرة أخرى');
    }
  }

  return (
    <>
      <div className="chips">
        {STEPS.map((s) => (
          <button key={s} className="chip" aria-pressed={s === step} onClick={() => setStep(s)}>
            Count in {s}s
          </button>
        ))}
      </div>
      <div className="card">
        <div className="count">
          Round {round + 1} of {ROUNDS}
        </div>
        <div className="seq">
          {item.full.map((n, i) => {
            const g = item.gaps.indexOf(i);
            if (g < 0) return <span key={i}>{n}</span>;
            return (
              <button
                key={i}
                className={`gap${g === active ? ' active' : ''}${fill[g] ? ' filled' : ''}`}
                onClick={() => setActive(g)}
                aria-label={`Gap ${g + 1}`}
              >
                {fill[g] || '?'}
              </button>
            );
          })}
        </div>
      </div>
      <div className="row">
        <NumberPad onKey={onKey} />
      </div>
    </>
  );
}
