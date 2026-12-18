import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { App } from '@app/App';
import '@fontsource/andika/400.css';
import '@fontsource/andika/700.css';
import '@app/styles.css';

// The learner app ("mobile"): installs to the home screen, works offline. Ready to move to Expo later.
createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
);
