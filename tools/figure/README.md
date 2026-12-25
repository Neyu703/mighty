# Exercise figure (work in progress, not part of the app yet)

MakeHuman body (CC0, github.com/makehumancommunity/mpfb2) with muscle shapes transferred from the Z-Anatomy atlas in
`src/assets/full-body-*-mobile.glb` (CC BY-SA 4.0, so the derived model is CC BY-SA 4.0 too).

Run everything on Windows (needs git, node, pnpm, uv and the installed Edge; no admin, no visible windows):

```powershell
powershell -ExecutionPolicy Bypass -File tools\figure\figure.ps1
```

Work files (MakeHuman clone, packages, renders) stay outside the repo, by default in `E:\Projects\mighty-figure`
(`-Work`, or `FIGURE_WORK` for the single scripts). The check reports body parts running into each other (8 mm and up)
and technique numbers over 15 moments; the pictures end up in `v3\bewegungen.gif`.

Open: only squat and lat pulldown; wait for approval of the motion; export to a compressed skinned GLB for the app.
