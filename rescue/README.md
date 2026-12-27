# Pip's Line

Draw one line to get Pip to the flag. 60 levels in six worlds, offline.

Levels 21-60 are built by `npx vitest run tools/generate.test.ts --dir tools` (then `tools/pool.test.ts`).

    npm install
    npm run dev            # play in a browser
    npm test               # every level is won by a known stroke and lost without one
    npm run e2e            # plays every level with the mouse in Chromium
    npm run build:single   # artifacts/pip-line.html
    npm run build && npx cap sync android && (cd android && ./gradlew assembleDebug)

Not included: real ads, purchases, analytics, release signing. Hints are free.
Not yet tested on an Android device.
