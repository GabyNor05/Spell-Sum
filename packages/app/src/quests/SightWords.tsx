import { useEffect, useRef, useState } from 'react';
import { SIGHT_WORD_EXAMPLES, SIGHT_WORD_LEVELS } from '@wq/content';
import { useQuest } from '../AppContext';
import { Icon } from '../components/art';
import { shuffle } from '../services/random';

function escapeRe(s: string) {
  return s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

export function SightWords() {
  const q = useQuest();
  const [level, setLevelState] = useState<number>(() => Math.min(q.pref<number>('swLevel', 0), SIGHT_WORD_LEVELS.length - 1));
  const [mode, setMode] = useState<'read' | 'find'>('read');
  const words = SIGHT_WORD_LEVELS[level].words;

  const setLevel = (i: number) => {
    setLevelState(i);
    q.setPref('swLevel', i);
  };

  return (
    <>
      <div className="chips" role="group" aria-label="Level">
        {SIGHT_WORD_LEVELS.map((L, i) => (
          <button key={L.name} className="chip" aria-pressed={i === level} onClick={() => setLevel(i)}>
            {L.name}
            <small>{L.grade}</small>
          </button>
        ))}
      </div>
      <div className="tabs" role="tablist">
        <button role="tab" aria-selected={mode === 'read'} onClick={() => setMode('read')}>
          Read to me
        </button>
        <button role="tab" aria-selected={mode === 'find'} onClick={() => setMode('find')}>
          Listen &amp; find
        </button>
      </div>
      {mode === 'read' ? <ReadToMe key={`r${level}`} words={words} /> : <ListenFind key={`f${level}`} words={words} />}
    </>
  );
}

function ReadToMe({ words }: { words: string[] }) {
  const q = useQuest();
  const [list, setList] = useState(() => shuffle(words));
  const [i, setI] = useState(0);
  const [yes, setYes] = useState<string[]>([]);
  const [no, setNo] = useState<string[]>([]);
  const [showEx, setShowEx] = useState(false);
  const [done, setDone] = useState(false);
  const busy = useRef(false);

  useEffect(() => {
    q.say('Read each word out loud.', 'اقرأ كل كلمة بصوت عالٍ');
    q.markItem();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const word = list[i];
  const example = SIGHT_WORD_EXAMPLES[word];

  function mark(ok: boolean) {
    if (busy.current || done) return;
    busy.current = true;
    q.logAttempt('Sight words', word, ok, { by: 'tutor' });
    const nextYes = ok ? [...yes, word] : yes;
    const nextNo = ok ? no : [...no, word];
    setYes(nextYes);
    setNo(nextNo);
    if (ok) {
      q.addStars(1);
      q.praise();
    } else {
      q.say(`That's okay. Listen: ${word}`, 'لا بأس، استمع');
      q.speak(word);
    }
    setTimeout(
      () => {
        busy.current = false;
        setShowEx(false);
        if (i < list.length - 1) {
          setI(i + 1);
          q.markItem();
        } else {
          setDone(true);
          q.questDone('sight');
          const forBook = (nextNo.length ? nextNo : nextYes).slice(0, 3);
          q.bookTask('Sight words', `Rainbow-write: ${forBook.join(', ')}`);
        }
      },
      ok ? 250 : 900,
    );
  }

  function restart(fromList: string[]) {
    setList(shuffle(fromList));
    setI(0);
    setYes([]);
    setNo([]);
    setDone(false);
    setShowEx(false);
    q.markItem();
  }

  if (done) {
    return (
      <div className="card">
        <h3>
          Read {yes.length} of {list.length} words
        </h3>
        {no.length > 0 && (
          <>
            <div className="tip">Not yet</div>
            <div className="wchips">{no.map((w) => <span key={w}>{w}</span>)}</div>
          </>
        )}
        {yes.length > 0 && (
          <>
            <div className="tip">Knows</div>
            <div className="wchips good">{yes.map((w) => <span key={w}>{w}</span>)}</div>
          </>
        )}
        <div className="row">
          {no.length > 0 && (
            <button className="btn" onClick={() => restart(no)}>
              Practise not-yet words
            </button>
          )}
          <button className="btn plain" onClick={() => restart(words)}>
            Start again
          </button>
        </div>
      </div>
    );
  }

  const exampleHtml = example
    ? example.replace(new RegExp(`\\b(${escapeRe(word)})\\b`, word === 'I' ? '' : 'i'), '<mark>$1</mark>')
    : '';

  return (
    <>
      <div className="card sun">
        <div className="count">
          Word {i + 1} of {list.length}
        </div>
        <div className="bigword">{word}</div>
        {showEx && example && <div className="example" dangerouslySetInnerHTML={{ __html: exampleHtml }} />}
        <div className="row">
          <button className="btn sm" onClick={() => q.speak(word)}>
            <Icon name="speaker" size={20} /> Hear it
          </button>
          <button
            className="btn sm plain"
            disabled={!example}
            onClick={() => {
              setShowEx(true);
              q.speak(example);
            }}
          >
            In a sentence
          </button>
        </div>
      </div>
      <div className="tip">Learner reads it out loud. Tutor taps:</div>
      <div className="mark2">
        <button className="btn coral" onClick={() => mark(false)}>
          Not yet
        </button>
        <button className="btn lime" onClick={() => mark(true)}>
          Said it
        </button>
      </div>
    </>
  );
}

function ListenFind({ words }: { words: string[] }) {
  const q = useQuest();
  const [rounds, setRounds] = useState(() => shuffle(words).slice(0, Math.min(10, words.length)));
  const [r, setR] = useState(0);
  const [picked, setPicked] = useState<Record<string, 'ok' | 'no'>>({});
  const wrong = useRef(false);
  const locked = useRef(false);
  const target = rounds[r];
  const [options, setOptions] = useState<string[]>([]);

  useEffect(() => {
    q.say('Listen, then tap the word.', 'استمع واضغط على الكلمة');
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    setOptions(shuffle([target, ...shuffle(words.filter((w) => w !== target)).slice(0, 3)]));
    setPicked({});
    wrong.current = false;
    locked.current = false;
    q.markItem();
    const t = setTimeout(() => q.speak(target), 350);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [r, rounds]);

  function tap(o: string) {
    if (locked.current) return;
    if (o === target) {
      locked.current = true;
      setPicked((p) => ({ ...p, [o]: 'ok' }));
      q.logAttempt('Sight words (listening)', target, !wrong.current);
      if (!wrong.current) q.addStars(1);
      q.praise(`That says "${o}".`);
      setTimeout(() => {
        if (r < rounds.length - 1) setR(r + 1);
        else {
          q.questDone('sight');
          q.confetti();
          q.bookTask('Sight words', `Write each word you heard: ${rounds.slice(0, 4).join(', ')}`, () => {
            setRounds(shuffle(words).slice(0, Math.min(10, words.length)));
            setR(0);
          });
        }
      }, 1000);
    } else {
      wrong.current = true;
      setPicked((p) => ({ ...p, [o]: 'no' }));
      q.say('Not that one. Listen again.', 'استمع مرة أخرى');
      q.speak(target);
    }
  }

  return (
    <div className="card">
      <div className="count">
        Round {r + 1} of {rounds.length}
      </div>
      <button className="listen" aria-label="Hear the word again" onClick={() => q.speak(target)}>
        <Icon name="speaker" size={42} />
      </button>
      <div className="tip">Listen, then tap the word.</div>
      <div className="find">
        {options.map((o) => (
          <button key={o} className={picked[o]} onClick={() => tap(o)}>
            {o}
          </button>
        ))}
      </div>
    </div>
  );
}
