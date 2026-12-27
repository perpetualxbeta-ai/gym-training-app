# Learnings

What we found out while building and publishing this app, so nobody has to find it out twice.
Prices, limits and menus were checked in December 2026 and may have changed.

## Hosting

**Use Cloudflare. Netlify needs a paid plan for this app.**

- Netlify's free plan hosts the app, but adds a "Powered by Netlify" badge in the bottom-right
  corner of every page. It covered the timer's Skip button.
- Free teams created on or after 30 October 2026 can't turn the badge off. Hiding it takes the
  Personal plan, from $9 a month.
- New Netlify projects are also private by default, so visitors see a sign-in page until the
  project is made public.
- Cloudflare's free plan shows no badge.

**Cloudflare setup**

- A site uploaded at cloudflare.com/drop had no public address at first. Opening **Workers &
  Pages** once gave the account its `workers.dev` name. The address could then be switched on in
  the project's own **Domains** tab, not the Domains item in the left menu.
- Publish with `npm run deploy`. Don't use the drop page again: it creates a second site.
- Deploy from a clone of this repo. A copied folder without `.git` can't fetch branches or updates.
- Merge a branch into `main` after deploying it. Otherwise the next deploy from `main` undoes it.
- The first deploy opens a browser window to authorize Wrangler, Cloudflare's upload tool.
- Wrangler's warning recommending `cf` can be ignored.

**Pick the address before installing.** Saved timers, the workout log and the installed app belong to one
address. Renaming the project means installing again and losing saved timers. Download a backup of the
log first.

## Testing on a phone

- Chrome allows install, offline use and screen wake lock only on trusted HTTPS addresses. A
  plain `http://192.168…` address runs the timer, but the screen can sleep.
- `npm run dev:https` has a self-signed certificate. That is enough for wake lock, but not for
  installing or offline use.
- Office, condo and gym Wi-Fi often stop devices from reaching each other. A phone hotspot works.
- `crypto.randomUUID` doesn't exist on plain HTTP, so `newId` in `src/lib/id.ts` avoids it.

## Installed app and updates

- The app opens from its offline copy, so the first launch after a deploy starts on the old version.
  Reloading doesn't change that. The app now installs a waiting update by itself if nothing has been
  tapped yet, and otherwise shows an update button on the home and YouTube screens.
- A reload looks like it should update the app, but it only downloads the new version. We tested an old
  version twice that way. The button also takes about two seconds to appear. To force an update, close
  every tab or the installed app, and open it again.
- After the bodyweight update there was no way to tell from the home screen whether a phone had it: the
  only visible change was inside an exercise. So the running version is now shown at the bottom of
  **Log > Import, sync**.
- The version number is the count of commits, so it rises by itself. `npm run deploy` prints the number
  it is publishing. A phone showing a lower number, or none, is still on an old version.
- The number describes the build that is running, not the latest one published. Two deploys of the same
  commit share a number, but their build times differ.
- When testing, compare the version number before trusting a result.
- In a Chrome tab, an old version can stay in use while any other tab has the app open. Look for forgotten
  tabs if the number doesn't change.
- An app installed from a deleted site keeps opening from its offline copy and never updates.
  Uninstall it and install from the current address.
- Once something has been tapped, updates wait for the button (`registerType: 'prompt'`). An automatic
  reload could end a workout.
- Changes to the web manifest, such as the share sheet entry, can take a day to reach an
  installed app.

## Sound and timing

- Chrome plays no sound or speech until the page is tapped, so both are unlocked in the tap on a
  start button.
- Android can drop a phrase spoken in the same instant as `speechSynthesis.cancel()`. A 50 ms gap
  avoids it.
- The timer compares clock times instead of counting ticks, so it stays right if Android pauses
  the page. Beeps are scheduled on the audio clock about 100 ms ahead.

## Corrective exercises

- Corrective work is done in reps, holds and sides, not intervals, so an exercise can wait for a tap
  on Done. It suits lessons where the trainer gives no reps or times at all.
- They have no length, so `engine.ts` gives them a duration of 0 and counts up from their start. A page
  that Android froze catches up through timed steps but stops at one of these.
