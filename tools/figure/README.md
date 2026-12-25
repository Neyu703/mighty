# Muscle map figure

MakeHuman body (CC0, github.com/makehumancommunity/mpfb2) with muscle shapes transferred from the Z-Anatomy atlas in
`src/assets/full-body-*-mobile.glb` (CC BY-SA 4.0, so the derived model is CC BY-SA 4.0 too).

Run everything on Windows (needs git, node, pnpm and uv; no admin, no windows):

```powershell
powershell -ExecutionPolicy Bypass -File tools\figure\figure.ps1
```

Work files (MakeHuman clone, packages, intermediate bodies) stay outside the repo, by default in
`E:\Projects\mighty-figure` (`-Work`, or `FIGURE_WORK` for the single scripts).

The last step (`export.mjs`) writes what the app loads: `src/assets/figure-<sex>.glb` (the body) and
`figure-<sex>.json` (where the clothes and the hair end). Look at the result in the app under Exercises, tab "Guide",
and commit the files.
