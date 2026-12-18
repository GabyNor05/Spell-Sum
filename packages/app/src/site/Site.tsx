import { useState } from 'react';
import { HeroIcon, UiIcon } from '../components/art';
import { Buddy } from '../components/art';
import { store } from '../services/store';

function Logo() {
  return (
    <span className="s-logo">
      Spell <i>&amp;</i> Sum
    </span>
  );
}

// Set this to your real address; the Contact us buttons open an email to it.
export const CONTACT_EMAIL = 'hello@spellandsum.example';
const contactHref = (about: string) => `mailto:${CONTACT_EMAIL}?subject=${encodeURIComponent(about)}`;

export function SiteNav({ onGetApp, onLogin, onHome }: { onGetApp: () => void; onLogin: () => void; onHome?: () => void }) {
  return (
    <header className="s-nav">
      <button className="s-logobtn" onClick={onHome} aria-label="Spell and Sum home">
        <Logo />
      </button>
      <nav aria-label="Main" className="s-links">
        <a href="#site-how">How it works</a>
        <a href="#site-tutors">Tutors</a>
        <a href="#site-contribute">Contributors</a>
        <a href="#site-pricing">Pricing</a>
        <a href="#site-contact">Contact</a>
      </nav>
      <div className="s-actions">
        <button className="s-btn ghost" onClick={onLogin}>
          Log in
        </button>
        <button className="s-btn" onClick={onGetApp}>
          Get the app
        </button>
      </div>
    </header>
  );
}

