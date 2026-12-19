# Pinch of Home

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

- Sign in with an email and a 8-digit code. No password.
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

## Voice notes and photos

- Record a voice note for a whole recipe or a single step. You can pause, resume, replay, and edit a transcript before saving. Original audio is kept in the private store (up to 5 minutes each).
- "Try to write a transcript as you speak" appears only where the phone supports speech-to-text. It is off by default and never fills in quantities or steps for you.
- Add a cover photo and one photo per step. Photos are compressed before upload.

## Also included

- Looks: Banana Leaf (default) and Picnic (red gingham). Menu, Settings, Look. Each also has a dark version: Brightness (Automatic, Light or Dark). The demo has the same choice under Menu, Appearance.
- Printable cookbook or single recipe as PDF: Menu, Export and backup.
- Plan tab: "Make shopping list from this plan" adds the ingredients you do not have in stock.

## Family touches (new)

- Hands-free cooking: the screen stays awake while you cook. Tap the speaker to hear a step read aloud. Where the phone supports it, the play button turns on voice commands (say "next", "back", "repeat" or "timer"; English only). The timer beeps and vibrates.
- Occasion menus: Plan tab, Menus. Group dishes, set the number of guests, and get one combined shopping list scaled to the guests.
- Household measures: Menu, Kitchen stock. Teach "Mum's katori = 150 ml" and use it as a unit; the recipe shows the millilitres.
- Ingredient nicknames: searching "jeera" finds "cumin". The built-in names are a starter list; add your family's words in Kitchen stock.
- Cooked-it notes: after cooking, save a one-line note. It shows on the recipe and before you cook it again.

## Measure slider (new)

- Every amount in the app is set with the measure slider: ingredient amounts in the recipe editor, amounts in Kitchen stock, and the millilitres of a household measure. Tap the amount button (for example "800 g") to open it.
- Pick the unit from the dropdown at the top. The ruler changes to suit the unit (grams, kilograms, millilitres, litres, teaspoons, tablespoons, cups, pieces, pinches, bunches, and your own household measures such as "Mum's katori").
- Drag the knob, or tap anywhere on the ruler. The − and + buttons nudge by one step, and you can also type an exact amount (1/2, 1 1/2 and ¼ all work).
- "Wider range" and "Finer range" switch between a detailed scale (up to 200 g) and a large one (up to 1000 g).
- Changing the unit converts the amount within the same kind: g and kg, and ml, l, tsp, tbsp, cup and household measures. 800 g becomes 0.75 kg.
- Quarters and halves show as ¼ ½ ¾ everywhere.
- The slider is `src/measure-slider.js` (no libraries) and the sheet around it is `src/measure.js`.

## Demo for buyers

- On the sign-in screen, tap "Try the demo". It opens sample recipes, a sample menu and measures. Nothing is saved to an account and nothing is sent to the cloud. "Exit" returns to sign-in.
- Share `https://andersonjones-dev.github.io/Kitchen-Journal/?demo=1` to open the demo directly.

## Licence (AppKey, ₹99 one-time)

- The app is listed in AppKey as `pinch-of-home`: one lifetime plan, ₹99, up to 5 devices. The licence screen, key entry and Razorpay payment use AppKey's existing licensing and checkout services.
- It is **switched off** for now. To switch it on at go-live, open `config.js` on GitHub and change `licenceRequired:false` to `licenceRequired:true`, then in AppKey set the product Pinch of Home to Active (a draft product cannot take payments).
- When on: each phone shows a lock screen once (Enter licence key, Buy for ₹99, or Try the demo). After that the licence is remembered and the app works offline for up to 7 days between online checks. Settings shows the licence status.
- Give yourself or anyone free access by issuing a complimentary licence in AppKey.

## Known limits

- Transcription depends on the phone and browser. It is not available everywhere.
- Links are saved as bookmarks. Nothing is copied from websites.
- PDF export uses the phone's print screen (choose Save as PDF). It is not a one-tap download.
- Cookbooks can only be created while online.
- Not yet tried on a real phone with the real database. The sync code was tested against a simulated server and the database rules against the real database.
