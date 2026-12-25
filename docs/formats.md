# Import and export

Every file is read into one exchange model (`src/core/formats/types.ts`, versioned) and written from it, so
no app's layout is converted straight into another's. One adapter per app lives in `src/core/formats`; a new
one is listed in `index.ts`.

| App             | Read         | Written | Can the app take the file back in?                                 | Layout checked against                     |
| --------------- | ------------ | ------- | ------------------------------------------------------------------ | ------------------------------------------ |
| Strong          | yes          | yes     | No, Strong has no CSV import of its own                            | Several public exports and open importers  |
| Hevy            | yes          | yes     | Only Strong's layout, in kg ([Hevy help][hevy]); offered as "Hevy" | Hevy's help for the import, open importers |
| FitNotes        | yes          | yes     | Not tried on a device                                              | Open importers                             |
| Fitbod          | yes          | yes     | No documented import                                               | Open importers, never a real export        |
| StrongLifts 5x5 | experimental | no      | Nothing is written for it                                          | An open importer and its fixtures          |
| JEFIT           | experimental | no      | Nothing is written for it                                          | Open importers, never a real export        |
| Liftosaur       | experimental | no      | Nothing is written for it                                          | Liftosaur's own export code                |

Experimental adapters say so in the import preview. JEFIT names no weight unit, so the preview asks for it.
StrongLifts and JEFIT have no workout duration in every file, and Liftosaur's reps of the left side are not read.

"Read" and "written" mean tested with invented files, including round trips. Nothing but Strong has been run
with a real export of the maintainer.

[hevy]: https://help.hevyapp.com/hc/en-us/articles/38001424401943

## What a file cannot hold

The export sheet names it before saving. A full backup holds everything, templates and settings included.
