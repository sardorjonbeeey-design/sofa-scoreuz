# Pip's Line

Draw one line to get Pip to the flag. 20 levels in four worlds, offline.

    npm install
    npm run dev            # play in a browser
    npm test               # every level is won by a known stroke and lost without one
    npm run e2e            # plays every level with the mouse in Chromium
    npm run build:single   # artifacts/pip-line.html
    npm run build && npx cap sync android && (cd android && ./gradlew assembleDebug)

Not included: real ads, purchases, analytics, release signing. Hints are free.
Not yet tested on an Android device.
