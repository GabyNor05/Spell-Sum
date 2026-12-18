import { useEffect, useRef, useState } from 'react';
import { PICTURE_WORDS } from '@wq/content';
import { checkTypedAnswer, differingPositions } from '@wq/core';
import { useQuest } from '../AppContext';
import { shuffle } from '../services/random';

export function WhatsThis() {
  const q = useQuest();
  const [items, setItems] = useState(() => shuffle(PICTURE_WORDS).slice(0, 6));
  const [i, setI] = useState(0);
  const [value, setValue] = useState('');
  const [state, setState] = useState<'' | 'okb' | 'near' | 'nob'>('');
  const [letters, setLetters] = useState<{ ch: string; diff: boolean }[]>([]);
  const tries = useRef(0);
  const hints = useRef(0);
  const wasClose = useRef(false);
  const inputRef = useRef<HTMLInputElement>(null);
  const w = items[i];

  useEffect(() => {
    tries.current = 0;
    hints.current = 0;
    wasClose.current = false;
    setValue('');
    setState('');
    setLetters([]);
    q.markItem();
    q.say('What is this? Type the word.', 'ما هذا؟ اكتب الكلمة');
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [i, items]);

  function check() {
    if (!value.trim()) {
      inputRef.current?.focus();
      return;
    }
    tries.current++;
    const verdict = checkTypedAnswer(value, [w.en]);
    setState('');
    requestAnimationFrame(() => {
      if (verdict === 'correct') {
        setState('okb');
        q.logAttempt('Picture words (spelling)', w.en, tries.current === 1, {
          verdict: wasClose.current ? 'close' : 'correct',
          hints: hints.current,
        });
        q.addStars(tries.current === 1 && !hints.current ? 2 : 1);
        q.praise(`It's a ${w.en}.`);
        q.speak(w.en);
        setTimeout(() => {
          q.bookTask("What's this?", `Draw a ${w.en} and write the word`, () => {
            if (i < items.length - 1) setI(i + 1);
            else {
              q.questDone('guess');
              q.confetti();
              setItems(shuffle(PICTURE_WORDS).slice(0, 6));
              setI(0);
            }
          });
        }, 700);
      } else if (verdict === 'close') {
        wasClose.current = true;
        setState('near');
        const diff = new Set(differingPositions(value, w.en));
        setLetters(w.en.split('').map((ch, k) => ({ ch, diff: diff.has(k) })));
        q.say('So close! Fix the coloured letters.', 'قريب جداً! تحقق من التهجئة');
      } else {
        setState('nob');
        if (tries.current >= 2) {
          setLetters(w.en.split('').map((ch) => ({ ch, diff: false })));
          q.say(`Good try! This is a ${w.en}. Type it to practise.`, `محاولة جيدة! هذه ${w.translations.ar}`);
          q.speak(w.en);
        } else q.say('Not quite. Try once more.', 'حاول مرة أخرى');
      }
    });
  }

  function hint() {
    hints.current++;
    if (hints.current === 1) {
      setLetters(w.en.split('').map((ch, k) => ({ ch: k === 0 ? ch : '_', diff: false })));
      q.say(`It starts with "${w.en[0]}" and has ${w.en.length} letters.`, w.translations.ar);
    } else {
      q.speak(w.en);
      q.say('Listen and type what you hear.', 'استمع واكتب ما تسمع');
    }
  }

  return (
    <div className="card">
      <div style={{ fontSize: 'min(32vw,140px)', lineHeight: 1 }}>{w.emoji}</div>
      <input
        ref={inputRef}
        className={`typein ${state}`}
        value={value}
        disabled={state === 'okb'}
        onChange={(e) => setValue(e.target.value)}
        onKeyDown={(e) => e.key === 'Enter' && check()}
        autoComplete="off"
        autoCapitalize="off"
        autoCorrect="off"
        spellCheck={false}
        aria-label="Type the word"
        placeholder="type here"
      />
      <div className="letters">
        {letters.map((l, k) => (
          <span key={k} className={l.diff ? 'diff' : undefined}>
            {l.ch}
          </span>
        ))}
      </div>
      <div className="row">
        <button className="btn" onClick={check} disabled={state === 'okb'}>
          Check
        </button>
        <button className="btn plain" onClick={hint}>
          Hint
        </button>
      </div>
    </div>
  );
}
