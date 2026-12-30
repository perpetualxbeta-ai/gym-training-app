# Rules for Claude and other coding agents

This repository is public. Never commit keys, personal records, addresses or health data, and never write private details in issues, pull requests or commit messages.

## Before you change anything

- **Smallest change that works.** No extra refactoring. Mention other problems, but don't fix them unasked.
- **Ask first** before touching login or access rules, payments, or the structure of saved data.
- **Nothing public without the owner's approval.** That covers new pages, endpoints, preview links and test sites. New ones start behind a login checked on the server, passkeys preferred.
- **Sensitive data needs a short threat model first:** what data, where it goes, who could reach it, what could go wrong. Warn plainly about real risks.

## Keys

- Never hardcode, print or log a key. Read it from an environment variable or the host's secret store.
- No keys in anything the browser loads: HTML, JavaScript, source maps, addresses or browser storage.
- Keep `.env` and `.dev.vars` out of git.
- Never leave an unused key, service or piece of infrastructure in place without the owner's approval. Otherwise delete it too, after checking that nothing uses it.

## Input, images and dependencies

- Check everything from the user on the server, even if the form checks it: type, length, range and allowed values.
- Load images only from this project or a site the owner approved by name. The security policy in `public/_headers` enforces this. Don't loosen it without asking.
- Pin exact versions and commit the lock file. Never use `latest`, `^` or `~`. Ask before adding or upgrading anything.

## Before you say it's done

- Work out every figure with code, and check it a second way.
- Show a dry run before imports, bulk edits, deletions and deployments, then wait for a yes.
- Run the checks and paste the real output, failures included: `npm run build`, which includes the type check. Never say "should work now".

## This project

- Workout logs, pain ratings and spreadsheets are personal. `.gitignore` keeps them out; don't work around it.
- Two keys are typed in by the user and kept in the phone's `localStorage`: the Gemini key and the Google Sheet key. This is an exception to the rule above until they move to a server. Don't add more.
