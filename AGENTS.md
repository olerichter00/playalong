# Key Finder

Single static page: listens through the microphone, detects the musical key, and shows it on a
circle of fifths and a two-octave piano (C3 to C5). Plain HTML, CSS and JavaScript with no
dependencies, package.json or build step.

## Files

- `index.html`: markup. Loads `key.js`, `app.js`, then `learn.js`.
- `key.js`: pure key finding (chroma, Krumhansl–Schmuckler profiles, note spelling, Camelot codes).
  Works in the browser (`window.KeyFinder`) and in Node (`module.exports`).
- `app.js`: UI, microphone loop, key locking, circle of fifths, piano and note synth.
- `learn.js`: the Learn modal, ten chapters on the circle of fifths with illustrated pianos.
- `styles.css`: all styles, including tablet and phone layouts.
- `key.test.js`: tests for `key.js`.

## Run and test

- Tests: `node --test`
- Serve: `python3 -m http.server 8765 --bind 127.0.0.1`, then open http://localhost:8765
- Without a microphone, run `__showDetection(tonic, mode)` in the console, e.g.
  `__showDetection(9, "minor")`. `tonic` is a pitch class, C = 0.

## Behaviour to keep

- A new key replaces the shown one only after it has held for `HOLD_MS` with enough margin.
- Tapping a circle segment locks that key; tapping it again unlocks.
- Pause freezes the key but keeps the microphone on.
- Tapped piano notes are kept out of detection (`noteUntil` in `app.js`).
- iOS unlocks audio only when the finger lifts, hence the `pointerup` resume.

## Layout

Check UI changes at desktop, tablet landscape, phone portrait and phone landscape. The media
queries at the end of `styles.css` aim to fit everything on one screen.

## Git

Commit and push straight to `main`.
