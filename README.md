# Mighty

A workout tracker that runs in the browser, installs to the iPhone home screen and keeps every byte on the device.

## What it does

- Log sets with one tap, previous values prefilled, rest timer, screen stays on; an interrupted workout can be paused
- Unlimited templates, supersets, warm-up, drop and failure sets, back-off sets that follow the top set, RPE, notes
- Gym profiles with their own bars, plates and weight steps; the plate calculator shows the loaded bar in 3D
- Around 200 built-in exercises plus your own, tracked as weight, reps, body weight, time or distance
- A search that knows short forms (`rdl`, `ohp`), muscles and equipment, ranks the best match first and forgives light typos, everywhere in the app
- Strength level for squat, bench and deadlift against competition lifters ([OpenPowerlifting](https://www.openpowerlifting.org), public domain)
- A training calendar and the whole year at a glance; history and personal records per exercise, also as a multiple of body weight; a 3D figure shows what an exercise trains and, as a heat map, what you have trained
- Body weight, body fat and circumferences with history and charts; weight is counted into the volume of body-weight exercises if you like
- The weights each gym really has, odd stacks included: suggestions, warm-ups, drop sets and the step buttons only use those
- Substitutes per exercise in a template: machine taken, one tap and the workout goes on
- A week plan: templates on fixed days, today's one on the start page, single sessions moved without changing the week; sick and travel weeks keep the streak
- A short how-to for every built-in exercise, one tap from the workout; the texts are written for this project
- Progress photos that stay on the device, compared side by side
- Import from Strong, Hevy, FitNotes and Fitbod, experimentally also from StrongLifts 5x5, JEFIT and Liftosaur; one export that asks which app it is for; backup and restore ([details](docs/formats.md))
- Works offline; English and German

## Install on an iPhone

Open the site in Chrome or Safari, then Share → Add to Home Screen. Use the installed app: its data is separate from the browser tab.

## Development

Some building blocks come from [react-lib](https://github.com/Neyu703/react-lib), pinned to a commit in `package.json`. After a history rewrite there the pin has to move to the new commit.

```sh
pnpm install
pnpm dev                    # local server
pnpm build && pnpm preview  # production build
pnpm test                   # unit tests with 100 % coverage of core, db and store
pnpm e2e                    # full flow in a headless browser (run pnpm build first)
pnpm test:walk              # every screen measured, also at 200 % text (run pnpm build first)
pnpm check                  # everything CI runs: commit authors, tests, build, browser tests, update test
```

Before the first `pnpm check`, run `pnpm exec playwright install chromium` once.

### Parallel work

Give each task its own worktree, outside the checkout, so that several can run at once:

```sh
git fetch origin
git worktree add --no-track -b feat/<name> <worktrees>/<name> origin/develop
cd <worktrees>/<name>
pnpm install
```

Before pushing, merge `origin/develop` and run `pnpm check`, then push with
`git push origin HEAD:develop`. When the task is done: `git worktree remove <worktrees>/<name>`.

Exercises live in `tools/build_exercises.py`, the strength table is built by `tools/build_strength.py`, the product name in `src/config/app.ts`.

### Adding a setting

Each feature declares its settings in its own file under `src/settings`, using the builders in
`src/settings/define.ts`. One entry gives the type, the default, the check for stored and imported
values and the row, in both languages. A new file is registered with one line in
`src/core/settings.ts`, and the setting gets its place on a page and group in `src/settings/pages.ts`;
a test fails for a setting without one.

How the code is split: [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md).

## Limits

No watch app, widgets or Apple Health, and the rest timer cannot ring while the phone is locked: browsers do not allow it.

## Licence

Code: [PolyForm Noncommercial 1.0.0](LICENSE). The anatomy models are CC BY-SA 4.0, see [NOTICE](src/assets/NOTICE.md).
The exercise animations and their player are MIT, see [their licence](public/motion-1/LICENSE.txt).
