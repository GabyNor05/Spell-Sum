// Puts the website at the root and the learner app (apps/mobile) under /app/, ready for GitHub Pages.
import { cpSync, rmSync, mkdirSync, writeFileSync } from 'node:fs';

rmSync('site', { recursive: true, force: true });
cpSync('apps/web/dist', 'site', { recursive: true });
mkdirSync('site/app', { recursive: true });
cpSync('apps/mobile/dist', 'site/app', { recursive: true });
writeFileSync('site/.nojekyll', '');
console.log('Assembled ./site (website at /, learner app at /app/)');
