import { useEffect, useState } from 'react';
import { App } from './App';
import { ContributorDesk, GetApp, Login, Site } from './site/Site';
import { store, useStoreVersion } from './services/store';

const MOBILE_URL: string = (import.meta.env.VITE_MOBILE_URL as string | undefined) ?? '';

type Area = 'site' | 'getapp' | 'login' | 'app' | 'tutor' | 'contrib';
const AREAS: Area[] = ['site', 'getapp', 'login', 'app', 'tutor', 'contrib'];

function fromHash(): Area {
  const h = location.hash.replace('#', '') as Area;
  return AREAS.includes(h) ? h : 'site';
}

/**
 * Preview shell: the website, logins and the learner app in one place.
 * In the real build the website (apps/web) and the learner app (apps/mobile) are separate.
 */
export function Root() {
  useStoreVersion();
  const [area, setArea] = useState<Area>(fromHash);
  const [menu, setMenu] = useState(false);
  const [n, setN] = useState(0);

  useEffect(() => {
    const on = () => setArea(fromHash());
    window.addEventListener('hashchange', on);
    return () => window.removeEventListener('hashchange', on);
  }, []);

  function go(a: Area) {
    // On the real website the learner app is its own app, served next to the site.
    if (a === 'app' && MOBILE_URL) {
      window.location.href = MOBILE_URL;
      return;
    }
    setMenu(false);
    setN((x) => x + 1);
    setArea(a);
    try {
      history.replaceState(null, '', `#${a}`);
    } catch {
      /* hash routing is optional */
    }
    window.scrollTo(0, 0);
  }

  let view;
  if (area === 'site') view = <Site onGetApp={() => go('getapp')} onLogin={() => go('login')} />;
  else if (area === 'getapp') view = <GetApp onOpen={() => go('app')} onBack={() => go('site')} onLogin={() => go('login')} />;
  else if (area === 'login') view = <Login onTutor={() => go('tutor')} onContributor={() => go('contrib')} onBack={() => go('site')} />;
  else if (area === 'contrib') view = <ContributorDesk onBack={() => go('site')} />;
  else if (area === 'tutor') view = <App key={`t${n}`} entry="tutor" onExit={() => go('site')} />;
  else view = <App key={`a${n}`} entry="learner" />;

  return (
    <>
      {view}
      <div className="proto" hidden={!!MOBILE_URL}>
        {menu && (
          <div className="protomenu" role="menu">
            <b>Preview: jump to</b>
            <button onClick={() => go('site')}>Website</button>
            <button onClick={() => go('getapp')}>Get the app</button>
            <button onClick={() => go('app')}>Learner app (iPad)</button>
            <button onClick={() => go('tutor')}>Tutor dashboard</button>
            <button onClick={() => go('contrib')}>Contributor</button>
            <button
              onClick={() => {
                store.seedDemo();
                go('app');
              }}
            >
              Load the demo family
            </button>
            <button
              className="danger"
              onClick={() => {
                try {
                  localStorage.removeItem('wq_pwa_v1');
                } catch {
                  /* ignore */
                }
                location.hash = '#site';
                location.reload();
              }}
            >
              Clear everything on this device
            </button>
          </div>
        )}
        <button className="protobtn" aria-expanded={menu} onClick={() => setMenu((m) => !m)}>
          Preview
        </button>
      </div>
    </>
  );
}
