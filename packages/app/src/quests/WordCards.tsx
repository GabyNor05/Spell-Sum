import { useEffect, useRef, useState } from 'react';
import { HELP_NAME, PICTURE_WORDS } from '@wq/content';
import { useQuest } from '../AppContext';
import { Icon } from '../components/art';
import { shuffle } from '../services/random';

export function WordCards() {
  const q = useQuest();
  const [deck, setDeck] = useState(() => shuffle(PICTURE_WORDS).slice(0, 8));
  const [i, setI] = useState(0);
  const [flipped, setFlipped] = useState(false);
  const [showHelp, setShowHelp] = useState(false);
  const start = useRef<{ x: number; y: number } | null>(null);
  const w = deck[i];

  useEffect(() => {
    q.say('Tap the card to see the word!', 'اضغط على البطاقة لترى الكلمة');
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  function flip() {
    const next = !flipped;
    setFlipped(next);
    if (next) {
      q.speak(w.en);
      q.say(`This is a ${w.en}!`, `هذا ${w.translations.ar}`);
    }
  }

  function go(dir: 1 | -1) {
    if (dir > 0 && i === deck.length - 1) {
      q.questDone('cards');
      q.addStars(3);
      q.confetti();
      q.bookTask('Word cards', `Draw and label 3 of these: ${deck.slice(0, 3).map((d) => d.en).join(', ')}`, () => {
        setDeck(shuffle(PICTURE_WORDS).slice(0, 8));
        setI(0);
        setFlipped(false);
        setShowHelp(false);
      });
      return;
    }
    if (dir < 0 && i === 0) return;
    setI(i + dir);
    setFlipped(false);
    setShowHelp(false);
  }

  return (
    <>
      <div
        className="deck"
        onPointerDown={(e) => {
          if ((e.target as HTMLElement).closest('button')) return;
          start.current = { x: e.clientX, y: e.clientY };
        }}
        onPointerUp={(e) => {
          if (!start.current) return;
          const dx = e.clientX - start.current.x;
          const dy = e.clientY - start.current.y;
          start.current = null;
          if (Math.abs(dx) > 60 && Math.abs(dx) > Math.abs(dy)) go(dx < 0 ? 1 : -1);
          else if (Math.abs(dx) < 12 && Math.abs(dy) < 12) flip();
        }}
        onPointerCancel={() => (start.current = null)}
      >
        <div className={`flip${flipped ? ' on' : ''}`}>
          <div className="face front">
            <div className="pic">{w.emoji}</div>
            <div className="tip">Tap to flip</div>
          </div>
          <div className="face back">
            <div style={{ fontSize: 56 }}>{w.emoji}</div>
            <div className="w">{w.en}</div>
            {showHelp && q.help && (
              <div className={`helpword${q.help === 'ar' ? ' ar' : ''}`} lang={q.help}>
                {w.translations[q.help]}
              </div>
            )}
            <div className="row">
              <button className="btn sm" onClick={() => q.speak(w.en)}>
                <Icon name="speaker" size={20} /> Say it
              </button>
              {q.help && (
                <button
                  className="btn sm plain"
                  onClick={() => {
                    const next = !showHelp;
                    setShowHelp(next);
                    if (next) q.speakHelp(w.translations[q.help!]);
                  }}
                >
                  <Icon name="globe" size={20} /> {HELP_NAME[q.help]}
                </button>
              )}
            </div>
          </div>
        </div>
      </div>
      <div className="dots">
        {deck.map((d, k) => (
          <i key={d.id} className={k === i ? 'on' : undefined} />
        ))}
      </div>
      <div className="row">
        <button className="btn plain" disabled={i === 0} onClick={() => go(-1)}>
          Back
        </button>
        <button className="btn" onClick={() => go(1)}>
          {i === deck.length - 1 ? 'Finish' : 'Next'}
        </button>
      </div>
    </>
  );
}
