import { useEffect, useRef, useState, type PointerEvent as RPointerEvent } from 'react';
import { useQuest } from '../AppContext';
import { Icon } from '../components/art';
import { pick, rint, shuffle } from '../services/random';

type Level = 'hour' | 'half' | 'quarter' | 'five';
type Mode = 'read' | 'digital' | 'set' | 'play';

const HOURS = ['twelve', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten', 'eleven'];
const MINS: Record<number, string> = { 5: 'five', 10: 'ten', 15: 'quarter', 20: 'twenty', 25: 'twenty-five', 30: 'half' };
const ROUNDS = 6;

/** "half past three", "twenty-five to four", "seven o'clock" */
export function clockLabel(h: number, m: number) {
  const cur = HOURS[h % 12];
  const next = HOURS[(h + 1) % 12];
  if (m === 0) return `${cur} o'clock`;
  if (m <= 30) return `${MINS[m]} past ${cur}`;
  return `${MINS[60 - m]} to ${next}`;
}

export function digital(h: number, m: number) {
  return `${h}:${String(m).padStart(2, '0')}`;
}

function minuteSteps(level: Level) {
  if (level === 'hour') return [0];
  if (level === 'half') return [0, 30];
  if (level === 'quarter') return [0, 15, 30, 45];
  return Array.from({ length: 12 }, (_, i) => i * 5);
}

function randTime(level: Level) {
  return { h: rint(1, 12), m: pick(minuteSteps(level)) };
}

function makeRound(level: Level, fmt: (h: number, m: number) => string) {
  const t = randTime(level);
  const right = fmt(t.h, t.m);
  const opts = [right];
  for (let guard = 0; opts.length < 3 && guard < 80; guard++) {
    // Near misses teach more: same hour with another minute, or the hour either side.
    const o = guard % 2 ? { h: t.h, m: pick(minuteSteps(level)) } : { h: ((t.h + pick([-1, 1, 6]) + 11) % 12) + 1, m: t.m };
    const l = fmt(o.h, o.m);
    if (!opts.includes(l)) opts.push(l);
  }
  for (let guard = 0; opts.length < 3 && guard < 50; guard++) {
    const o = randTime(level);
    const l = fmt(o.h, o.m);
    if (!opts.includes(l)) opts.push(l);
  }
  return { ...t, right, options: shuffle(opts) };
}

const R = 92;
function pt(angleDeg: number, r: number) {
  const a = (angleDeg * Math.PI) / 180;
  return { x: 100 + r * Math.sin(a), y: 100 - r * Math.cos(a) };
}

export function ClockFace({
  h,
  m,
  showMinutes,
  step = 5,
  onChange,
  onRelease,
}: {
  h: number;
  m: number;
  showMinutes?: boolean;
  step?: number;
  onChange?: (h: number, m: number) => void;
  onRelease?: () => void;
}) {
  const svgRef = useRef<SVGSVGElement>(null);
  const drag = useRef<null | 'hour' | 'minute'>(null);
  const last = useRef({ h, m });
  last.current = { h, m };
  const hourAngle = ((h % 12) + m / 60) * 30;
  const minAngle = m * 6;
  const hp = pt(hourAngle, 46);
  const mp = pt(minAngle, 80);
  // Minute numbers sit outside the rim, so the face grows a little when they show.
  const vb = showMinutes ? { x: -20, w: 240 } : { x: 0, w: 200 };

  function angleOf(e: RPointerEvent) {
    const box = svgRef.current!.getBoundingClientRect();
    const x = ((e.clientX - box.left) / box.width) * vb.w + vb.x - 100;
    const y = ((e.clientY - box.top) / box.height) * vb.w + vb.x - 100;
    return { ang: ((Math.atan2(x, -y) * 180) / Math.PI + 360) % 360, dist: Math.hypot(x, y) };
  }

  function move(e: RPointerEvent) {
    if (!drag.current || !onChange) return;
    const { ang } = angleOf(e);
    const cur = last.current;
    if (drag.current === 'minute') {
      let nm = (Math.round(ang / 6 / step) * step) % 60;
      let nh = cur.h;
      if (cur.m >= 45 && nm <= 15 && nm !== cur.m) nh = (cur.h % 12) + 1; // went forward past 12
      else if (cur.m <= 15 && nm >= 45 && nm !== cur.m) nh = ((cur.h + 10) % 12) + 1; // went back past 12
      if (nm !== cur.m || nh !== cur.h) onChange(nh, nm);
    } else {
      const nh = Math.round(ang / 30) % 12 || 12;
      if (nh !== cur.h) onChange(nh, cur.m);
    }
  }

  function down(e: RPointerEvent) {
    if (!onChange) return;
    const { ang, dist } = angleOf(e);
    const diff = (a: number, b: number) => Math.min(Math.abs(a - b), 360 - Math.abs(a - b));
    // Near the centre or close to the hour hand's angle: move the hour hand. Otherwise the minute hand.
    const nearHour = dist < 58 && diff(ang, hourAngle) < diff(ang, minAngle) + 10;
    drag.current = nearHour ? 'hour' : 'minute';
    (e.target as Element).setPointerCapture?.(e.pointerId);
    move(e);
  }

  function up() {
    if (drag.current) onRelease?.();
    drag.current = null;
  }

  return (
    <svg
      ref={svgRef}
      className={`clock${onChange ? ' live' : ''}`}
      viewBox={`${vb.x} ${vb.x} ${vb.w} ${vb.w}`}
      role="img"
      aria-label={`Clock showing ${clockLabel(h, m)}`}
      onPointerDown={down}
      onPointerMove={move}
      onPointerUp={up}
      onPointerCancel={up}
    >
      <circle cx="100" cy="100" r={R} fill="#FFFFFF" stroke="#1B2547" strokeWidth="6" />
      {Array.from({ length: 60 }, (_, t) => {
        const a = pt(t * 6, t % 5 === 0 ? 81 : 86);
        const b = pt(t * 6, 89);
        return <line key={t} x1={a.x} y1={a.y} x2={b.x} y2={b.y} stroke="#1B2547" strokeWidth={t % 5 === 0 ? 2.6 : 1} strokeLinecap="round" />;
      })}
      <line x1="100" y1="100" x2={mp.x} y2={mp.y} stroke="#CF8670" strokeWidth="6" strokeLinecap="round" />
      <line x1="100" y1="100" x2={hp.x} y2={hp.y} stroke="#3B57A6" strokeWidth="10" strokeLinecap="round" />
      {Array.from({ length: 12 }, (_, k) => {
        const n = k + 1;
        const p = pt(n * 30, 68);
        return (
          <text key={n} x={p.x} y={p.y + 8} textAnchor="middle" className="clock-num halo" fontSize="23" fill="#1B2547">
            {n}
          </text>
        );
      })}
      {showMinutes &&
        Array.from({ length: 12 }, (_, k) => {
          const p = pt(k * 30, 108);
          return (
            <text key={k} x={p.x} y={p.y + 4.5} textAnchor="middle" className="clock-num" fontSize="13" fill="#B0573F">
              {String(k * 5).padStart(2, '0')}
            </text>
          );
        })}
      {onChange && (
        <>
          <circle cx={mp.x} cy={mp.y} r="8" fill="#CF8670" stroke="#fff" strokeWidth="2.5" />
          <circle cx={hp.x} cy={hp.y} r="9" fill="#3B57A6" stroke="#fff" strokeWidth="2.5" />
        </>
      )}
      <circle cx="100" cy="100" r="7" fill="#1B2547" />
    </svg>
  );
}

function Legend() {
  return (
    <div className="legend">
      <span>
        <i style={{ background: '#3B57A6' }} /> Short hand: hours
      </span>
      <span>
        <i style={{ background: '#CF8670' }} /> Long hand: minutes
      </span>
    </div>
  );
}

const MODES: [Mode, string, string][] = [
  ['read', 'Read it', 'Pick the words'],
  ['digital', 'Digital', 'Pick the numbers'],
  ['set', 'Set it', 'Move the hands'],
  ['play', 'Play', 'Explore the clock'],
];
const LEVELS: [Level, string][] = [
  ['hour', "O'clock"],
  ['half', 'Half past'],
  ['quarter', 'Quarter past / to'],
  ['five', '5 minutes'],
];

export function Clock() {
  const q = useQuest();
  const [mode, setModeState] = useState<Mode>(() => q.pref('ckMode', 'read') as Mode);
  const [level, setLevelState] = useState<Level>(() => q.pref('ckLevel', 'hour') as Level);
  const [round, setRound] = useState(0);
  const fmt = (m: Mode) => (m === 'digital' ? digital : clockLabel);
  const [item, setItem] = useState(() => makeRound(level, fmt(mode)));
  const [picked, setPicked] = useState<Record<string, 'ok' | 'no'>>({});
  const [hand, setHand] = useState({ h: 12, m: 0 });
  const [setResult, setSetResult] = useState<'' | 'ok' | 'no'>('');
  const wrong = useRef(false);
  const busy = useRef(false);
  const timer = useRef<number | undefined>(undefined);
  const live = useRef({ mode, level, round });
  live.current = { mode, level, round };
  useEffect(() => () => window.clearTimeout(timer.current), []);
  const step = level === 'five' ? 5 : level === 'quarter' ? 15 : level === 'half' ? 30 : 60;

  function prompt(m: Mode, it: { h: number; m: number }) {
    if (m === 'set') q.say(`Show me ${clockLabel(it.h, it.m)}.`, 'حرّك العقارب');
    else if (m === 'play') q.say('Move the hands. I will say the time.', 'حرّك العقارب');
    else if (m === 'digital') q.say('Which numbers show the same time?', 'كم الساعة؟');
    else q.say('What time does the clock show?', 'كم الساعة؟');
  }

  function fresh(m: Mode, l: Level, r: number) {
    window.clearTimeout(timer.current);
    const it = makeRound(l, fmt(m));
    setItem(it);
    setRound(r);
    setPicked({});
    setHand({ h: 12, m: 0 });
    setSetResult('');
    wrong.current = false;
    busy.current = false;
    q.markItem();
    prompt(m, it);
  }

  useEffect(() => {
    fresh(mode, level, 0);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  function setMode(m: Mode) {
    setModeState(m);
    q.setPref('ckMode', m);
    fresh(m, level, 0);
  }
  function setLevel(l: Level) {
    setLevelState(l);
    q.setPref('ckLevel', l);
    fresh(mode, l, 0);
  }

  function next() {
    window.clearTimeout(timer.current);
    timer.current = window.setTimeout(() => {
      const { mode: m, level: l, round: r } = live.current;
      if (r < ROUNDS - 1) fresh(m, l, r + 1);
      else {
        q.questDone('clock');
        q.confetti();
        const t = randTime(l);
        q.bookTask('Telling time', `Draw a clock showing ${clockLabel(t.h, t.m)}`, () => fresh(live.current.mode, live.current.level, 0));
      }
    }, 1500);
  }

  function win() {
    busy.current = true;
    q.logAttempt('Telling time', `${mode}: ${clockLabel(item.h, item.m)}`, !wrong.current);
    if (!wrong.current) q.addStars(1);
    q.praise(`It's ${clockLabel(item.h, item.m)}.`);
    next();
  }

  function tap(o: string) {
    if (busy.current) return;
    if (o === item.right) {
      setPicked((p) => ({ ...p, [o]: 'ok' }));
      win();
    } else {
      wrong.current = true;
      setPicked((p) => ({ ...p, [o]: 'no' }));
      q.say('Look at the short hand first. It shows the hour.', 'انظر إلى العقرب القصير');
    }
  }

  function check() {
    if (busy.current) return;
    if (hand.h === item.h && hand.m === item.m) {
      setSetResult('ok');
      win();
      return;
    }
    wrong.current = true;
    setSetResult('no');
    if (hand.m !== item.m) q.say(`Nearly! Move the long hand. It should point to ${item.m === 0 ? 'the 12' : `the ${item.m / 5}`}.`, 'حرّك العقرب الطويل');
    else q.say('Nearly! Now move the short hand to the right hour.', 'حرّك العقرب القصير');
  }

  function nudge(dh: number, dm: number) {
    setSetResult('');
    setHand(({ h, m }) => {
      let nm = m + dm;
      let nh = h + dh;
      if (nm >= 60) {
        nm -= 60;
        nh += 1;
      }
      if (nm < 0) {
        nm += 60;
        nh -= 1;
      }
      nh = ((nh - 1 + 120) % 12) + 1;
      return { h: nh, m: nm };
    });
  }

  const showMinutes = level === 'five' || mode === 'play';
  const label = clockLabel(item.h, item.m);

  return (
    <>
      <div className="chips" role="group" aria-label="How to practise">
        {MODES.map(([m, name, sub]) => (
          <button key={m} className="chip" aria-pressed={m === mode} onClick={() => setMode(m)}>
            {name}
            <small>{sub}</small>
          </button>
        ))}
      </div>
      {mode !== 'play' && (
        <div className="chips" role="group" aria-label="Level">
          {LEVELS.map(([l, name]) => (
            <button key={l} className="chip" aria-pressed={l === level} onClick={() => setLevel(l)}>
              {name}
            </button>
          ))}
        </div>
      )}

      {mode === 'play' ? (
        <div className="card">
          <ClockFace h={hand.h} m={hand.m} showMinutes step={5} onChange={(h, m) => setHand({ h, m })} onRelease={() => q.speak(`It's ${clockLabel(hand.h, hand.m)}`)} />
          <Legend />
          <div className="readout">
            <div className="dig">{digital(hand.h, hand.m)}</div>
            <div className="words">{clockLabel(hand.h, hand.m)}</div>
            <button className="btn sun" onClick={() => q.speak(`It's ${clockLabel(hand.h, hand.m)}`)}>
              <Icon name="speaker" size={24} /> Hear it
            </button>
          </div>
          <p className="tip">Drag the long hand round and watch the short hand move too.</p>
        </div>
      ) : mode === 'set' ? (
        <div className="card">
          <div className="count">
            Round {round + 1} of {ROUNDS}
          </div>
          <div className="target">
            Show me <b>{label}</b>
            <button className="hear" aria-label={`Hear: ${label}`} onClick={() => q.speak(`Show me ${label}`)}>
              <Icon name="speaker" size={26} />
            </button>
          </div>
          {level !== 'hour' && <div className="dig small-dig">{digital(item.h, item.m)}</div>}
          <ClockFace h={hand.h} m={hand.m} showMinutes={showMinutes} step={step === 60 ? 5 : Math.min(step, 15)} onChange={(h, m) => { setSetResult(''); setHand({ h, m }); }} />
          <Legend />
          <div className="nudges">
            <div>
              <span>Hour</span>
              <button aria-label="Hour back" onClick={() => nudge(-1, 0)}>−</button>
              <button aria-label="Hour forward" onClick={() => nudge(1, 0)}>+</button>
            </div>
            <div>
              <span>Minutes</span>
              <button aria-label="Minutes back" onClick={() => nudge(0, -(step === 60 ? 5 : Math.min(step, 15)))}>−</button>
              <button aria-label="Minutes forward" onClick={() => nudge(0, step === 60 ? 5 : Math.min(step, 15))}>+</button>
            </div>
          </div>
          <button className={`btn lime check-btn ${setResult}`} onClick={check}>
            <Icon name="check" size={24} /> Check
          </button>
        </div>
      ) : (
        <div className="card">
          <div className="count">
            Round {round + 1} of {ROUNDS}
          </div>
          <ClockFace h={item.h} m={item.m} showMinutes={showMinutes} />
          <Legend />
          <div className="opts">
            {item.options.map((o) => (
              <div key={o} className="opt">
                <button className={`ans ${mode === 'digital' ? 'digi' : ''} ${picked[o] ?? ''}`} onClick={() => tap(o)}>
                  {o}
                </button>
                <button
                  className="hear"
                  aria-label={`Hear: ${o}`}
                  onClick={() => {
                    if (mode === 'digital') {
                      const [hh, mm] = o.split(':').map(Number);
                      q.speak(clockLabel(hh, mm));
                    } else q.speak(o);
                  }}
                >
                  <Icon name="speaker" size={24} />
                </button>
              </div>
            ))}
          </div>
        </div>
      )}
    </>
  );
}