export function Site({ onGetApp, onLogin }: { onGetApp: () => void; onLogin: () => void }) {
  return (
    <div className="site">
      <SiteNav onGetApp={onGetApp} onLogin={onLogin} />
      <section className="s-hero s-wrap">
        <div className="s-copy">
          <p className="s-eyebrow">Reading, spelling and maths · made in South Africa</p>
          <h1>
            Learning that feels like <span className="hl">home</span>.
          </h1>
          <p className="s-lead">Kids read, spell and count with their tutor or on their own. Every word can be read aloud in English and Afrikaans, with help in Arabic and Thai.</p>
          <div className="s-row">
            <button className="s-btn big" onClick={onGetApp}>
              Get the app
            </button>
            <button className="s-btn ghost big" onClick={onLogin}>
              Log in as a tutor
            </button>
          </div>
          <p className="s-fine">7-day free trial · iPad, phone and laptop · No ads, ever</p>
        </div>
        <div className="s-phone" aria-hidden="true">
          <div className="s-ph-top">
            <Buddy id="kami" size={44} />
            <b>Howzit, Zara!</b>
          </div>
          <div className="s-ph-card">
            <div className="s-ph-word">said</div>
            <span className="s-ph-hear">
              <UiIcon name="Hear it" size={20} /> Hear it
            </span>
          </div>
          <div className="s-ph-hw">
            <UiIcon name="Star" size={24} /> New homework from your tutor
          </div>
        </div>
      </section>

      <section className="s-wrap s-sec">
        <div className="s-sechead">
          <h2>One app, four ways in</h2>
          <p className="s-lead">Pick the one that fits you. You can always switch later.</p>
        </div>
        <div className="s-grid4">
          {([
            ['Family', 't-sun', 'Families & learners', 'Learn at home with or without a tutor. Kids pick a buddy and hear every word.', 'Get the app', onGetApp, false],
            ['Tutor', 't-sky', 'Tutors', 'Set homework in a minute, then see what each child did while you weren’t there.', 'Tutor log in', onLogin, false],
            ['Contributor', 't-coral', 'Contributors', 'Teachers help write and check lessons in short batches on their phone.', 'Contributor log in', onLogin, false],
            ['Company', 't-lime', 'Companies & schools', 'One account for a team of tutors, with shared lessons and reporting.', 'Contact us', contactHref('Spell & Sum for a company or school'), true],
          ] as [string, string, string, string, string, (() => void) | string, boolean][]).map(([icon, cls, title, body, cta, act, link]) => (
            <div className={`s-card ${cls}`} key={title}>
              <HeroIcon name={icon} size={56} />
              <h3>{title}</h3>
              <p>{body}</p>
              {link ? (
                <a className="s-btn ghost block" href={act as string}>
                  {cta}
                </a>
              ) : (
                <button className="s-btn block" onClick={act as () => void}>
                  {cta}
                </button>
              )}
            </div>
          ))}
        </div>
      </section>

      <section className="s-wrap s-sec" id="site-how">
        <h2>How it works</h2>
        <ol className="s-steps">
          <li>
            <b>Your tutor adds your family</b>
            <span>Names, grades and home language.</span>
          </li>
          <li>
            <b>Type the family code once</b>
            <span>On any iPad, phone or laptop the kids use.</span>
          </li>
          <li>
            <b>Kids pick their name and learn</b>
            <span>Homework shows up with a “New homework” notice.</span>
          </li>
          <li>
            <b>Your tutor sees progress</b>
            <span>Every word, hint and book task, per child.</span>
          </li>
        </ol>
      </section>

      <section className="s-band" id="site-tutors">
        <div className="s-wrap s-split">
          <div>
            <p className="s-eyebrow light">For tutors</p>
            <h2>Holiday homework in a minute.</h2>
            <p>Type the spelling words, add letter shapes on the cat lines or any activity, choose how many days, and send. Each child sees their own list, one day at a time.</p>
            <button className="s-btn sun" onClick={onLogin}>
              Log in to the dashboard
            </button>
          </div>
          <div className="s-mini">
            {['Spelling: said, they, because', 'Letter shapes: friend', 'Telling Time'].map((t, i) => (
              <div key={t} className="s-mini-row">
                <span>{i + 1}</span>
                {t}
              </div>
            ))}
            <div className="s-mini-foot">Every day for a week · Zara, Lia</div>
          </div>
        </div>
      </section>

      <section className="s-wrap s-sec" id="site-contribute">
        <div className="s-splitcard">
          <div>
            <p className="s-eyebrow">For teachers</p>
            <h2>Built by teachers. Checked by teachers.</h2>
            <p className="s-lead">Write and review lessons in batches of about 10, around 5 minutes each. Points are paid out in June and December as a thank-you box or cash.</p>
          </div>
          <div className="s-ctas">
            <button className="s-btn big" onClick={onLogin}>
              Contributor log in
            </button>
            <a className="s-btn ghost big" href={contactHref('I would like to contribute lessons')}>
              Ask about contributing
            </a>
          </div>
        </div>
      </section>

      <section className="s-wrap s-sec" id="site-pricing">
        <div className="s-sechead">
          <h2>Priced for real tutors</h2>
          <p className="s-fine">Prices to be confirmed.</p>
        </div>
        <div className="s-grid3">
          {([
            ['Families', 'R39 / month', 'Or R349 a year · 7-day free trial', 't-lime', 'Start free trial', onGetApp, false],
            ['Tutors', 'R10 / family', 'Per family, per month · pause any month', 't-sun', 'Tutor log in', onLogin, false],
            ['Companies', 'R199 / month', 'Up to 10 tutors · 20% off with 5 contributors', 't-sky', 'Contact us', contactHref('Spell & Sum company plan'), true],
          ] as [string, string, string, string, string, (() => void) | string, boolean][]).map(([w, a, sub, c, cta, act, link]) => (
            <div className={`s-card ${c}`} key={w}>
              <p className="s-eyebrow">{w}</p>
              <div className="s-price">{a}</div>
              <p className="grow">{sub}</p>
              {link ? (
                <a className="s-btn ghost block" href={act as string}>
                  {cta}
                </a>
              ) : (
                <button className="s-btn block" onClick={act as () => void}>
                  {cta}
                </button>
              )}
            </div>
          ))}
        </div>
      </section>

      <section className="s-wrap s-sec" id="site-contact">
        <div className="s-splitcard">
          <div>
            <p className="s-eyebrow">Questions?</p>
            <h2>Talk to us.</h2>
            <p className="s-lead">Schools, companies and tutors with questions are welcome. We reply within a day or two.</p>
          </div>
          <div className="s-ctas">
            <a className="s-btn big" href={contactHref('Hello Spell & Sum')}>
              Contact us
            </a>
          </div>
        </div>
      </section>

      <section className="s-wrap s-sec">
        <div className="s-get">
          <h2>Get the app. No app store needed.</h2>
          <p>It installs straight from the browser and works offline.</p>
          <button className="s-btn big" onClick={onGetApp}>
            Get the app
          </button>
        </div>
      </section>
      <footer className="s-foot s-wrap">
        <span>© 2026 Spell &amp; Sum · Made in South Africa</span>
        <button className="s-link" onClick={onLogin}>
          Log in
        </button>
      </footer>
    </div>
  );
}

