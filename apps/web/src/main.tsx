import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { Root } from '@app/Root';
import '@fontsource/andika/400.css';
import '@fontsource/andika/700.css';
import '@app/styles.css';

// The website: the front door, get-the-app, and the tutor / contributor / company areas.
createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <Root />
  </StrictMode>,
);
