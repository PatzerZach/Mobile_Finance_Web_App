# Pocket Ledger

A private, local-first personal finance Progressive Web App built with React, Vite, and TypeScript. It is designed for iPhone Safari home-screen installation and free static hosting on GitHub Pages.

## What It Does

- Tracks manual income and expenses.
- Calculates checking balance, available to spend, bucketed money, and net cash from local records.
- Manages sinking-fund buckets, bucket deposits, withdrawals, and transfers.
- Supports monthly category budgets, transaction search/filtering, statistics, JSON backups, CSV transaction export, light/dark mode, and an optional local PIN lock.
- Stores production data only in the browser's IndexedDB on the device that opens the app.

## Privacy Model

The deployed GitHub Pages site contains only the app code and static assets. It ships with an empty database. Transactions, balances, buckets, budgets, settings, and backups are created after launch and remain local in IndexedDB unless you manually export a file.

PIN lock is intended to prevent casual access on the device. It is not a replacement for iOS device encryption or a password manager.

## Local Development on Windows

From PowerShell:

```powershell
cd "D:\Coding Projects\Mobile_Finance_Web_App"
npm install
npm run dev
```

Open the local URL that Vite prints, usually `http://127.0.0.1:5173/`.

Build and preview the production output:

```powershell
npm run build
npm run preview
```

## GitHub Pages Deployment

This repo includes `.github/workflows/deploy.yml`. To deploy:

1. Push the project to GitHub.
2. In the repository settings, go to **Pages**.
3. Set **Build and deployment** to **GitHub Actions**.
4. Push to the `main` branch or run the workflow manually.

The Vite config uses a relative `base` value by default, so built assets, the manifest, and the service worker work under a repository path such as:

```text
https://username.github.io/repository-name/
```

If you prefer an explicit base path, build with:

```powershell
$env:VITE_BASE_PATH="/repository-name/"
npm run build
```

## iPhone Installation

After the GitHub Pages URL loads once in Safari:

1. Tap the Safari share button.
2. Choose **Add to Home Screen**.
3. Launch Pocket Ledger from the home screen.

The service worker caches the static app shell after first load so the app can open offline. IndexedDB remains on the device and is not uploaded by the app.

## Project Structure

- `src/store/FinanceProvider.tsx` - app state actions and IndexedDB persistence calls.
- `src/lib/db.ts` - IndexedDB object stores for transactions, buckets, budgets, settings, and metadata.
- `src/lib/calculations.ts` - derived accounting totals and reporting values.
- `src/pages` - dashboard, history, buckets, statistics, and settings screens.
- `public/manifest.webmanifest` and `public/sw.js` - installable PWA support.

## Commands

```powershell
npm run dev      # local Vite server
npm run build    # TypeScript check and production build
npm run preview  # preview the dist build
npm run lint     # TypeScript no-emit check
```