export function GetApp({ onOpen, onBack, onLogin }: { onOpen: () => void; onBack: () => void; onLogin: () => void }) {
  const [os, setOs] = useState<'ipad' | 'android' | 'laptop'>(() => (/iPad|iPhone|Macintosh/.test(navigator.userAgent) ? 'ipad' : /Android/.test(navigator.userAgent) ? 'android' : 'laptop'));
  const steps = {
    ipad: ['Open this page in Safari.', 'Tap the Share button (the square with the arrow).', 'Tap “Add to Home Screen”, then Add.', 'Open Spell & Sum from its new icon.'],
    android: ['Open this page in Chrome.', 'Tap the menu (three dots).', 'Tap “Install app”.', 'Open Spell & Sum from its new icon.'],
    laptop: ['Open this page in Chrome or Edge.', 'Click the install icon in the address bar.', 'Click Install.', 'Open Spell & Sum from your apps.'],
  }[os];
  return (
    <div className="site">
      <SiteNav onGetApp={() => undefined} onLogin={onLogin} onHome={onBack} />
      <section className="s-wrap s-sec s-narrow">
        <h1 className="s-h1">Get Spell &amp; Sum</h1>
        <p className="s-lead">It’s a web app, so it installs from your browser. Pick your device:</p>
        <div className="s-tabs" role="tablist">
          {(
            [
              ['ipad', 'iPad or iPhone'],
              ['android', 'Android'],
              ['laptop', 'Laptop'],
            ] as const
          ).map(([k, n]) => (
            <button key={k} role="tab" aria-selected={os === k} onClick={() => setOs(k)}>
              {n}
            </button>
          ))}
        </div>
        <ol className="s-install">
          {steps.map((s) => (
            <li key={s}>{s}</li>
          ))}
        </ol>
        <div className="s-note">In this preview it can’t install from the claude.ai link, so just open it here.</div>
        <button className="s-btn big" onClick={onOpen}>
          Open Spell &amp; Sum
        </button>
      </section>
    </div>
  );
}

