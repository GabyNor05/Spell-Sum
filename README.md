# Spell & Sum

Reading, spelling and maths practice for children, with a tutor dashboard.

```
apps/mobile   the learner app (PWA, installs to the home screen; Expo-ready later)
apps/web      the website: home, get the app, tutor / contributor / company areas
packages/app  shared screens, store and activities used by both apps
packages/core, packages/content   logic and lesson content (tested)
```

## Develop

```
pnpm install
pnpm dev        # learner app
pnpm dev:web    # website
pnpm test
pnpm build      # builds both and assembles ./site (website at /, learner app at /app/)
```

## Deploy

Pushing to `main` runs `.github/workflows/deploy.yml` and publishes to GitHub Pages.
One-time setting: Settings > Pages > Source = **GitHub Actions**.
