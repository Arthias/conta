# Conta

Log a number of hours per day, see the monthly total. One user, sideloaded APK.
Design and rationale: [PLAN.md](PLAN.md).

**Status:** Step 1 of PLAN.md §4 built — one screen: add to today, today's
total, this month's total with active days and per-active-day average.

## Stack

Expo SDK 57 (managed) + React Native 0.86 + TypeScript, same versions as Sotto.
Storage is one versioned JSON document in AsyncStorage (`src/storage.ts`); all
logic is pure functions in `src/data.ts` and tested in `__tests__/`.

## Commands

```
npm start            # dev server; open in Expo Go on the phone
npm test             # unit tests
npm run typecheck
npm run build:apk    # EAS cloud build -> signed preview APK to sideload
```

### Install on a USB-connected phone (local build, no EAS)

`android/` is generated (gitignored) — recreate it after changing `app.json`
or adding a native package. Needs the Android SDK and a JDK 17–21 (Android
Studio's bundled `jbr` works; JDK 25 does not).

```
EXPO_NO_GIT_STATUS=1 npx expo prebuild --platform android --no-install
cd android
JAVA_HOME="/c/Program Files/Android/Android Studio/jbr" ./gradlew assembleRelease
adb install -r app/build/outputs/apk/release/app-release.apk
```

The release APK is signed with the debug keystore — fine for testing, not for
distribution. Installing over it later with a differently signed APK (e.g. from
EAS) requires uninstalling first, which **wipes the app's data**.

### EAS cloud build

First EAS build needs `npm i -g eas-cli`, `eas login`, then `eas init` (writes
the project id into app.json).