export function Login({ onTutor, onContributor, onBack }: { onTutor: () => void; onContributor: () => void; onBack: () => void }) {
  const [role, setRole] = useState<'tutor' | 'contributor' | 'company'>('tutor');
  const [email, setEmail] = useState('gabynorris616@gmail.com');
  const [pw, setPw] = useState('12345');
  const [err, setErr] = useState('');
  return (
    <div className="site">
      <SiteNav onGetApp={onBack} onLogin={() => undefined} onHome={onBack} />
      <section className="s-wrap s-sec s-narrow">
        <form
          className="s-login"
          onSubmit={(e) => {
            e.preventDefault();
            if (!email.includes('@') || pw.length < 4) return setErr('Type your email and a password of at least 4 characters.');
            if (role === 'company') return setErr('Company dashboards are coming next. Log in as a tutor for now.');
            if (role === 'tutor') {
              if (!store.data.learners.length) store.seedDemo();
              onTutor();
            } else onContributor();
          }}
        >
          <h1 className="s-h1">Log in</h1>
          <div className="s-tabs" role="tablist" aria-label="I am a">
            {(
              [
                ['tutor', 'Tutor'],
                ['contributor', 'Contributor'],
                ['company', 'Company'],
              ] as const
            ).map(([k, n]) => (
              <button type="button" key={k} role="tab" aria-selected={role === k} onClick={() => setRole(k)}>
                {n}
              </button>
            ))}
          </div>
          <label className="s-field">
            Email
            <input type="email" value={email} autoComplete="email" onChange={(e) => setEmail(e.target.value)} placeholder="you@example.com" />
          </label>
          <label className="s-field">
            Password
            <input type="password" value={pw} autoComplete="current-password" onChange={(e) => setPw(e.target.value)} />
          </label>
          {err && <p className="s-err">{err}</p>}
          <button className="s-btn big" type="submit">
            Log in
          </button>
          <p className="s-fine">Preview: any email and a 4-letter password work. Learners never need an email; they use their family code.</p>
        </form>
      </section>
    </div>
  );
}

const REVIEW_ITEMS = [
  { id: 'r1', lang: 'Afrikaans', grade: 'Grade 1', text: 'Die kat sit op die mat.', en: 'The cat sits on the mat.' },
  { id: 'r2', lang: 'Afrikaans', grade: 'Grade 1', text: 'Die hond hardloop vinnig.', en: 'The dog runs fast.' },
  { id: 'r3', lang: 'English', grade: 'Grade 2', text: 'because', en: 'Sight word, level 3' },
  { id: 'r4', lang: 'Afrikaans', grade: 'Grade 2', text: 'Ek eet ’n appel.', en: 'I eat an apple.' },
  { id: 'r5', lang: 'English', grade: 'Grade R', text: 'cat · hat · mat', en: 'Rhyming set' },
];

export function ContributorDesk({ onBack }: { onBack: () => void }) {
  const d = store.data;
  const left = REVIEW_ITEMS.filter((i) => !d.contribDone.includes(i.id));
  const item = left[0];
  const [fix, setFix] = useState('');
  return (
    <div className="site">
      <header className="s-nav">
        <Logo />
        <div className="s-actions">
          <span className="s-points">
            <UiIcon name="Star" size={22} /> {d.contribPoints} points
          </span>
          <button className="s-btn ghost" onClick={onBack}>
            Log out
          </button>
        </div>
      </header>
      <section className="s-wrap s-sec s-narrow">
        <p className="s-eyebrow">Contributor · review batch</p>
        <h1 className="s-h1">{item ? `Item ${REVIEW_ITEMS.length - left.length + 1} of ${REVIEW_ITEMS.length}` : 'Batch done. Thank you!'}</h1>
        {item ? (
          <div className="s-review">
            <div className="s-chips">
              <span>{item.lang}</span>
              <span>{item.grade}</span>
            </div>
            <div className="s-reviewtext">{item.text}</div>
            <p>{item.en}</p>
            <label className="s-field">
              Suggest a fix (optional)
              <input value={fix} onChange={(e) => setFix(e.target.value)} />
            </label>
            <div className="s-row">
              <button
                className="s-btn"
                onClick={() => {
                  store.contribReview(item.id, 1);
                  setFix('');
                }}
              >
                Looks good
              </button>
              <button
                className="s-btn ghost"
                onClick={() => {
                  store.contribReview(item.id, fix ? 1 : 0);
                  setFix('');
                }}
              >
                {fix ? 'Send my fix' : 'Skip, not my area'}
              </button>
            </div>
          </div>
        ) : (
          <p className="s-lead">Your points go towards the June and December payout. Choose a thank-you box or cash on your desk.</p>
        )}
      </section>
    </div>
  );
}
