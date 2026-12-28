# How the code is split

Every feature has its own place and a small interface. Numbers and content are data, not code.

| Folder                  | Holds                                                                                                                                                   | May import                                          |
| ----------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------- |
| `src/shared/`           | Widgets and helpers without store, translations or fitness logic (sheets, pads, choice fields). Texts arrive as props, so they can move into a library. | `shared` only                                       |
| `src/data/`             | Exercises, steps, rep ranges                                                                                                                            | types                                               |
| `src/settings/`         | One file per feature that declares its settings (see README)                                                                                            | `core`, `data`                                      |
| `src/core/`             | Pure logic with 100 % test coverage                                                                                                                     | `data`, `shared`                                    |
| `src/db/`, `src/store/` | Persistence and state                                                                                                                                   | `core`, `data`                                      |
| `src/features/<name>/`  | One feature: its components and an `index` or a single entry component                                                                                  | the layers above, not the insides of other features |
| `src/ui/`               | Screens that put features together                                                                                                                      | everything                                          |

## Rules

- Use another feature only through what it exports for that purpose.
- Texts of a feature live in `src/i18n/sections/<feature>.ts`, English and German side by side (`de: typeof en`, so a missing text is a type error). A new feature adds its file and one line to each list in `src/i18n/sections.ts`, in alphabetical order. `en.ts` and `de.ts` hold no texts.
- State lives in one file per slice under `src/store/slices/`. Global styles are partials in `src/styles/workout/`, `src/styles/layout/` and `src/styles/charts/`; their order in `_index.scss` is the cascade order. Styles of a new feature live next to its component.
- Components in `src/ui/components/` that share a name with one in `src/shared/ui/` only add translated texts.
- Styles of shared widgets use the CSS variables of the theme, never fixed colours.
- A 3D view builds on `src/shared/three/`: `useScene` loads it on first use and keeps a flat fallback (no WebGL, reduced motion, lost context), `createStage` draws on demand and frees everything. `addZoom` adds pinch and double tap without taking the scrolling away.
- A change to stored data needs a migration and a test (`src/settings/`, `src/db/database.ts`).
- One branch and pull request per piece. Once CI is green, rebase it on `develop` and push `develop` by fast-forward; the pull request then shows as merged. The GitHub merge button writes another committer name, and `tools/check_commits.sh` fails on it. CI also updates from the previous build (`tests/update.mjs`).
