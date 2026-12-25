# Store apps

The app in `../src/mobile`, wrapped with Capacitor 9 for Google Play and the App Store. Inside a store app, buying goes
through the store instead of Stripe (`../src/mobile/phone.js`).

## Before the first upload

1. **Google Play:** a developer account (US$25 once). **Apple:** the Developer Program (US$99 a year).
2. Create two one-time products in each store, with exactly these ids:
   - `for_good`: opens everything, US$29. Play: one-time product. Apple: non-consumable.
   - `thirty_days`: opens everything for 30 days, US$9. Play: one-time product, consumable. Apple: consumable.
3. Buying can only be tested once those products exist and the app is on a test track.

## Building

GitHub builds an app to try on an Android phone after every change to the `markandcut` branch: open the latest run in the
Actions tab and download `mark-and-cut.apk`. Each build has its own test signature, so uninstall the last one first.
The build then opens the app on an emulated phone and works through a stair job (`try.mjs`). What it saw is on the run's page.

To build by hand: needs Node 24 and, for Android, Java 21 and the Android SDK. For iPhone, a Mac with Xcode 27.

    node ../app.mjs && npm ci
    npx cap sync android && cd android && ./gradlew assembleDebug     # installs straight on a phone, for trying it out
    ./gradlew bundleRelease                                           # for Google Play, sign it with your own upload key
    npx cap sync ios && npx cap open ios

Raise `versionCode` in `android/app/build.gradle` for every upload. Never put a signing key in this repository.

## The listing

- `store/listing.md` has the words for both stores. `store/play-icon.png` and `store/play-banner.png` go with them.
- Icons and opening screens come from `node ../tools/store.mjs`.
- Screenshots come from `tools/screens.mjs`, run from the main folder with `dist/` served on port 8099:

      node tools/screens.mjs shots-play en 400 800 2.7      # Google Play, 1080 x 2160
      node tools/screens.mjs shots-apple en 430 932 3       # App Store, 1290 x 2796

  Use `es` in place of `en` for Spanish.
