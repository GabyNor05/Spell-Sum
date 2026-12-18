import { STICKERS, STICKER_EVERY, stickersEarned } from '@wq/content';
import { Buddy, StarIcon, UiIcon } from './components/art';
import type { Learner } from './services/store';
import { store } from './services/store';

export type Tab = 'home' | 'homework' | 'stickers' | 'me';

const TABS: { id: Tab; label: string; icon: 'Home' | 'Book' | 'Star' | 'Me' }[] = [
  { id: 'home', label: 'Play', icon: 'Home' },
  { id: 'homework', label: 'Homework', icon: 'Book' },
  { id: 'stickers', label: 'Stickers', icon: 'Star' },
  { id: 'me', label: 'Me', icon: 'Me' },
];

/** The bottom navigation bar, like any app. */
export function TabBar({ tab, onTab, todo }: { tab: Tab; onTab: (t: Tab) => void; todo: number }) {
  return (
    <nav className="tabbar" aria-label="Main">
      {TABS.map((t) => (
        <button key={t.id} className={tab === t.id ? 'on' : ''} aria-current={tab === t.id ? 'page' : undefined} onClick={() => onTab(t.id)}>
          <span className="tabicon">
            <UiIcon name={t.icon} size={30} />
            {t.id === 'homework' && todo > 0 && (
              <b className="dot" aria-label={`${todo} to do`}>
                {todo}
              </b>
            )}
          </span>
          <span>{t.label}</span>
        </button>
      ))}
    </nav>
  );
}

/** The sticker book: one sticker for every few stars. */
export function StickerBook({ learner, speak }: { learner: Learner; speak: (t: string) => void }) {
  const earned = stickersEarned(learner.stars);
  const into = learner.stars % STICKER_EVERY;
  const full = earned >= STICKERS.length;
  return (
    <section className="screen">
      <h1 className="hero">My sticker book</h1>
      <div className="card stickprog">
        {full ? (
          <b>You got every sticker! Amazing!</b>
        ) : (
          <>
            <div className="small">
              <b>{STICKER_EVERY - into}</b> more star{STICKER_EVERY - into === 1 ? '' : 's'} to your next sticker
            </div>
            <div className="meter" role="progressbar" aria-valuemin={0} aria-valuemax={STICKER_EVERY} aria-valuenow={into}>
              <i style={{ width: `${(into / STICKER_EVERY) * 100}%` }} />
            </div>
          </>
        )}
        <div className="small">
          <StarIcon /> {learner.stars} stars · {earned} of {STICKERS.length} stickers
        </div>
      </div>
      <div className="stickergrid">
        {STICKERS.map((s, i) =>
          i < earned ? (
            <button key={s.id} className="sticker got" onClick={() => speak(s.name)} aria-label={s.name}>
              <span className="semoji">{s.emoji}</span>
              <span>{s.name}</span>
            </button>
          ) : (
            <div key={s.id} className="sticker lock" aria-label="Not yet">
              <span className="semoji">?</span>
              <span>{i === earned ? 'Next!' : ''}</span>
            </div>
          ),
        )}
      </div>
    </section>
  );
}

/** "Me": who's playing, settings that matter to a child, and the way to send progress. */
export function MeTab({
  learner,
  autoRead,
  onToggleRead,
  onSend,
  onSwitch,
  hasHomework,
}: {
  learner: Learner;
  autoRead: boolean;
  onToggleRead: () => void;
  onSend: () => void;
  onSwitch: () => void;
  hasHomework: boolean;
}) {
  const photos = store.photosFor(learner.id);
  const again = photos.filter((p) => p.review === 'again').length;
  const good = photos.filter((p) => p.review === 'good').length;
  return (
    <section className="screen narrow">
      <div className="mecard card">
        <Buddy id={learner.buddy} size={96} />
        <div>
          <h1>{learner.name}</h1>
          <div className="small">Grade {learner.grade}</div>
          <div className="small">
            <StarIcon /> {learner.stars} stars · {stickersEarned(learner.stars)} stickers
          </div>
        </div>
      </div>
      {again > 0 && (
        <div className="notice" role="status">
          <div className="grow">
            <b>Please write {again === 1 ? 'one page' : `${again} pages`} again</b>
            <span>Your tutor looked at your photos.</span>
          </div>
        </div>
      )}
      {good > 0 && <p className="small">Your tutor liked {good} of your photos. 🌟</p>}
      <button className="btn plain" aria-pressed={autoRead} onClick={onToggleRead}>
        <UiIcon name="Hear it" size={24} /> Read to me: {autoRead ? 'on' : 'off'}
      </button>
      {hasHomework && (
        <button className="btn plain" onClick={onSend}>
          <UiIcon name="Send" size={24} /> Send progress to my tutor
        </button>
      )}
      <button className="btn" onClick={onSwitch}>
        Finish / who's next?
      </button>
    </section>
  );
}
