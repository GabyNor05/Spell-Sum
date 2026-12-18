import { useEffect, useState } from 'react';
import { PICTURE_WORDS, type PictureWord } from '@wq/content';
import { useQuest } from '../AppContext';
import { pick, rint, shuffle } from '../services/random';

interface Row {
  w: PictureWord;
  letters: string[];
  start: number | null;
  found: [number, number] | null;
  bad: [number, number] | null;
  misses: number;
}

const FILLER = 'abcdefghijklmnoprstuwy'.split('');

function makeRows(): Row[] {
  return shuffle(PICTURE_WORDS.filter((w) => w.en.length <= 6))
    .slice(0, 5)
    .map((w) => {
      const pos = rint(0, 9 - w.en.length);
      const letters = Array.from({ length: 9 }, () => pick(FILLER));
      for (let k = 0; k < w.en.length; k++) letters[pos + k] = w.en[k];
      return { w, letters, start: null, found: null, bad: null, misses: 0 };
    });
}

export function WordHunt() {
  const q = useQuest();
  const [rows, setRows] = useState<Row[]>(makeRows);

  useEffect(() => {
    q.markItem();
    q.say('Tap the first letter, then the last letter.', 'اضغط على أول حرف ثم آخر حرف');
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  function update(ri: number, patch: Partial<Row>) {
    setRows((rs) => rs.map((r, k) => (k === ri ? { ...r, ...patch } : r)));
  }

  function tap(ri: number, i: number) {
    const r = rows[ri];
    if (r.found || r.bad) return;
    if (r.start === null) return update(ri, { start: i });
    if (r.start === i) return update(ri, { start: null });
    const a = Math.min(r.start, i);
    const b = Math.max(r.start, i);
    if (r.letters.slice(a, b + 1).join('') === r.w.en) {
      const next = rows.map((x, k) => (k === ri ? { ...x, start: null, found: [a, b] as [number, number] } : x));
      setRows(next);
      q.logAttempt('Word hunt', r.w.en, r.misses === 0);
      q.addStars(1);
      q.speak(r.w.en);
      q.praise(`You found "${r.w.en}".`);
      if (next.every((x) => x.found)) {
        q.questDone('hunt');
        q.confetti();
        q.bookTask('Word hunt', 'Write all 5 words you found', () => setRows(makeRows()));
      }
    } else {
      update(ri, { start: null, bad: [a, b], misses: r.misses + 1 });
      q.say('Not that one. Try again!', 'حاول مرة أخرى');
      setTimeout(() => update(ri, { bad: null }), 600);
    }
  }

  return (
    <div className="hunt">
      {rows.map((r, ri) => (
        <div className="hrow" key={r.w.id}>
          <div className="pic" aria-label={r.found ? r.w.en : 'picture'}>
            {r.w.emoji}
          </div>
          <div className="tiles">
            {r.letters.map((ch, i) => {
              const inFound = r.found && i >= r.found[0] && i <= r.found[1];
              const inBad = r.bad && i >= r.bad[0] && i <= r.bad[1];
              const cls = inFound ? 'found' : inBad ? 'bad' : r.start === i ? 'sel' : '';
              return (
                <button key={i} className={`lt ${cls}`} aria-label={`letter ${ch}`} onClick={() => tap(ri, i)}>
                  {ch}
                </button>
              );
            })}
          </div>
        </div>
      ))}
    </div>
  );
}
