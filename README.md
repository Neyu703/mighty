# Mighty

A workout tracker that runs in the browser, installs to the iPhone home screen and keeps every byte on the device.

## What it does

- Log sets with one tap, previous values prefilled, rest timer, screen stays on
- Unlimited templates, supersets, warm-up, drop and failure sets, RPE, notes
- Gym profiles with their own bars, plates and weight steps
- Around 200 built-in exercises plus your own, tracked as weight, reps, body weight, time or distance
- A training calendar; history and personal records per exercise; a 3D figure shows what an exercise trains and, as a heat map, what you have trained
- Body weight, body fat and circumferences with history and charts; weight is counted into the volume of body-weight exercises if you like
- A short how-to for every built-in exercise, one tap from the workout; the texts are written for this project
- Progress photos that stay on the device, compared side by side
- Import from Strong, Hevy, FitNotes and Fitbod; export to Strong and Hevy; backup and restore
- Works offline; English and German

## Install on an iPhone

Open the site in Chrome or Safari, then Share → Add to Home Screen. Use the installed app: its data is separate from the browser tab.

## Development

Some building blocks come from the private repository `react-lib`, so `pnpm install` needs read access to it (SSH key or token). CI reads it with the secret `MIGHTY_LIBS`; pull requests from forks do not get it and cannot build. The library is pinned to a commit, so after a history rewrite there the pin in `package.json` has to move to the new one.

```sh
pnpm install
pnpm dev                    # local server
pnpm build && pnpm preview  # production build
pnpm test                   # unit tests with 100 % coverage of core, db and store
pnpm e2e -- export.csv      # full flow in a headless browser (run pnpm build first)
```

Exercises live in `tools/build_exercises.py`, the product name in `src/config/app.ts`.

### Adding a setting

Each feature declares its settings in its own file under `src/settings`, using the builders in
`src/settings/define.ts`. One entry gives the type, the default, the check for stored and imported
values and the row on the settings page, in both languages. A new file is registered with one line in
`src/core/settings.ts`.

How the code is split: [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md).

## Limits

No watch app, widgets or Apple Health, and the rest timer cannot ring while the phone is locked: browsers do not allow it.

## Licence

Code: [PolyForm Noncommercial 1.0.0](LICENSE). The anatomy models are CC BY-SA 4.0, see [NOTICE](src/assets/NOTICE.md).