- A second tap on Done within 0.7 seconds is ignored. Otherwise a double tap would also finish the
  next exercise.
- How much to do and how to do it are separate fields. With one field for both, Google once filled it
  with how often to do the exercise in a week.
- The voice reads each description once per workout, and only for exercises that wait for Done.
- A total time would be wrong for these, so the card and builder say "at your own pace" instead.
- Adding them turned up an old bug: pausing, skipping, then pressing Play went back to the first
  interval. `play()` now starts at the current one.

## Work until done

- "Until I'm done" started as a setting on each exercise, for corrective routines. A one-exercise timer had
  no way to choose it, so the timer's own Work setting now has it too.
- An exercise's own choice wins, then its own work time, then the timer's setting. Changing the timer's
  setting therefore never overrides a time someone set on purpose.
- The setting is stored only when it's on, so timers saved earlier load and run as before.

## YouTube videos

- A web page can't read YouTube's descriptions or captions, so the app can't convert a video
  alone. Gemini accepts a public YouTube link directly.
- Some videos list their times in the description. Others only say them aloud, so reading the
  description isn't enough.
- Follow-along videos include talking between moves. Use the times the trainer states, not the
  length of the footage, and don't expect the timer to stay in step with the video.
- Workouts often rest after only some exercises, which is why each one can have its own rest.
- Trainers who explain drills are different from follow-alongs: often no reps, no times and no pace. The
  first prompt returned "no exercises" for two such videos on 27 December 2026. Its answer began with
  a yes/no field named `isWorkout`, which probably ruled out a lesson before listing anything. The
  answer now starts with a description of the video.
- Answers vary between runs. One of those videos failed, then converted with what was probably the same
  prompt, so one success or failure proves little. An empty answer is now tried on the second model.
- A 14-minute video ran past the 3-minute limit once descriptions were asked for, though it had finished
  before. Longer thinking is the likely cause, but Google may just have been slow. The app now asks for `thinkingLevel: 'low'` (3.8 Flash uses medium by default, and rejects minimal), and moves
  on to the lighter model when the first is too slow. The same video then converted, with six drills listed.
- An amount can be carried over from a neighbouring drill. A 30-second hold stated for one doorway stretch
  was also given to the next one.
- When nothing is found, the app shows what Google saw. That tells a wrong video from a missed one.
- The list can be incomplete. A video with about five drills came back with four, and drills done on
  both sides came back as one exercise. Check the list against the video before saving.
- Both shoulder videos have converted with the real service. Videos that mix reps with holds, or that
  run in timed rounds, have been tested only with made-up replies.
- Google's documentation gave `responseFormat` with `application/json`, which the API rejected.
  `responseMimeType` with `responseJsonSchema` passed its format check.
- Gemini's free tier covers up to 8 hours of YouTube video a day. Google calls this a preview.
- **This repo is public, so never commit an API key.** Each person enters their own in the app.

## Workout log

**Designing the input**

- Hevy shows the previous performance beside each set, and Strong tags sets as warm-up, failure or
  drop sets. The log borrows both ideas.
- Hevy and Strong use a table with a tick per set. This app uses large steppers and one
  "Save set" button instead. Values filled in from last time are then never mistaken for sets
  that were done, and the buttons are easy to hit mid-workout.
- Real notes needed more than weight x reps: ignition sets, effective reps (ER), plates, kg per
  side, and carries with no reps.
- Android can close the app between sets. Every set is saved as it's logged, with no "Finish" step,
  and the app reopens on the last tab used.

**Bodyweight exercises**

- "Bodyweight" is a unit on each set, not a setting on the exercise. It then travels in the sheet's
  existing data column, so nobody has to replace the script in their sheet.
- Bodyweight workouts are often noted as a total, such as "100 pull-ups". Saving that as one set of
  100 would be wrong, so "Total" is its own type of set.
- An app version from before this change reads a bodyweight set as 0 kg, so update the app before
  importing a backup made with a newer one.

**Guidance for an exercise**

- Guidance is one free-text field, not a list of cues to fill in. Notes from a video are typed or pasted in
  one go, often as "#1 ... #2 ..." without line breaks, so the app splits them only when showing them.
  What was typed is stored unchanged.
