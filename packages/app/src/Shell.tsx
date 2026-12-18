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
  const trans = learner.prefs.translations !== 0;
  const notify = learner.prefs.notify === 1;
  const canNotify = typeof Notification !== 'undefined';
  async function toggleNotify() {
    if (notify) return store.setPref(learner.id, 'notify', 0);
    if (canNotify && Notification.permission === 'default') {
      try {
        await Notification.requestPermission();
      } catch {
        /* ignore */
      }
    }
    store.setPref(learner.id, 'notify', 1);
  }
  return (
    <section className="screen narrow">
      <div className="mecard">
        <Buddy id={learner.buddy} size={56} />
        <div>
          <h1>{learner.name}</h1>
          <div className="small">
            Grade {learner.grade} · <StarIcon /> {learner.stars} · {stickersEarned(learner.stars)} stickers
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
      <h2 className="prefhead">Settings</h2>
      <div className="prefs">
        <Pref label="Read to me" hint="Reads every instruction aloud" on={autoRead} onToggle={onToggleRead} />
        {learner.help !== 'off' && (
          <Pref label="Show translations" hint={learner.help === 'ar' ? 'Arabic help under the words' : 'Afrikaans help under the words'} on={trans} onToggle={() => store.setPref(learner.id, 'translations', trans ? 0 : 1)} />
        )}
        <Pref label="Homework reminders" hint={canNotify ? 'Tell me when there is new homework' : 'Not available on this device'} on={notify && canNotify} onToggle={toggleNotify} disabled={!canNotify} />
      </div>
      {hasHomework && (
        <button className="btn plain sm" onClick={onSend}>
          <UiIcon name="Send" size={22} /> Send progress to my tutor
        </button>
      )}
      <button className="btn" onClick={onSwitch}>
        Finish / who's next?
      </button>
    </section>
  );
}

function Pref({ label, hint, on, onToggle, disabled }: { label: string; hint: string; on: boolean; onToggle: () => void; disabled?: boolean }) {
  return (
    <button className="prefrow" role="switch" aria-checked={on} disabled={disabled} onClick={onToggle}>
      <span className="grow">
        <b>{label}</b>
        <small>{hint}</small>
      </span>
      <span className="switch" aria-hidden="true" />
    </button>
  );
}
