# Gym Timer

HIIT, Tabata and circuit timer with voice coaching. An installable, offline web app for Android Chrome.

Needs Node 22.12 or newer (or 20.19+).

```sh
npm install
npm run dev         # http, on your Wi-Fi
npm run dev:https   # https with a self-signed certificate
npm run build       # production build in dist/
npm run preview     # serve dist/ on your Wi-Fi
```

## What works at which address

Chrome allows some features only on a trusted HTTPS address.

|                             | `npm run dev` | `npm run dev:https` | Hosted over HTTPS |
| --------------------------- | ------------- | ------------------- | ----------------- |
| Timer, voice, beeps, saving | yes           | yes                 | yes               |
| Screen stays on             | no            | yes                 | yes               |
| Install, offline            | no            | no                  | yes               |

Upload `dist/` to any static host. All URLs are relative, so a subfolder works too. Timers are
saved per address, so ones made on the dev server don't carry over to the hosted app.

## Code

- `src/App.tsx`: list of tabs. Add the workout logger here.
- `src/features/timer/`: the timer.
  - `plan.ts` turns a timer into a list of intervals.
  - `engine.ts` runs them, with no React or browser APIs.
  - `coach.ts` decides what is said and beeped.
  - `config.ts` holds presets, limits and parsing of saved data.
- `src/lib/`: audio, speech, wake lock and storage, shared by all features.
- `src/components/`: shared controls.
