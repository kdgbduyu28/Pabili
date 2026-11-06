# Pabili roadmap

Pabili stays pretend: no real payments, nothing ships.

## Done

- **Dark mode.** Follows the phone's setting, with System/Light/Dark in Settings. Colors come from the light and dark palettes in `src/theme.ts`; style sheets use `themed()`.
- **Phone notifications** (local, no server): parcel arrivals, restock alerts, completed group buys, Slash It wins and a daily coin reminder. Tapping one opens the right screen. On/off in Settings.
- **App icon, splash screen and store assets**, plus `eas.json` with development, preview (installable APK) and production profiles. Icon source lives in `design/*.svg`.
- **Installable web app**: manifest, home-screen icons and theme color, so pabili.pages.dev can be added to a phone's home screen.
- **Filipino / English** toggle in Settings. Text is translated with `t()` from `src/i18n`, keyed by the English wording; anything without a Filipino entry in `src/i18n/fil.ts` stays in English. Toasts, notifications, games, orders and labels with numbers were finished 2026-10-28; labels with one number ("5 coins") share an entry written with `{n}`.
- **Tests** for the checkout math, the notification schedule and product comparison (`npm test`).
- **Compare products** (2026-11-02): a compare toggle beside the heart on each product page, up to 3 at a time, and a Compare screen (also under Me) that marks the better value in each row and the overall best pick.
- **Address book** (2026-11-02): several saved addresses labelled Home/Work/Other, one default, and a picker at checkout that changes where that one order goes.
- **Move to Likes** from the cart's edit mode, and **My Likes filters**: Price drop, Low stock (under 100 left), Sold out.
- **Price alerts** (2026-11-05): set a target price under Price History. The next drop is known ahead (prices are seeded), so the phone notification is scheduled for it; hits also show in Alerts.
- **Monthly budget** (2026-11-06): a pretend monthly spending cap from Me. Checkout shows what's left, warns from 80% and flags orders that would go over, without blocking them.
- **Recently Viewed** page (2026-11-06): the last 50 products opened, with Clear, linked from Home and Me.
- **Buy Again** page (2026-11-06): every product from past orders at today's prices, linked from Me.
- **Order search** in My Purchases (2026-11-06): by product, shop or order ID, across all tabs.

## Next

- **Run the EAS builds.** This needs your Expo account: `npx eas-cli@latest login`, then `npx eas-cli@latest build --profile preview --platform android` for an installable APK, or `--profile development` for a dev build. App Store and Play Store submissions also need developer accounts.

## Later (needs a backend)

- Accounts and cloud sync (Supabase), so carts, orders and coins follow you across devices.
- Real friends in Slash It and Group Buy, leaderboards, shared hauls.

## Not yet verified

- Sound effects on iPhone and Android. On web (Chromium) a clip was confirmed to load and play on add-to-cart, 2026-11-02.
- Voice search with a real microphone. On web the flow was checked with a stand-in speech recognizer: the transcript fills the search box and runs the search.
- Search by Photo on iPhone and Android. On web, picking an image shows "Items similar to your photo" results.
- Notifications and everything else on a real iPhone and Android device.
- Price alerts, monthly budget, Recently Viewed, Buy Again and order search were written without a typecheck, tests or a run in the browser (2026-11-05/06). Run `npx tsc --noEmit`, `npm test` and a quick web pass before the next deploy.
