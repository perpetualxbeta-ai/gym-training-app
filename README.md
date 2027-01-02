# Gym Timer

HIIT, Tabata and circuit timer with voice coaching, corrective exercises you do at your own pace, and a
workout log. Turns YouTube workouts and corrective videos into guided routines. An installable, offline web
app for Android Chrome.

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
it and returns the exercises with how to do each one, and the times or amounts. It works with follow-along
workouts and with trainers explaining corrective exercises. The timer opens for review before it's saved:
check it against the video, as an exercise can be missed or an amount can be wrong. Each person
adds their own free key from [Google AI Studio](https://aistudio.google.com/apikey). It is kept in
that phone's `localStorage` and never belongs in this repo. Once installed, the app is also in
Android's share sheet. The models and prompt are in `src/features/timer/convertVideo.ts`.

**By link:** `workouts/` holds workouts as JSON. `npm run link workouts/<name>.json` prints a link that opens
the app with that timer filled in, ready to save. Each exercise can set its own `workSec` and
`restSec`; anything left out uses the shared values.

## Work until you're done

For sets with no fixed length, choose **Until I'm done** under **Work** when making or editing a timer. Work
then counts up until you tap **Done**, and the rest counts down as usual. It works for one exercise and
for circuits, where an exercise with its own work time stays timed. In a workout file, set
`"workUntilDone": true` on the timer.

## Corrective exercises

An exercise can wait for you instead of counting down: it shows how to do it, counts up, and moves on
when you tap **Done**. **New corrective routine** starts a timer made of these. In any circuit, tap
an exercise's times to switch it between **Timed** and **Until I'm done**, so both kinds can be mixed.

In a workout file, set `"untilDone": true` and optionally `"target": "10 slow reps"`. Any
exercise can have a `"description"` of how to do it, up to 300 characters. See
`workouts/athlean-x-overhead-shoulder-fix.json`.

## Activity

The Activity tab shows streaks, badges, the last 12 weeks, and effort and pain over time. It counts both
timers and logged exercises:

- A day is active if you logged an exercise, or used a timer or corrective routine for at least a minute,
  even if you ended it early. When a timer ends you can choose not to record it, or record a shorter one.
- To fix a mistake, tap it in the Activity tab's history to change or delete it. Streaks and badges follow.
- The streak counts weeks in a row that met your goal, which is 3 active days until you change it. Weeks
  start on Monday. The current week can't break the streak until it's over. A new goal applies from
  the current week and leaves earlier weeks as they were.
- Effort and pain are optional. Rate a timer when it completes, or later from the Activity tab, and an
  exercise on its screen in the log. Tap a rating again to clear it.

Timer sessions and goals are in `localStorage`, and in the log's backup file. The Google Sheet gets the
ratings of logged exercises, in its Sets column, but not timer sessions.

### Pain and soreness

**Pain log**, at the top of the Activity tab, lists every entry without the workouts. **Log pain or soreness**, there
and under **Effort and pain**, works on any day, also without a workout: where it is, a score
from 0 to 10, the date, the time of day and a note. Scores use the same levels as workout ratings: 1-3 is mild, 4-6
moderate and 7-10 severe. An entry also shows what you did the day before, as soreness often comes a day late. Tap it
in the history to change or delete it.

The chart has a column for every day, up to a year back. Days without a rating or a pain entry stay empty, so it
shows how often there was pain. A recorded 0 is a thin line. Tap a bar to see that day's entries under the chart, with
their notes, and tap an entry to change it. Swipe the chart sideways for older days.

Entries are in that phone's `localStorage` and in the log's backup file. They don't count towards streaks and aren't
copied to a connected Google Sheet. **Import, sync** in the Log tab also reads a file with only these entries; the
format is in `src/features/activity/pain.ts`, as a list named `pain`.

## Workout log

The Log tab records exercises by day: weight, reps, sets, type of set and remarks. Each set is
saved as it is logged, and starts from what you did last time. An "ignition" set is the long first
set of a myo-rep block, and ER is the effective reps that follow it.

For exercises without weights, choose **Bodyweight** as the unit. The weight is then what you added, such as
2.5 kg for a vest. Choose **Time held** for planks and dead hangs. **Total** is for reps or time added up over
the workout, such as 100 pull-ups in as many sets as it took.

**Guidance** is your own free text on doing an exercise safely, up to 2,000 characters. It belongs to the exercise,
so it shows each time you log it, while remarks belong to one day. Add it while logging, or under
**Exercises > (exercise) > Edit**. Cues numbered #1, #2 and so on get a line each, even if typed in one
run, and links become buttons. It is in the backup file, but isn't copied to a connected Google Sheet.

**Weekly program** is a list of exercises for each weekday to tick off, brought in as a file with **Import, sync**.
A tick logs the planned sets today, or nothing more if the exercise is already in
today's log. It uses the program's weight at first, then the weight used last time. Taking the tick off removes what it logged, except sets changed since. Ticks start again each Monday.
The format is in `src/features/log/program.ts`. Keep your own program out of this public repo.

**Delete this workout** removes everything logged that day, also from a connected Google Sheet.

**Import, sync** reads a spreadsheet with one exercise per row and one date per column (paste
it, or choose a CSV file), or a backup file. The expected layout is in
`src/features/log/importSheet.ts`. Dates with slashes are read day first. Cells the app can't fully
read as sets are kept word for word as remarks. Importing again adds only what is missing.

The log is kept in that phone's `localStorage`. **This repo is public, so never commit your
records, backups or sheet key.**

### Google Sheet sync

Workouts can also be copied to a spreadsheet you own. It is one-way: edits in the sheet don't come
back. Set it up on a computer:

1. Open the spreadsheet and choose **Extensions > Apps Script**.
2. Replace the code there with `scripts/google-sheet-sync.gs`. Set `KEY` to 16 or more random
   letters and numbers, and save.
3. Choose **Deploy > New deployment**, and **Web app** as the type. Set **Execute as** to
   yourself and **Who has access** to **Anyone**.
4. Deploy, and allow access when asked. Google warns that the app isn't verified, because it is
   your own script.
5. Copy the address ending in `/exec`. In the app, open **Log > Import, sync** and enter the
   address and the key.

"Anyone" lets the app reach the script without a Google sign-in, so the key is what protects the
data. The script can only open the spreadsheet it is in, and only touches its "App log" tab.

Changed days are sent a few seconds after a change, or when the phone is next online. Each send
replaces only those days. Connecting first merges what the sheet already has into the phone, which
is also how to restore the log on a new phone. Log on one phone at a time: if two edit the same
day, the last one to sync wins.

## Code

- `src/App.tsx`: list of tabs.
- `src/features/activity/`: streaks, badges and ratings.
  - `activity.ts` holds timer sessions and works out streaks and badges, with no React.
  - `rating.ts` holds the effort and pain scales, which the log uses too.
  - `pain.ts` holds pain entries and how their scores match the pain levels.
- `src/features/log/`: the workout log.
  - `log.ts` holds all reading and changing of the log, with no React or browser APIs.
  - `guidanceLines.ts` splits an exercise's guidance into lines and links.
  - `program.ts` holds the weekly program and what a tick logs.
  - `importSheet.ts` turns a spreadsheet into a log.
  - `sheetSync.ts` copies changed days to a Google Sheet, and `sheetRows.ts` makes its rows.
  - `useScreens.ts` keeps its screens in step with Android's back button.
- `src/features/timer/`: the timer.
  - `plan.ts` turns a timer into a list of intervals.
  - `engine.ts` runs them, with no React or browser APIs.
  - `coach.ts` decides what is said and beeped.
  - `link.ts` reads timers from links and videos from the share sheet.
  - `convertVideo.ts` turns a video into a timer.
  - `config.ts` holds presets, limits and parsing of saved data.
- `src/lib/`: audio, speech, wake lock and storage, shared by all features.
- `src/components/`: shared controls.
