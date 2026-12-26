# Gym Timer

HIIT, Tabata and circuit timer with voice coaching. An installable, offline web app for Android Chrome.

Needs Node 22.12 or newer (or 20.19+).

```sh
npm install
npm run dev         # http, on your Wi-Fi
npm run dev:https   # https with a self-signed certificate
npm run build       # production build in dist/
npm run preview     # serve dist/ on your Wi-Fi
npm run deploy      # build and publish to Cloudflare
```

See [docs/LEARNINGS.md](docs/LEARNINGS.md) for hosting choices, Android quirks and other lessons.

## What works at which address

Chrome allows some features only on a trusted HTTPS address.

|                             | `npm run dev` | `npm run dev:https` | Hosted over HTTPS |
| --------------------------- | ------------- | ------------------- | ----------------- |
| Timer, voice, beeps, saving | yes           | yes                 | yes               |
| Screen stays on             | no            | yes                 | yes               |
| Install, offline            | no            | no                  | yes               |

The app is hosted on Cloudflare: `npm run deploy` publishes it. All URLs are relative, so `dist/`
also works on other static hosts and in a subfolder. Timers are
saved per address, so ones made on the dev server don't carry over to the hosted app.

## Workouts from videos

**In the app:** "Timer from YouTube" sends a public video's link to Google's Gemini, which watches
it and returns the exercises and times. The timer opens for review before it's saved. Each person
adds their own free key from [Google AI Studio](https://aistudio.google.com/apikey). It is kept in
that phone's `localStorage` and never belongs in this repo. Once installed, the app is also in
Android's share sheet. The models and prompt are in `src/features/timer/convertVideo.ts`.

**By link:** `workouts/` holds workouts as JSON. `npm run link workouts/<name>.json` prints a link that opens
the app with that timer filled in, ready to save. Each exercise can set its own `workSec` and
`restSec`; anything left out uses the shared values.

## Code

- `src/App.tsx`: list of tabs. Add the workout logger here.
- `src/features/timer/`: the timer.
  - `plan.ts` turns a timer into a list of intervals.
  - `engine.ts` runs them, with no React or browser APIs.
  - `coach.ts` decides what is said and beeped.
  - `link.ts` reads timers from links and videos from the share sheet.
  - `convertVideo.ts` turns a video into a timer.
  - `config.ts` holds presets, limits and parsing of saved data.
- `src/lib/`: audio, speech, wake lock and storage, shared by all features.
- `src/components/`: shared controls.
