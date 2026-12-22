<p align="center"><img src="docs/icon.png" width="128" alt="Roomleaf icon"></p>
<h1 align="center">Roomleaf</h1>
<p align="center">A free estimating app for house cleaners. Walk the home, price it from your own rates, and send a clean estimate and invoice from your phone.</p>
<p align="center">Made by <a href="https://www.beautyandmusclepm.com/?utm_source=github&utm_medium=readme&utm_campaign=roomleaf">Beauty &amp; Muscle</a>, a veteran-owned and woman-owned cleaning company in coastal North Carolina.</p>
<p align="center"><img src="docs/screen-home.png" width="240" alt="Roomleaf home screen"> <img src="docs/screen-prices.png" width="240" alt="Roomleaf price setup"></p>

> **Preview.** Roomleaf is an early public preview. The core estimating flow works; some features below are still being checked on real phones (noted where that applies). Back up your data from Settings.

Looking for commercial cleaning? See its sister app, [SweepPlan](https://github.com/bin4ryh4Kr/sweepplan).

## Download

**Android:** get it free at **[beautyandmusclepm.com/apps](https://beautyandmusclepm.com/apps?utm_source=github&utm_medium=readme&utm_campaign=roomleaf)**. Fill in the short form, tap the download, and open the `.apk` on your phone. Your phone will ask you to allow the install. The app does not update itself: get new versions from the same page and install over the old one to keep your data.

**iPhone:** not yet.

## What it does

- **Home walkthrough:** bedrooms, bathrooms, extras and condition, room by room.
- **Your prices:** set your home price tiers, service rates and cost guardrails once; every estimate uses them.
- **Quote and margin preview:** see the price, the hours and what you keep before you send it.
- **Saved homes:** keep each home so repeat visits and re-quotes take seconds.
- **Estimates and invoices:** branded PDFs with your logo, ready to share.
- **Scope of work drafts:** turn walkthrough notes into a scope sorted by area, with your exclusions carried over. Anything missing from the draft is listed for you to review.
- **Pipeline and schedule:** track leads, plan the week, check crew capacity and catch double bookings.
- **Timesheets, expenses and mileage:** log them by hand and share a report.
- **Photo room survey (optional):** take room photos and the app suggests details for you to review. Suggestions never set the area or the price.
- **AI on your phone (optional):** download a model once (about 2.8 GB) and it runs on the phone itself: no account, no fee per use. It needs a recent phone with plenty of memory.
- **Floor measuring with AR (optional, being tested):** tap four corners on phones that support Google Play Services for AR. Check it against a tape measure; typing dimensions always works.

No account, no ads, no tracking. Your homes, prices and documents stay on your phone, so use the backup in Settings. The small line at the bottom of each PDF says the app came from us. The app only goes online when you download the AI model (from Hugging Face) or if you connect your own photo-reading service in Settings.

Nothing in this app is legal, tax or pricing advice. Check your terms and prices for your own business and state.

## Build it

Needs Node 22 or newer. Android also needs JDK 21 and the Android SDK with the NDK and CMake (the on-phone AI engine is compiled from source).

```sh
npm install
npm test            # pricing, documents and storage checks
npm run dev         # run it in a browser
npm run android     # release build; signing needs your own key
```

The shared pricing, documents and operations code is in `packages/core`; the Roomleaf screens are in `apps/roomleaf`.

Built with React, Vite, Capacitor, jsPDF and llama.cpp.
