# Apple Health

A web app cannot write to Apple Health. A shortcut can, so Mighty hands it each workout through a
link. Turn on **Settings > Apple Health > Offer Apple Health after a workout**; the same page shows
these steps.

Build the shortcut once in the Shortcuts app and name it `Mighty to Health`:

1. **Get dictionary from** the shortcut input.
2. **Get dictionary value** for `start`, then for `minutes`.
3. **Log workout**: type strength training, date `start`, duration `minutes`.

After finishing a workout, **Send to Apple Health** on the summary starts it.

Not yet tried on a real iPhone.
