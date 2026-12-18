# Conta

A small Android app for one job: log hours each day, and see the month's total
without adding it up by hand.

*Conta* means "count" in Italian and Spanish.

## Why it exists

It replaces a notes-app list of "day: hours" lines. A note is faster to type
into, so Conta doesn't try to compete on logging speed. What it does that a
note can't is add the month up for you and keep past months readable. Those
two things are where the effort went. The reasoning behind each design choice
is in [PLAN.md](PLAN.md).

## What it does

- **One screen.** The month and its running total sit at the top. This month's
  days fill the middle, with empty days shown so you can fill in a missed one.
  Today's total and an add box are at the bottom.
- **Adds, doesn't overwrite.** Typing a number adds it to today. Tap any day to
  set or clear its value outright.
- **Decimal input in any locale:** `2.5` and `2,5` both work.
- **Month stats:** total, active days, and the average per active day (days
  you didn't log are left out of the average).
- **Past months:** pull down at the top of the list to see every month,
  grouped by year with totals. Tap a month to see its days. Editing a day in
  a past month asks for confirmation first.
- **English, Italian, Spanish.** Follows the device language. On Android 13+
  you can choose the app's language in system settings. To add a language,
  add one dictionary in [src/i18n.ts](src/i18n.ts) and one entry in `app.json`.
- **Light and dark** themes follow the system setting.

There are no accounts, no network calls, no analytics and no ads.

## Your data

Everything is stored on the phone in one versioned JSON document in
AsyncStorage. Android's automatic app backup (`allowBackup: true`) covers it
if backup is on for your Google account. The app has no export or restore of
its own yet, and PLAN.md §3.3 describes the one that is planned.

**Uninstalling the app deletes its data.** This matters when you update:
an APK signed with a different key will only install after you uninstall the
old one. Sign every build with the same key.

## Build and run

Expo SDK 57 (managed workflow), React Native 0.86, TypeScript.

```
npm ci
npm start            # dev server; open in Expo Go on the phone
npm test             # unit tests (Jest)
npm run typecheck
```

### Install a release build on a USB-connected phone

`android/` is generated and not committed. Regenerate it after changing
`app.json` or adding a native package. You need the Android SDK and JDK
17–21 (Android Studio's bundled `jbr` works; JDK 25 doesn't).

```
npx expo prebuild --platform android --no-install
cd android
./gradlew assembleRelease
adb install -r app/build/outputs/apk/release/app-release.apk
```

As generated, the release build is signed with Expo's debug keystore. That's
fine for a personal sideload, but not for distributing the app.

### EAS cloud build

`npm run build:apk` builds a signed preview APK on EAS. The first time, run
`npm i -g eas-cli`, `eas login` and `eas init`. EAS signs with its own key,
so read [Your data](#your-data) before installing an EAS build over a local
one.

## Code layout

| Path | What |
|---|---|
| `src/data.ts` | Data model, input parsing, month stats. Pure functions, no React or storage imports. |
| `src/history.ts` | Month and archive views over the entries. Pure. |
| `src/i18n.ts` | Strings and locale selection. |
| `src/storage.ts` | Load and save the JSON document. |
| `src/screens/` | Home (this month), Archive (past months), Month (one past month). |
| `__tests__/` | Unit tests for the pure modules. |

An entry is one key per day: a local date (`YYYY-MM-DD`) mapped to a decimal
number. Months are never stored as objects; each one is a filter over those
keys.

## License

[MIT](LICENSE)
