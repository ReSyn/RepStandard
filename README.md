# RepStandard

A mobile-first, installable bodyweight training PWA. Stage 1 establishes the responsive app shell, editable goal onboarding, navigation, and local profile persistence.

## Stack
- React + TypeScript + Vite
- Local-first browser storage
- GitHub Pages deployment via GitHub Actions

## Run locally
```bash
npm install
npm run dev
```

## Deploy
Push to `main`. In repository Settings → Pages, choose **GitHub Actions** as the deployment source.

## Privacy
Stage 1 does not request camera access. Profile and goal preferences are stored locally in this browser. Camera processing and pose inference will be implemented in a later stage and must remain on-device.
