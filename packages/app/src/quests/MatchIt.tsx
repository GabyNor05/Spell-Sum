import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';
import { PICTURE_WORDS } from '@wq/content';
import { useQuest } from '../AppContext';
import { shuffle } from '../services/random';

interface Line {
  d: string;
  state: 'plain' | 'ok' | 'no' | 'temp';
}

function newRound() {
  const words = shuffle(PICTURE_WORDS).slice(0, 4);
  return { words, order: shuffle([0, 1, 2, 3]) };
}

export function MatchIt() {
  const q = useQuest();
  const [round, setRound] = useState(newRound);
  const [pairs, setPairs] = useState<Record<number, number>>({});
  const [sel, setSel] = useState<number | null>(null);
  const [checked, setChecked] = useState(false);
  const [temp, setTemp] = useState<{ x: number; y: number } | null>(null);
  const [lines, setLines] = useState<Line[]>([]);
  const box = useRef<HTMLDivElement>(null);
  const leftRefs = useRef<(HTMLButtonElement | null)[]>([]);
  const rightRefs = useRef<Record<number, HTMLButtonElement | null>>({});
  const drag = useRef<{ x: number; y: number; moved: boolean } | null>(null);

  useEffect(() => {
    q.markItem();
    q.say('Draw a line from each picture to its word.', 'صِل كل صورة بالكلمة');
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [round]);

  const draw = useCallback(() => {
    const b = box.current?.getBoundingClientRect();
    if (!b) return;
    const out: Line[] = [];
    for (const [iStr, j] of Object.entries(pairs)) {
      const i = Number(iStr);
      const l = leftRefs.current[i]?.getBoundingClientRect();
      const r = rightRefs.current[j]?.getBoundingClientRect();
      if (!l || !r) continue;
      const ax = l.right - b.left, ay = l.top + l.height / 2 - b.top;
      const bx = r.left - b.left, by = r.top + r.height / 2 - b.top;
      out.push({ d: `M${ax} ${ay} C${ax + 40} ${ay} ${bx - 40} ${by} ${bx} ${by}`, state: checked ? (i === j ? 'ok' : 'no') : 'plain' });
    }
    if (temp && sel !== null) {
      const l = leftRefs.current[sel]?.getBoundingClientRect();
      if (l) out.push({ d: `M${l.right - b.left} ${l.top + l.height / 2 - b.top} L${temp.x} ${temp.y}`, state: 'temp' });
    }
    setLines(out);
  }, [pairs, checked, temp, sel]);

  useLayoutEffect(draw, [draw]);
  useEffect(() => {
    window.addEventListener('resize', draw);
    return () => window.removeEventListener('resize', draw);
  }, [draw]);

  function connect(i: number, j: number) {
    setChecked(false);
    setPairs((p) => {
      const next: Record<number, number> = {};
      for (const [k, v] of Object.entries(p)) if (v !== j && Number(k) !== i) next[Number(k)] = v;
      next[i] = j;
      return next;
    });
    setSel(null);
    q.speak(round.words[j].en);
  }

  function check() {
    if (Object.keys(pairs).length < 4) {
      q.say('Connect all four pictures first.', 'صِل كل الصور أولاً');
      return;
    }
    setChecked(true);
    let right = 0;
    for (const [iStr, j] of Object.entries(pairs)) {
      const ok = Number(iStr) === j;
      if (ok) right++;
      q.logAttempt('Match it', round.words[Number(iStr)].en, ok);
    }
    if (right === 4) {
      q.addStars(3);
      q.questDone('match');
      q.confetti();
      q.praise('All 4 matched!');
      setTimeout(
        () =>
          q.bookTask('Match it', `Draw and label: ${round.words.map((w) => w.en).join(', ')}`, () => {
            setRound(newRound());
            setPairs({});
            setChecked(false);
          }),
        800,
      );
    } else {
      if (right) q.addStars(1);
      q.say(`${right} of 4 are right. Fix the dashed lines.`, 'صحّح الخطوط المتقطعة');
    }
  }

  const pairOfRight = (j: number) => Object.entries(pairs).find(([, v]) => v === j)?.[0];
  const cls = (base: string, ok: boolean | null) => `${base}${checked && ok !== null ? (ok ? ' okm' : ' nom') : ''}`;

  return (
    <>
      <div
        className="match"
        ref={box}
        onPointerDown={(e) => {
          const t = e.target as HTMLElement;
          const p = t.closest<HTMLElement>('.mp');
          const w = t.closest<HTMLElement>('.mw');
          if (p) {
            const i = Number(p.dataset.i);
            setSel(i);
            if (pairs[i] !== undefined) {
              setPairs(({ [i]: _drop, ...rest }) => rest);
              setChecked(false);
            }
            drag.current = { x: e.clientX, y: e.clientY, moved: false };
            try {
              box.current?.setPointerCapture(e.pointerId);
            } catch {
              /* ignore */
            }
          } else if (w && sel !== null) connect(sel, Number(w.dataset.j));
        }}
        onPointerMove={(e) => {
          if (!drag.current) return;
          if (Math.abs(e.clientX - drag.current.x) + Math.abs(e.clientY - drag.current.y) > 8) drag.current.moved = true;
          if (drag.current.moved) {
            const b = box.current!.getBoundingClientRect();
            setTemp({ x: e.clientX - b.left, y: e.clientY - b.top });
          }
        }}
        onPointerUp={(e) => {
          if (!drag.current) return;
          const moved = drag.current.moved;
          drag.current = null;
          setTemp(null);
          if (moved) {
            const el = document.elementFromPoint(e.clientX, e.clientY) as HTMLElement | null;
            const w = el?.closest<HTMLElement>('.mw');
            if (w && sel !== null) connect(sel, Number(w.dataset.j));
            else setSel(null);
          }
        }}
        onPointerCancel={() => {
          drag.current = null;
          setTemp(null);
        }}
      >
        <svg className="lines" aria-hidden="true">
          {lines.map((l, k) => (
            <path
              key={k}
              d={l.d}
              fill="none"
              strokeLinecap="round"
              strokeWidth={5}
              stroke={l.state === 'ok' ? '#9FA13A' : l.state === 'no' ? '#CF8670' : l.state === 'temp' ? '#D9AE57' : '#3B57A6'}
              strokeDasharray={l.state === 'no' ? '10 8' : l.state === 'temp' ? '2 10' : undefined}
            />
          ))}
        </svg>
        <div className="mcol">
          {round.words.map((w, i) => (
            <button
              key={w.id}
              data-i={i}
              ref={(el) => {
                leftRefs.current[i] = el;
              }}
              className={cls(`mp${sel === i ? ' sel' : ''}`, pairs[i] !== undefined ? pairs[i] === i : null)}
              aria-label={`picture ${i + 1}`}
            >
              {w.emoji}
            </button>
          ))}
        </div>
        <div className="mcol">
          {round.order.map((j) => {
            const left = pairOfRight(j);
            return (
              <button
                key={j}
                data-j={j}
                ref={(el) => {
                  rightRefs.current[j] = el;
                }}
                className={cls('mw', left !== undefined ? Number(left) === j : null)}
              >
                {round.words[j].en}
              </button>
            );
          })}
        </div>
      </div>
      <div className="row">
        <button className="btn" onClick={check}>
          Check my lines
        </button>
      </div>
    </>
  );
}
