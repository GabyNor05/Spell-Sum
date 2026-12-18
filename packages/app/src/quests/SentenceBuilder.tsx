import { useEffect, useMemo, useState } from 'react';
import { SENTENCES } from '@wq/content';
import { useQuest } from '../AppContext';
import { shuffle } from '../services/random';

interface Tile {
  id: number;
  w: string;
}

const pretty = (words: string[], end: string) => {
  const t = words.join(' ');
  return t[0].toUpperCase() + t.slice(1) + end;
};

/** Put the word tiles in order. A correct sentence then shows its capital letter and full stop. */
export function SentenceBuilder() {
  const q = useQuest();
  const [level, setLevel] = useState<number>(q.pref<number>('sentLevel', 1));
  const [i, setI] = useState(0);
  const pool = useMemo(() => shuffle(SENTENCES.filter((s) => s.level === level)), [level]);
  const s = pool[i % pool.length];
  const [bank, setBank] = useState<Tile[]>([]);
  const [line, setLine] = useState<Tile[]>([]);
  const [done, setDone] = useState(false);
  const [wrongs, setWrongs] = useState(0);
  const end = s.end ?? '.';

  useEffect(() => {
    // Make sure the shuffle is not already the answer.
    let t = shuffle(s.words.map((w, id) => ({ id, w })));
    for (let n = 0; n < 5 && t.every((x, k) => x.w === s.words[k]); n++) t = shuffle(t);
    setBank(t);
    setLine([]);
    setDone(false);
    setWrongs(0);
    q.markItem();
    q.say('Tap the words in the right order to make a sentence.', 'رتب الكلمات لتكوّن جملة');
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [s, level]);

  function add(t: Tile) {
    if (done) return;
    q.speak(t.w);
    setBank((b) => b.filter((x) => x.id !== t.id));
    setLine((l) => [...l, t]);
  }
  function remove(t: Tile) {
    if (done) return;
    setLine((l) => l.filter((x) => x.id !== t.id));
    setBank((b) => [...b, t]);
  }

  function check() {
    const got = line.map((t) => t.w);
    if (got.length < s.words.length) {
      q.say('Use every word first.', 'استخدم كل الكلمات');
      return;
    }
    if (got.join(' ') === s.words.join(' ')) {
      setDone(true);
      q.logAttempt('Sentence builder', s.words.join(' '), wrongs === 0, { verdict: 'correct' });
      q.addStars(wrongs === 0 ? 2 : 1);
      q.praise(pretty(s.words, end));
      q.speak(pretty(s.words, end));
      setTimeout(() => {
        q.bookTask('Sentence builder', `Write it in your book: ${pretty(s.words, end)} Start with a capital letter and end with ${end === '?' ? 'a question mark' : 'a full stop'}.`, () => {
          if (i < 5) setI(i + 1);
          else {
            q.questDone('sentence');
            q.confetti();
            setI(0);
          }
        });
      }, 1600);
    } else {
      setWrongs((w) => w + 1);
      q.logAttempt('Sentence builder', s.words.join(' '), false, { verdict: 'wrong' });
      q.say('Nearly! Read it out loud. Does it make sense? Move a word.', 'تقريباً! اقرأها بصوت عال');
    }
  }

  return (
    <div className="card sentence">
      <div className="row">
        {[1, 2, 3].map((n) => (
          <button
            key={n}
            className={`btn sm ${level === n ? 'sun' : 'plain'}`}
            aria-pressed={level === n}
            onClick={() => {
              setLevel(n);
              setI(0);
              q.setPref('sentLevel', n);
            }}
          >
            Level {n}
          </button>
        ))}
      </div>
      <div className={`sentline${done ? ' ok' : ''}`} aria-label="Your sentence">
        {done ? (
          <span className="sentdone">
            <b className="cap">{pretty(s.words, end)[0]}</b>
            {pretty(s.words, end).slice(1, -1)}
            <b className="stop">{end}</b>
          </span>
        ) : line.length ? (
          line.map((t) => (
            <button key={t.id} className="wtile in" onClick={() => remove(t)}>
              {t.w}
            </button>
          ))
        ) : (
          <span className="small">Your sentence goes here</span>
        )}
      </div>
      {done && <p className="small">A capital letter at the start. {end === '?' ? 'A question mark' : 'A full stop'} at the end.</p>}
      <div className="wbank">
        {bank.map((t) => (
          <button key={t.id} className="wtile" onClick={() => add(t)}>
            {t.w}
          </button>
        ))}
      </div>
      <div className="row">
        <button className="btn" onClick={check} disabled={done || !line.length}>
          Check
        </button>
        <button className="btn plain" onClick={() => q.speak(line.map((t) => t.w).join(' ') || s.words.join(' '))}>
          Read it to me
        </button>
      </div>
    </div>
  );
}
