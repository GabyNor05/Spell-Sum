import { useEffect, useMemo, useState } from 'react';
import { GLYPHS, ZONE_TIPS, startPoint, zoneOf, type Zone } from '../content/strokes';
import { useQuest } from '../AppContext';
import { PhotoCapture } from '../PhotoProof';
import { L } from '../services/speech';
import { Icon } from '../components/art';

const GAP = 16;
const SPACE = 30;
const LEFT = 84; // room for the cat
const maxRow = () => (typeof window !== 'undefined' && window.innerWidth < 620 ? 330 : 560);

interface Placed {
  ch: string;
  x: number;
  index: number;
}

function layout(text: string) {
  const rows: Placed[][] = [[]];
  let x = LEFT;
  let index = 0;
  for (const word of text.split(/\s+/).filter(Boolean)) {
    const chars = [...word].filter((c) => GLYPHS[c]);
    const w = chars.reduce((s, c) => s + GLYPHS[c]!.w + GAP, 0);
    if (x > LEFT && x + w > maxRow()) {
      rows.push([]);
      x = LEFT;
    }
    for (const c of chars) {
      rows[rows.length - 1]!.push({ ch: c, x, index: index++ });
      x += GLYPHS[c]!.w + GAP;
    }
    x += SPACE;
  }
  return { rows: rows.filter((r) => r.length), count: index };
}

/** The cat that shows the three zones: head, tummy and tail. */
function Cat() {
  // Drawn like the school's cat-line paper: a head, a round tummy and a tail that hangs down.
  return (
    <g className="cat" aria-hidden="true">
      <path d="M20 24 L22 6 L33 14 M39 14 L50 6 L52 24" />
      <circle cx="36" cy="30" r="17" />
      <circle cx="30" cy="28" r="2" className="ink" />
      <circle cx="42" cy="28" r="2" className="ink" />
      <path d="M34 34 L36 36 L38 34 M36 36 L36 39 M33 39 Q36 42 39 39" />
      <circle cx="36" cy="70" r="20" />
      <path d="M36 90 C36 108 34 122 22 124 C14 125 12 116 19 115" />
      <text x="36" y="75" textAnchor="middle" className="catlabel">tummy</text>
      <text x="62" y="118" textAnchor="middle" className="catlabel">tail</text>
    </g>
  );
}

export function FormationBoard({
  text,
  playKey,
  slow,
  focus,
  onFocus,
}: {
  text: string;
  playKey: number;
  slow: boolean;
  focus: number | null;
  onFocus?: (i: number) => void;
}) {
  const { rows } = useMemo(() => layout(text), [text]);
  const reduce = typeof window !== 'undefined' && window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
  const per = slow ? 1.2 : 0.6;
  // Each stroke starts after the strokes before it (only the focused letter plays when one is picked).
  let clock = 0.3;
  return (
    <div className="formboard" key={playKey}>
      {rows.map((row, r) => {
        const width = Math.max(row[row.length - 1]!.x + GLYPHS[row[row.length - 1]!.ch]!.w + 12, 220);
        return (
          <svg key={r} viewBox={`0 0 ${width} 140`} className="formrow" role="img" aria-label={`How to write ${row.map((p) => p.ch).join('')}`}>
            <rect x="0" y="10" width={width} height="40" className="band head" />
            <rect x="0" y="50" width={width} height="40" className="band tummy" />
            <rect x="0" y="90" width={width} height="40" className="band tail" />
            <line x1="0" x2={width} y1="10" y2="10" className="ln top" />
            <line x1="0" x2={width} y1="50" y2="50" className="ln mid" />
            <line x1="0" x2={width} y1="90" y2="90" className="ln base" />
            <line x1="0" x2={width} y1="130" y2="130" className="ln top" />
            {r === 0 && <Cat />}
            {row.map((p) => {
              const g = GLYPHS[p.ch]!;
              const animate = !reduce && (focus === null || focus === p.index);
              return (
                <g key={p.index} transform={`translate(${p.x} 0)`} onClick={() => onFocus?.(p.index)} className="glyph">
                  <rect x="-6" y="0" width={g.w + 12} height="140" fill="transparent" />
                  {g.strokes.map((d, k) => (
                    <path key={`g${k}`} d={d} className="ghost" />
                  ))}
                  {g.strokes.map((d, k) => {
                    const delay = animate ? clock : 0;
                    if (animate) clock += per;
                    const sp = startPoint(d);
                    return (
                      <g key={k}>
                        <path
                          d={d}
                          pathLength={1}
                          className={`ink-stroke${animate ? ' draw' : ''}`}
                          style={animate ? { animationDelay: `${delay}s`, animationDuration: `${per}s` } : undefined}
                        />
                        <g className={animate ? 'startdot pop' : 'startdot'} style={animate ? { animationDelay: `${delay}s` } : undefined}>
                          <circle cx={sp.x} cy={sp.y} r="6.5" />
                          <text x={sp.x} y={sp.y + 3.5} textAnchor="middle">
                            {k + 1}
                          </text>
                        </g>
                      </g>
                    );
                  })}
                  {animate && (clock += 0.25) && null}
                </g>
              );
            })}
          </svg>
        );
      })}
    </div>
  );
}

const SETS: [string, string, string][] = [
  ['small', 'Small letters', 'a b c d e f g h i j k l m n o p q r s t u v w x y z'],
  ['caps', 'Capitals', 'A B C D E F G H I J K L M N O P Q R S T U V W X Y Z'],
  ['nums', 'Numbers', '0 1 2 3 4 5 6 7 8 9'],
];