- It is edited on the logging screen itself. Opening another screen would lose the weight and reps
  already set for the next set.
- It opens by itself until the first set of the day is logged, then starts folded so the set controls are
  close to the top.
- The sheet has one row per exercise per day and no place for exercise details, so guidance isn't copied
  there. **Connecting a new phone to the sheet doesn't bring guidance back; a backup file does.**
- Importing fills in guidance only where an exercise has none, like the rest of the import.
- An app version from before this change drops guidance as soon as it saves the log, so don't go back to an
  older version without a backup.

**Reading an old spreadsheet**

- A diary with one free-text cell per day, several exercises in each, can't be split reliably by the
  importer. Converting it once by hand into a backup file is safer than teaching the app to guess.
- Handwritten cells vary too much to parse them all. Of 123 real records, 48 could be read fully as
  sets. The rest are kept word for word as remarks, which is safer than guessing.
- Apple Numbers adds a time when it exports dates, as in "18 Oct 2026 12:00 AM", with a narrow
  no-break space (U+202F) before AM. It looks like a normal space but doesn't match one. In a
  JavaScript regular expression, `\s` matches both.
- The first importer skipped columns whose date it couldn't read and said nothing, so most of a sheet
  could have gone missing. It now names what it leaves out. Test imports with a real export, not
  only with pasted cells.
- One sheet can mix date styles, such as 18 Oct 26, 18 Dec 2026 and 19/12/2026.

**Copying to Google Sheets**

- A web page can't write to a sheet by itself. An Apps Script inside the sheet needs no server and no
  Google sign-in in the app. It runs only in Google Sheets, not in Apple Numbers.
- Apps Script web apps don't answer the browser's CORS preflight request. Sending the JSON as a plain
  string, with no `Content-Type` header set, avoids the preflight.
- "Who has access: Anyone" is needed because the app doesn't sign in, so a key in the script
  protects the data. `@OnlyCurrentDoc` limits the script to its own spreadsheet.
- Only changed days are sent, and only those are replaced. Sending the whole log would let a new,
  empty phone wipe the sheet.
- After editing the script, deploy it as a new version of the same deployment. A new deployment gets
  a new address, which would have to be entered in the app again.
- First connected to a real Google Sheet on 26 December 2026. The app's existing records were copied
  to the "App log" tab. Later edits, removals and offline catch-up have been tested only against a
  simulated spreadsheet.
- Google's permission screen lists only "spreadsheets that this application has been installed in",
  which is `@OnlyCurrentDoc` at work. It calls the script "Untitled project" unless it's renamed.

**Keeping records private**

- The log is in `localStorage`, so it belongs to one phone and one address. Clearing site data
  erases it.
- **Exports and backups saved in the project folder can end up in this public repo.** `.gitignore`
  covers the usual file types, but keep personal records outside the folder. It doesn't protect
  files uploaded through GitHub's website.

## Streaks and ratings

- The streak counts weeks, not days. Strength training needs rest days, and a daily streak would
  reward skipping them. Days in a row is shown as a smaller number.
- Streaks and badges are worked out from the records each time and never stored, so workouts logged
  before this feature, or added late for a past day, count by themselves.
- Goals are stored with the week they start in. With a single goal, raising it would erase past streaks.
- A session is saved when the timer completes, before it's rated, because Android can close the app
  on that screen. For a test run, the person takes it out again there. Asking first would lose real
  workouts whenever the question went unanswered.
- Ratings are words, not 1 to 10. Five large buttons are easier to hit mid-workout than ten small ones.
- The sheet's script writes exactly seven columns, and a wider row would make it fail. Effort and pain
  therefore go in the Sets column as text and in the hidden app data, so nobody has to redeploy it.

## Development

- Screen readers read a back arrow labelled "Back" the same as the "Back" muscle group, so the arrow
  is labelled "Go back".
- macOS treats `Guidance.tsx` and `guidance.ts` as the same name, so an import can find the wrong one even though
  the build passes on Linux. Give files names that differ by more than capitals.
- Keep `node_modules` out of iCloud Drive if syncing gets slow. It holds thousands of files.
- Run `npm install` on the computer that will run the app. Some packages are specific to macOS
  or Linux.
