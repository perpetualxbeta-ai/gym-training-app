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
- The first deploy opens a browser window to authorize Wrangler, Cloudflare's upload tool.
- Wrangler's warning recommending `cf` can be ignored.

**Pick the address before installing.** Saved timers and the installed app belong to one address.
Renaming the project means installing again and losing saved timers.

## Testing on a phone

- Chrome allows install, offline use and screen wake lock only on trusted HTTPS addresses. A
  plain `http://192.168…` address runs the timer, but the screen can sleep.
- `npm run dev:https` has a self-signed certificate. That is enough for wake lock, but not for
  installing or offline use.
- Office, condo and gym Wi-Fi often stop devices from reaching each other. A phone hotspot works.
- `crypto.randomUUID` doesn't exist on plain HTTP, so `newId` in `config.ts` avoids it.

## Installed app and updates

- The app opens from its offline copy, so a new version shows up after a restart, sometimes
  without the update button appearing.
- An app installed from a deleted site keeps opening from its offline copy and never updates.
  Uninstall it and install from the current address.
- Updates wait for a tap (`registerType: 'prompt'`). An automatic reload could end a workout.
- Changes to the web manifest, such as the share sheet entry, can take a day to reach an
  installed app.

## Sound and timing

- Chrome plays no sound or speech until the page is tapped, so both are unlocked in the tap on a
  start button.
- Android can drop a phrase spoken in the same instant as `speechSynthesis.cancel()`. A 50 ms gap
  avoids it.
- The timer compares clock times instead of counting ticks, so it stays right if Android pauses
  the page. Beeps are scheduled on the audio clock about 100 ms ahead.

## YouTube videos

- A web page can't read YouTube's descriptions or captions, so the app can't convert a video
  alone. Gemini accepts a public YouTube link directly.
- Some videos list their times in the description. Others only say them aloud, so reading the
  description isn't enough.
- Follow-along videos include talking between moves. Use the times the trainer states, not the
  length of the footage, and don't expect the timer to stay in step with the video.
- Workouts often rest after only some exercises, which is why each one can have its own rest.
- Google's documentation gave `responseFormat` with `application/json`, which the API rejected.
  `responseMimeType` with `responseJsonSchema` passed its format check.
- Gemini's free tier covers up to 8 hours of YouTube video a day. Google calls this a preview.
- **This repo is public, so never commit an API key.** Each person enters their own in the app.

## Development

- Keep `node_modules` out of iCloud Drive if syncing gets slow. It holds thousands of files.
- Run `npm install` on the computer that will run the app. Some packages are specific to macOS
  or Linux.