export function zonesIn(text: string): Zone[] {
  const z = new Set<Zone>();
  for (const c of text) if (GLYPHS[c]) z.add(zoneOf(c));
  return (['tummy', 'tall', 'tail', 'capital', 'number'] as Zone[]).filter((x) => z.has(x));
}

/**
 * Watch-then-write: the shapes draw themselves on the cat lines, then the child copies them into their book.
 * Used as a quest (pick a set or type a word) and inside homework (the tutor's word).
 */
export function FormationPractice({ text, onDone }: { text: string; onDone?: () => void }) {
  const q = useQuest();
  const [playKey, setPlayKey] = useState(0);
  const [slow, setSlow] = useState(false);
  const [focus, setFocus] = useState<number | null>(null);
  const zones = zonesIn(text);
  const word = text.replace(/\s+/g, ' ').trim();

  useEffect(() => {
    q.markItem();
    const tips = zones.map((z) => ZONE_TIPS[z]).join(' ');
    // A short word is said as a word; single letters and numbers are said by their NAMES (ay, bee, see).
    const single = /^(\S ?)+$/.test(word) && word.split(' ').every((t) => t.length === 1);
    const what = word.length > 12 ? (single ? 'these letters' : 'these') : single ? word.split(' ').map((c) => L(c)).join(', ') : word;
    q.say(`Watch how we write ${what}. ${tips}`, 'شاهد ثم اكتب في دفترك', q.taskOpts?.read === false);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [text]);

  return (
    <div className="card formcard">
      <FormationBoard
        text={text}
        playKey={playKey}
        slow={slow}
        focus={focus}
        onFocus={(i) => {
          setFocus(i);
          setPlayKey((k) => k + 1);
          const ch = [...word].filter((c) => GLYPHS[c])[i];
          if (ch) q.speak(L(ch)); // says the letter's name, e.g. "ay"
        }}
      />
      <div className="tips">
        {zones.map((z) => (
          <div key={z} className={`tip-chip z-${z}`}>
            {ZONE_TIPS[z]}
          </div>
        ))}
        <div className="tip-chip">Green dots show where to start. Follow the numbers.</div>
      </div>
      <div className="row">
        <button
          className="btn sun"
          onClick={() => {
            setFocus(null);
            setPlayKey((k) => k + 1);
          }}
        >
          Watch again
        </button>
        <button className="btn plain" aria-pressed={slow} onClick={() => setSlow((s) => !s)}>
          Slow motion: {slow ? 'on' : 'off'}
        </button>
      </div>
      <p className="small">Tap one letter to watch just that letter.</p>
      {onDone && (
        <div className="bookstep">
          <b>Now write it in your book 3 times.</b>
          <span>Keep to the lines, like the cat.</span>
          {q.proof !== 'off' ? (
            <PhotoCapture
              label={`Letter shapes: ${word}`}
              prompt={`Write ${word} in your book`}
              onSaved={() => {
                q.logAttempt('Letter shapes', word, true);
                onDone();
              }}
            />
          ) : (
            <button
              className="btn lime"
              onClick={() => {
                q.logAttempt('Letter shapes', word, true);
                q.addStars(2);
                q.confetti();
                onDone();
              }}
            >
              <Icon name="check" size={22} /> I wrote it
            </button>
          )}
        </div>
      )}
    </div>
  );
}

/** The "Write It Right" quest on the home screen. */
export function Formation() {
  const q = useQuest();
  const [set, setSet] = useState<string>(() => q.pref<string>('fmSet', 'small'));
  const [custom, setCustom] = useState<string>(() => q.pref<string>('fmWord', ''));
  const [page, setPage] = useState(0);
  const chosen = SETS.find((s) => s[0] === set);
  const chunks = chosen ? chosen[2].split(' ').reduce<string[][]>((acc, c, i) => ((i % 4 ? acc[acc.length - 1]!.push(c) : acc.push([c])), acc), []) : [];
  const text = set === 'word' ? custom.trim() : (chunks[page % Math.max(chunks.length, 1)] ?? []).join(' ');

  return (
    <>
      <div className="chips" role="group" aria-label="What to write">
        {SETS.map(([id, name]) => (
          <button
            key={id}
            className="chip"
            aria-pressed={set === id}
            onClick={() => {
              setSet(id);
              setPage(0);
              q.setPref('fmSet', id);
            }}
          >
            {name}
          </button>
        ))}
        <button className="chip" aria-pressed={set === 'word'} onClick={() => setSet('word')}>
          My word
        </button>
      </div>
      {set === 'word' && (
        <label className="field">
          Type a word or your name
          <input
            value={custom}
            maxLength={24}
            autoCapitalize="off"
            onChange={(e) => {
              setCustom(e.target.value);
              q.setPref('fmWord', e.target.value);
            }}
          />
        </label>
      )}
      {text ? <FormationPractice text={text} onDone={() => setPage((p) => p + 1)} /> : <div className="empty">Type a word to watch it being written.</div>}
      {set !== 'word' && chunks.length > 1 && (
        <div className="row">
          <button className="btn plain" onClick={() => setPage((p) => (p - 1 + chunks.length) % chunks.length)}>
            Back
          </button>
          <span className="small">
            {(page % chunks.length) + 1} of {chunks.length}
          </span>
          <button className="btn plain" onClick={() => setPage((p) => p + 1)}>
            Next letters
          </button>
        </div>
      )}
    </>
  );
}
