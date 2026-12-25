# Pabili

A pretend shopping app in the style of Shopee and Lazada: browse, add to cart and
check out all you want, and pay ₱0. No real payments, and nothing ever ships.

Live: https://pabili.pages.dev

<p align="center">
  <img src="docs/screenshot.png" alt="Pabili on a desktop browser" width="72%">
  <img src="docs/screenshot-mobile.png" alt="Pabili on a phone" width="22%">
</p>

## What's in it

- Product pages, categories, search, deals, flash sales and live-selling screens
- Cart, checkout with vouchers and coins, orders with pretend parcel tracking
- Group buys, Slash It, a coin garden and other mini-games, achievements
- Compare up to 3 products, likes, buy again, a monthly budget and price alerts
- Local phone notifications (parcel arrivals, restocks, daily coins)
- Filipino / English, light and dark mode, installable as a web app

`ROADMAP.md` lists what is done and what is next.

## Stack

Expo SDK 57 (React Native 0.86, Expo Router) for web and Android, with TypeScript.
Everything runs on the device; there is no backend. Tests use Vitest and Playwright.

## Run

```bash
npm ci
npx expo start          # press w for web, or scan the QR code with Expo Go
```

## Test

```bash
npx tsc --noEmit        # typecheck
npm test                # vitest
```

Browser tests (`e2e/`) shop through the built web app in Chromium: search, options, cart,
vouchers, checkout, tracking, returns, likes, Filipino and dark mode, plus axe accessibility
scans. The clock and randomness are fixed, and a test fails if the app contacts any other host.

```bash
npx playwright install chromium   # once
npm run build:web && npm run test:e2e
```

CI (`.github/workflows/ci.yml`) runs all of this on every push to `main` and on pull requests,
without secrets.

## Release

```bash
./scripts/release.sh               # build the web app and deploy it to pabili.pages.dev
./scripts/release.sh --no-deploy   # build only
./scripts/release.sh --apk         # tag and push; GitHub Actions builds the APK into Releases
```

The Android build uses Kanta's shared Expo release workflow
(`.github/workflows/android-release.yml`). Add the `ANDROID_KEYSTORE_*` repository secrets
to sign it with your own key.

## Licence

MIT (see `LICENSE`).
