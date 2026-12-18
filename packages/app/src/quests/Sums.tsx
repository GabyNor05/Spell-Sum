import { useEffect, useRef, useState } from 'react';
import { useQuest } from '../AppContext';
import { NumberPad, type PadKey } from '../components/NumberPad';
import { rint, shuffle } from '../services/random';

type Kind = 'times' | 'addsub';
interface Sum {
  text: string;
  spoken: string;
  answer: number;
}

function makeSums(kind: Kind, opt: number): Sum[] {
  if (kind === 'times') {
    return shuffle([1, 2, 3, 4, 5, 6, 7, 8, 9, 10]).map((n) => ({
      text: `${n} × ${opt}`,
      spoken: `${n} times ${opt}`,
      answer: n * opt,
    }));
  }
  return Array.from({ length: 10 }, () => {
    const a = rint(0, opt);
    if (Math.random() < 0.5) {
      const b = rint(0, opt - a);
      return { text: `${a} + ${b}`, spoken: `${a} plus ${b}`, answer: a + b };
    }
    const b = rint(0, a);
    return { text: `${a} − ${b}`, spoken: `${a} minus ${b}`, answer: a - b };
  });
}

export function Sums({ kind }: { kind: Kind }) {
  const q = useQuest();
  const options = kind === 'times' ? [2, 3, 4, 5, 6, 7, 8, 9, 10] : [10, 20];
  const [opt, setOptState] = useState<number>(() => q.pref<number>(`sm_${kind}`, options[0]));
  const [sums, setSums] = useState(() => makeSums(kind, opt));
  const [i, setI] = useState(0);
  const [input, setInput] = useState('');
  const [state, setState] = useState<'' | 'ok' | 'no'>('');
  const tries = useRef(0);
  const busy = useRef(false);
  const s = sums[i];
  const skill = kind === 'times' ? `Times tables (${opt}×)` : `Add & subtract (within ${opt})`;
  const book = kind === 'times' ? `Write the ${opt} times table in your book` : 'Copy 3 sums with their answers into your book';

  useEffect(() => {
    q.say(kind === 'times' ? 'Type the answer.' : 'Add or take away, then type the answer.', 'اكتب الجواب');
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    setInput('');
    setState('');
    tries.current = 0;
    busy.current = false;
    q.markItem();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [i, sums]);

  function restart(o: number) {
    setSums(makeSums(kind, o));
    setI(0);
  }

  function setOpt(o: number) {
    setOptState(o);
    q.setPref(`sm_${kind}`, o);
    restart(o);
  }

  function next() {
    if (i < sums.length - 1) setI(i + 1);
    else {
      q.questDone(kind);
      q.confetti();
      q.bookTask(kind === 'times' ? 'Times tables' : 'Add & subtract', book, () => restart(opt));
    }
  }

  function onKey(k: PadKey) {
    if (busy.current) return;
    if (k === 'del') return setInput((v) => v.slice(0, -1));
    if (k !== 'go') return setInput((v) => (v.length < 3 ? v + k : v));
    if (!input) return;
    tries.current++;
    if (Number(input) === s.answer) {
      busy.current = true;
      setState('ok');
      q.logAttempt(skill, s.text, tries.current === 1);
      if (tries.current === 1) q.addStars(1);
      q.praise();
      q.speak(`${s.spoken} equals ${s.answer}`);
      setTimeout(next, 1100);
    } else if (tries.current >= 2) {
      busy.current = true;
      setState('no');
      setInput(String(s.answer));
      q.logAttempt(skill, s.text, false);
      q.say(`The answer is ${s.answer}. Let's keep going.`, `الجواب ${s.answer}`);
      setTimeout(next, 1800);
    } else {
      setState('no');
      q.say('Not quite. Try again.', 'حاول مرة أخرى');
      setTimeout(() => {
        setInput('');
        setState('');
      }, 500);
    }
  }

  return (
    <>
      <div className="chips">
        {options.map((o) => (
          <button key={o} className="chip" aria-pressed={o === opt} onClick={() => setOpt(o)}>
            {kind === 'times' ? `${o}×` : `Within ${o}`}
          </button>
        ))}
      </div>
      <div className="card">
        <div className="count">
          Question {i + 1} of {sums.length}
        </div>
        <div className="sum">{s.text} =</div>
        <div className={`answer ${state}`} aria-live="polite">
          {input}
        </div>
      </div>
      <div className="row">
        <NumberPad onKey={onKey} />
      </div>
    </>
  );
}
