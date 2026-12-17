# My Kitchen Journal

Recipes worth remembering. A personal and shared family cookbook that works on iPhone and Android, installs to the Home Screen and opens offline.

Designed by Anderson Jones. © 2026 Anderson Jones. All rights reserved.

## What is in this folder

| File | What it does |
|---|---|
| `index.html` | The whole app (built from the parts in `src/`) |
| `config.js` | The database address and public key. Safe to keep public. Edit this file on GitHub if the database ever moves |
| `sw.js` | Offline copy. Its VERSION number is raised on every change so phones update |
| `manifest.webmanifest`, `icons/` | Home Screen name and icons |
| `supabase/setup.sql` | The full database: tables, access rules, photo storage. Safe to run again |
| `.github/workflows/keep-alive.yml` | Pings the free database every 3 days so it never pauses, plus a monthly heartbeat commit |
| `src/`, `build.py` | Source parts. Run `python3 build.py` to rebuild `index.html` |

## How it works

- Sign in with an email and a 6-digit code. No password.
- Recipes belong to the person who adds them. Cookbooks only link to recipes, so one recipe can sit in several cookbooks without copies.
- Roles: Owner, Editor, Contributor, Viewer. The database enforces them, not just the screen.
- A private recipe is visible only to its owner.
- Everything is also kept on the phone. If you are offline, edits are saved and sent when you reconnect.
- If two people change the same recipe, the first save wins and the second person's version is kept as a separate "(my edit)" copy. Nothing is silently overwritten.
- Deleting a cookbook never deletes recipes. Deleting a recipe asks first.
- Photos go to a private store. Only cookbook members can see them.

## Deploy (GitHub Pages)

1. Settings, Pages, Branch `main`, folder `/ (root)`, Save.
2. Open `https://andersonjones-dev.github.io/Kitchen-Journal/` in Safari or Chrome and add it to your Home Screen.
3. To update: push new files. Phones show "A new version is ready" with an Update button.

## Backup and recovery

- In the app: menu, Export and backup. Gives a readable cookbook or a JSON file of everything.
- The database is in the Let's Go Supabase project (tables start with `kj_`). To rebuild from scratch, run `supabase/setup.sql` in the SQL editor.

## Testing

Checked so far: sign-in, saving, favourites, reload from the cloud, offline edits then sync, and the conflict copy (against a mock server). All 14 database access checks pass (viewer cannot edit, outsiders see nothing, private recipes stay private, invites, anonymous users blocked, deleting a cookbook keeps recipes).

## Known limits

- Voice notes are not recorded yet. The recorder in this build only shows a timer.
- Step photos are counted but not stored. The cover photo is stored.
- Links are saved as bookmarks. Nothing is copied from websites.
- Export is text or JSON. PDF export is not built.
- Cookbooks can only be created while online.
- No dark theme yet.
