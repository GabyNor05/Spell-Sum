import { useEffect, useMemo, useRef, useState } from 'react';
import { MAGIC_E, VOWEL_NAME_SAYS, type MagicPair } from '@wq/content';
import { checkTypedAnswer } from '@wq/core';
import { useQuest } from '../AppContext';
import { shuffle } from '../services/random';
import { L, spellOut } from '../services/speech';

type Mode = 'add' | 'listen' | 'type';
interface Item {
  pair: MagicPair;
  mode: Mode;
  /** For listen/type: which of the two words is spoken. */
  target: 'short' | 'long';
}

/** 8 words: 3 to learn with (add the e), 3 to listen and choose, 2 to spell. */
function makeRound(): Item[] {
  const pairs = shuffle(MAGIC_E).slice(0, 8);
  return pairs.map((pair, i) => ({
    pair,
    mode: i < 3 ? 'add' : i < 6 ? 'listen' : 'type',
    target: i % 2 === 0 ? 'long' : 'short',
  }));
}

/** The word with its magic e shown as a sparkling tile. */
function Word({ w, magic, pop }: { w: string; magic: boolean; pop?: boolean }) {
  return (
    <div className="magicword" aria-label={w}>
      {[...w.slice(0, magic ? -1 : w.length)].map((c, i) => (
        <span key={i} className="ml">
          {c}
        </span>
      ))}
      {magic && <span className={`ml magic-e${pop ? ' pop' : ''}`}>e</span>}
    </div>
  );
}

export function MagicE() {
  const q = useQuest();
  const [items, setItems] = useState(makeRound);
  const [i, setI] = useState(0);
  const [added, setAdded] = useState(false);
  const [picked, setPicked] = useState<'' | 'short' | 'long'>('');
  const [value, setValue] = useState('');
  const [state, setState] = useState<'' | 'okb' | 'near' | 'nob'>('');
  const tries = useRef(0);
  const it = items[i];
  const { pair } = it;
  const vowelSays = VOWEL_NAME_SAYS[pair.vowel];

  const spokenTarget = it.target === 'long' ? pair.long : pair.short;

  useEffect(() => {
    tries.current = 0;
    setAdded(false);
    setPicked('');
    setValue('');
    setState('');
    q.markItem();
    if (it.mode === 'add') q.say(`This word is ${pair.short}. Tap the magic ${L('e')}!`, 'اضغط على حرف e السحري');
    else if (it.mode === 'listen') q.say(`Listen. Which word do you hear? ${spokenTarget}.`, 'استمع، أي كلمة سمعت؟');
    else q.say(`Listen, then type the word. ${spokenTarget}.`, 'استمع ثم اكتب الكلمة');
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [i, items]);

  function next(ok: boolean, verdict: 'correct' | 'close' | 'wrong') {
    q.logAttempt('Magic e', `${pair.short}/${pair.long}`, ok, { verdict });
    q.addStars(ok ? 2 : 1);
    setTimeout(() => {
      if (i < items.length - 1) setI(i + 1);
      else {
        const shown = items
          .slice(-3)
          .map((x) => `${x.pair.short} → ${x.pair.long}`)
          .join(', ');
        q.bookTask('Magic e', `Write these pairs in your book and draw a magic wand over each e: ${shown}`, () => {
          q.questDone('magic');
          q.confetti();
          setItems(makeRound());
          setI(0);
        });
      }
    }, 1400);
  }

  function addE() {
    if (added) return;
    setAdded(true);
    // The long vowel says its own name; say each letter by name so the child hears the change.
    q.say(
      `${pair.short}. Now ${pair.long}! The magic ${L('e')} makes the ${L(pair.vowel)} say its name: ${L(pair.vowel)}.`,
      'الحرف e السحري يجعل الحرف يقول اسمه',
    );
    next(true, 'correct');
  }

  function choose(which: 'short' | 'long') {
    if (picked) return;
    setPicked(which);
    const ok = which === it.target;
    if (ok) {
      q.praise(`${spokenTarget}. ${it.target === 'long' ? `The magic ${L('e')} makes the ${L(pair.vowel)} say its name.` : ''}`);
      next(tries.current === 0, 'correct');
    } else {
      tries.current++;
      q.say(`Listen again. ${spokenTarget}. Does it end with a magic ${L('e')}?`, 'استمع مرة أخرى');
      setTimeout(() => setPicked(''), 900);
    }
  }

  function check() {
    if (!value.trim() || state === 'okb') return;
    tries.current++;
    const v = checkTypedAnswer(value, [spokenTarget]);
    if (v === 'correct') {
      setState('okb');
      q.praise(`${spokenTarget}.`);
      next(tries.current === 1, 'correct');
    } else if (v === 'close') {
      setState('near');
      q.say(it.target === 'long' ? `So close! Does it need a magic ${L('e')}?` : 'So close! Check each letter.', 'قريب جداً');
    } else {
      setState('nob');
      q.say(tries.current >= 2 ? `It is spelled ${spellOut(spokenTarget)}. Type it to practise.` : 'Not quite. Try once more.', 'حاول مرة أخرى');
    }
  }

  const dots = useMemo(() => items.map((_, k) => (k < i ? 'done' : k === i ? 'now' : '')), [items, i]);

  return (
    <div className="card magic">
      <div className="progdots" aria-label={`Word ${i + 1} of ${items.length}`}>
        {dots.map((d, k) => (
          <span key={k} className={d} />
        ))}
      </div>

      {it.mode === 'add' && (
        <>
          <Word w={added ? pair.long : pair.short} magic={added} pop />
          <p className="bigsay">{added ? `${pair.vowel} says "${vowelSays}"` : 'Short sound'}</p>
          <button className="btn sun magicbtn" onClick={addE} disabled={added}>
            ✨ Add the magic <b>e</b>
          </button>
          <button className="btn plain" onClick={() => q.speak(added ? pair.long : pair.short)}>
            Hear it
          </button>
        </>
      )}

      {it.mode === 'listen' && (
        <>
          <button className="btn sun" onClick={() => q.speak(spokenTarget)}>
            Hear the word again
          </button>
          <div className="opts">
            {(['short', 'long'] as const).map((k) => (
              <button
                key={k}
                className={`opt${picked === k ? (k === it.target ? ' right' : ' wrong') : ''}`}
                onClick={() => choose(k)}
              >
                <Word w={k === 'long' ? pair.long : pair.short} magic={k === 'long'} />
              </button>
            ))}
          </div>
        </>
      )}

      {it.mode === 'type' && (
        <>
          <button className="btn sun" onClick={() => q.speak(spokenTarget)}>
            Hear the word again
          </button>
          <input
            className={`typein ${state}`}
            value={value}
            disabled={state === 'okb'}
            onChange={(e) => setValue(e.target.value)}
            onKeyDown={(e) => e.key === 'Enter' && check()}
            autoComplete="off"
            autoCapitalize="off"
            autoCorrect="off"
            spellCheck={false}
            aria-label="Type the word you hear"
            placeholder="type here"
          />
          <button className="btn" onClick={check} disabled={state === 'okb'}>
            Check
          </button>
        </>
      )}
    </div>
  );
}
