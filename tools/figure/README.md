# Exercise figure

MakeHuman body (CC0, github.com/makehumancommunity/mpfb2) with muscle shapes transferred from the Z-Anatomy atlas in
`src/assets/full-body-*-mobile.glb` (CC BY-SA 4.0, so the derived model is CC BY-SA 4.0 too).

Run everything on Windows (needs git, node, pnpm, uv and the installed Edge; no admin, no visible windows):

```powershell
powershell -ExecutionPolicy Bypass -File tools\figure\figure.ps1
```

Work files (MakeHuman clone, packages, renders) stay outside the repo, by default in `E:\Projects\mighty-figure`
(`-Work`, or `FIGURE_WORK` for the single scripts). The check reports body parts running into each other (8 mm and up)
and technique numbers over 15 moments; the pictures end up in `v3\bewegungen.gif`.

The last step (`export.mjs`) writes what the app loads: `src/assets/figure-<sex>.glb` (the body) and
`figure-<sex>.json` (bone turns per exercise, 15 moments of half a repetition). The app shows the squat and the lat
pulldown.

## Adding an exercise

Pick a short name such as `deadlift`; the same name is used everywhere. `squat` (free weight) and `latpulldown`
(machine) are the two templates.

1. `render5.html`, `EXERCISES`: add an entry with `primary`, `secondary`, `cam`, `look`, `fov`, `pose(t)` and
   `gear(joints, pose)`. `t` runs from 0 (start) to 1 (end of the movement). `pose` places pelvis, torso lean, bar,
   grips, elbows, feet and knees; take body measures from the bones (`H('neck01')`) so both sexes fit.
2. `check.cjs` (list of names) and `check.py` (technique numbers, as for the two existing lifts): add the exercise.
3. `frames.py` and `out5.py`: add it to the GIF if you want to judge the motion there.
4. Run `figure.ps1`. The check must report no penetration for both sexes; then look at the pictures. It rewrites the
   files in `src/assets`, so commit them.
5. `src/shared/three/figure/figure.ts`: add the name to `MotionName`.
6. `src/shared/three/figure/gear.ts`: build the equipment (the app has its own copy of the `gear` from step 1) and
   return it from `createGear`.
7. `src/ui/components/motionScene.ts`: add the camera to `CAMERAS` (the values of step 1).
8. `src/ui/components/MuscleModel.tsx`: map the catalogue exercise ids to the name in `MOTIONS`.
9. `pnpm check`, and watch the exercise under History or Exercises, tab "Guide".

The files hold all exercises and are cached for offline use, so keep an eye on the size of the JSON files (about
100 kB per exercise and sex before compression).
