import { useEffect, useMemo, useRef, useState } from 'react';
import { SOUND_GROUPS, type SoundGroup } from '@wq/content';
import { useQuest } from '../AppContext';
import { shuffle } from '../services/random';

interface Round {
  w: string;
  emoji: string;
  sound: string;
  options: string[];
}

function soundOf(g: SoundGroup, w: string) {
  // the longest sound that appears in the word
  return [...g.sounds].sort((a, b) => b.length - a.length).find((s) => w.includes(s)) ?? g.sounds[0];
}

function build(g: SoundGroup): Round[] {
  return shuffle(g.words)
    .slice(0, 8)
    .map(({ w, emoji }) => {
      const sound = soundOf(g, w);
      const others = shuffle(g.sounds.filter((s) => s !== sound)).slice(0, 2);
      return { w, emoji, sound, options: shuffle([sound, ...others]) };
    });
}

/** Sounds & blends: a picture, a word with a gap, and the sounds to choose from. */
export function Sounds() {
  const q = useQuest();
  const [group, setGroup] = useState<SoundGroup | null>(null);
  const [rounds, setRounds] = useState<Round[]>([]);
  const [i, setI] = useState(0);
  const [picked, setPicked] = useState('');
  const [filled, setFilled] = useState(false);
  const wrong = useRef(0);
  const r = rounds[i];

  useEffect(() => {
    if (!group) {
      q.say('Pick a sound set to practise.', 'اختر مجموعة أصوات');
      return;
    }
    wrong.current = 0;
    setPicked('');
    setFilled(false);
    q.markItem();
    q.say('Look at the picture. Which letters finish the word?', 'أي حروف تكمل الكلمة؟');
    if (r) q.speak(r.w);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [group, i, rounds]);

  const gap = useMemo(() => {
    if (!r) return null;
    const at = r.w.indexOf(r.sound);
    return { before: r.w.slice(0, at), after: r.w.slice(at + r.sound.length) };
  }, [r]);

  function choose(s: string) {
    if (!r || filled) return;
    setPicked(s);
    if (s === r.sound) {
      setFilled(true);
      q.logAttempt(`Sounds (${group!.name})`, r.w, wrong.current === 0, { verdict: 'correct' });
      q.addStars(wrong.current === 0 ? 2 : 1);
      q.praise(`${r.w}.`);
      q.speak(r.w);
      setTimeout(() => {
        if (i < rounds.length - 1) setI(i + 1);
        else {
          const words = rounds.slice(0, 3).map((x) => x.w).join(', ');
          q.bookTask('Sounds', `Write ${words} in your book and underline the sound`, () => {
            q.questDone('sounds');
            q.confetti();
            setGroup(null);
          });
        }
      }, 1500);
    } else {
      wrong.current++;
      q.say('Not that one. Say the word slowly and listen.', 'حاول مرة أخرى');
      q.speak(r.w);
      setTimeout(() => setPicked(''), 800);
    }
  }

  if (!group || !r || !gap)
    return (
      <div className="card">
        <h2 className="qtitle">Sounds &amp; blends</h2>
        <div className="opts col">
          {SOUND_GROUPS.map((g) => (
            <button
              key={g.id}
              className="btn sun big"
              onClick={() => {
                setGroup(g);
                setRounds(build(g));
                setI(0);
              }}
            >
              <b>{g.name}</b>
              <span className="small">{g.sub}</span>
            </button>
          ))}
        </div>
      </div>
    );

  return (
    <div className="card">
      <div className="progdots">
        {rounds.map((_, k) => (
          <span key={k} className={k < i ? 'done' : k === i ? 'now' : ''} />
        ))}
      </div>
      <div style={{ fontSize: 'min(30vw,130px)', lineHeight: 1 }} aria-hidden="true">
        {r.emoji}
      </div>
      <div className="bigword spellword" aria-label={r.w}>
        {gap.before}
        <span className={`gapbox${filled ? ' filled' : ''}`}>{filled ? r.sound : '?'}</span>
        {gap.after}
      </div>
      <button className="btn plain" onClick={() => q.speak(r.w)}>
        Hear the word
      </button>
      <div className="opts">
        {r.options.map((s) => (
          <button key={s} className={`opt sound${picked === s ? (s === r.sound ? ' right' : ' wrong') : ''}`} onClick={() => choose(s)}>
            {s}
          </button>
        ))}
      </div>
    </div>
  );
}
