import { useEffect, useState } from 'react';
import { LETTER_WORDS } from '@wq/content';
import { useQuest } from '../AppContext';
import { shuffle } from '../services/random';
import { L } from '../services/speech';

const ALPHABET = 'abcdefghijklmnopqrstuvwxyz'.split('');

/**
 * Letter learner. Lowercase first, because that is how the girls learn them at school.
 * Each letter is said by its NAME (ay, bee, see). Letter sounds need recordings, so they come later.
 */
export function Letters() {
  const q = useQuest();
  const [upper, setUpper] = useState(q.pref<number>('upper', 0) === 1);
  const [mode, setMode] = useState<'learn' | 'game'>('learn');
  const [sel, setSel] = useState<string | null>(null);
  const [target, setTarget] = useState('a');
  const [picked, setPicked] = useState('');
  const [round, setRound] = useState(0);
  const [options, setOptions] = useState<string[]>([]);
  const show = (c: string) => (upper ? c.toUpperCase() : c);

  useEffect(() => {
    q.say(mode === 'learn' ? 'Tap a letter to hear its name.' : 'Listen. Tap the letter you hear.', 'اضغط على حرف لتسمع اسمه');
    if (mode === 'game') nextRound();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [mode]);

  function nextRound() {
    const t = ALPHABET[Math.floor(Math.random() * 26)];
    setTarget(t);
    setPicked('');
    setOptions(shuffle([t, ...shuffle(ALPHABET.filter((c) => c !== t)).slice(0, 3)]));
    q.markItem();
    setTimeout(() => q.speak(L(t)), 300);
  }

  function tapLearn(c: string) {
    setSel(c);
    const k = LETTER_WORDS[c];
    q.speak(`${L(c)}. ${L(c)} for ${k.w}.`);
  }

  function tapGame(c: string) {
    if (picked === target) return;
    setPicked(c);
    if (c === target) {
      q.logAttempt('Letter names', target, true, { verdict: 'correct' });
      q.addStars(1);
      q.praise();
      setTimeout(() => {
        if (round >= 7) {
          q.questDone('letters');
          q.confetti();
          q.bookTask('Letters', 'Write 3 of the letters you heard in your book. Stay in the tummy!', () => {
            setRound(0);
            setMode('learn');
          });
        } else {
          setRound((x) => x + 1);
          nextRound();
        }
      }, 1100);
    } else {
      q.logAttempt('Letter names', target, false, { verdict: 'wrong' });
      q.say('Listen again.', 'استمع مرة أخرى');
      q.speak(L(target));
      setTimeout(() => setPicked(''), 700);
    }
  }

  const k = sel ? LETTER_WORDS[sel] : null;
  return (
    <div className="card letterlearn">
      <div className="row">
        <button className={`btn sm ${mode === 'learn' ? 'sun' : 'plain'}`} aria-pressed={mode === 'learn'} onClick={() => setMode('learn')}>
          Learn
        </button>
        <button className={`btn sm ${mode === 'game' ? 'sun' : 'plain'}`} aria-pressed={mode === 'game'} onClick={() => setMode('game')}>
          Which letter?
        </button>
        <button
          className="btn sm plain"
          aria-pressed={upper}
          onClick={() => {
            setUpper(!upper);
            q.setPref('upper', upper ? 0 : 1);
          }}
        >
          {upper ? 'ABC' : 'abc'}
        </button>
      </div>

      {mode === 'learn' ? (
        <>
          <div className="lettercard" aria-live="polite">
            {k ? (
              <>
                <span className="biglet">{show(sel!)}</span>
                <span className="keyword">
                  <span aria-hidden="true">{k.emoji}</span> {sel} for {k.w}
                </span>
              </>
            ) : (
              <span className="keyword">Tap a letter</span>
            )}
          </div>
          <div className="lettergrid">
            {ALPHABET.map((c) => (
              <button key={c} className={`letterkey${sel === c ? ' on' : ''}`} onClick={() => tapLearn(c)} aria-label={`Letter ${c}`}>
                {show(c)}
              </button>
            ))}
          </div>
        </>
      ) : (
        <>
          <button className="btn sun" onClick={() => q.speak(L(target))}>
            Hear it again
          </button>
          <div className="opts">
            {options.map((c) => (
              <button key={c} className={`opt sound${picked === c ? (c === target ? ' right' : ' wrong') : ''}`} onClick={() => tapGame(c)}>
                {show(c)}
              </button>
            ))}
          </div>
          <p className="small">{round + 1} of 8</p>
        </>
      )}
    </div>
  );
}
