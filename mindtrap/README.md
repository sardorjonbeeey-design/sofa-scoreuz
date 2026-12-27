# MINDTRAP

Portrait mobile challenge game (TypeScript, Three.js, Vite, Capacitor). It is independent of the Telegram bot in the repository root.

## Run

```sh
cd mindtrap
npm ci
npm run dev            # http://localhost:5173
npm run build          # production web build in dist/
npm run build:single   # artifacts/mindtrap.html, opens directly in a browser
npm test               # unit tests
npm run e2e            # browser test; needs Playwright with Chromium available to require()
```

## Android

Needs JDK 21 and Android SDK (platform 36, build-tools); set `ANDROID_HOME`.

```sh
npm run android:apk    # android/app/build/outputs/apk/debug/app-debug.apk
node scripts/icons.mjs # regenerate launcher icons
```

Release signing: create a keystore with `keytool -genkeypair -v -keystore mindtrap.jks -keyalg RSA -keysize 2048 -validity 10000 -alias mindtrap`, keep it outside git, then run `cd android && ./gradlew bundleRelease` and sign the AAB with `jarsigner -keystore mindtrap.jks app/build/outputs/bundle/release/app-release.aab mindtrap`.

`appId` is `app.mindtrap.game`; change it in `capacitor.config.json` and `android/app/build.gradle` before the first store release if needed.

## Layout

`src/engine` rules, timing, scoring · `src/challenges` 30 templates · `src/data/definitions.ts` 60 instances · `src/rendering` Three.js canvas (SVG fallback) · `src/ui` screens · `src/services` storage, progress, share, analytics and ads boundaries.

## Implemented

Main game (`src/files`): The Lamplighter Files, eight password-locked files solved from interactive evidence, with three hints each.

Liar Grid (`src/logic`): Liar grid, a deduction puzzle with three tiers, a daily case, undo, hints and saved progress; every board is verified to have one solution.

Arcade (`src/arcade`): 40-level map with stars and bosses, endless Rush, ten one-tap trap types, combo and flow, lives and credit revive, missions, daily bonus, unlockable accents, procedural music and effects. Coins are earned in play only; nothing is sold.

Classic puzzles: Quick Trap, Practice, Endless Focus, local Daily Trap (UTC date seed), scoring, results and sharing, guest profile, XP, titles, avatar frames, achievements, unlockable themes, playtest report (Settings), device-only records, settings (sound, haptics, reduced motion), data deletion, privacy and terms screens, offline play, pause on backgrounding.

## Not implemented

- Online accounts, server-validated daily challenge, online leaderboard.
- Friend challenges.
- Ads, purchases, analytics or crash service (the analytics sink discards everything).
- Extra languages (strings are in `src/i18n`; challenge data in `src/data/definitions.ts` is English).
- Store assets (screenshots, videos, Blender renders), release signing.

## Known limitations

- Not tested on a physical device or emulator. Frame rate, battery, haptics, share sheet and back button are unverified.
- Time limits and difficulty have not been playtested with people.
- The daily attempt is enforced on the device only; changing the clock or clearing data resets it.
- Android 16+ ignores the portrait lock on large screens.
- The privacy policy and terms are drafts; add support contact details before release.

## Device test checklist

Run on a small, a mid-range and a low-end phone:

1. First launch, finish a Quick Trap without help.
2. All text and controls visible; nothing under the status or navigation bar.
3. Background the app mid-challenge and return: paused, timer unchanged.
4. Android back button: pauses in play, returns home elsewhere.
5. Vibration, sound toggle, share sheet.
6. Airplane mode play; force stop and reopen: progress kept.
7. Play 10 minutes of Endless Focus: smooth, no overheating.
