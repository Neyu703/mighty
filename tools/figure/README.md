# Exercise figure (work in progress, not part of the app yet)

MakeHuman body (CC0, github.com/makehumancommunity/mpfb2) with muscle shapes transferred from the Z-Anatomy atlas in
`src/assets/full-body-*-mobile.glb` (CC BY-SA 4.0, so the derived model is CC BY-SA 4.0 too).

The scripts still use fixed paths under `/tmp/body` and `/home/user/mighty`; adjust them first. Layout they expect:
`mpfb2/` (sparse clone: src/mpfb/data 3dobjs, rigs/standard, targets/macrodetails), `js/` (three@0.186.1,
@gltf-transform/core, extensions, functions, meshoptimizer) and `v3/` (these files). Python needs numpy, scipy, Pillow.

1. In `js/`: `node dump.mjs <atlas.glb> ../atlas.json` (male) and `../atlas_f.json` (female).
2. In `v3/`: `SEX=M LOOK=B python3 build4.py`, then `SEX=F LOOK=B python3 build4.py`.
3. Check every exercise for both sexes: `node check.js render5.html M posed_M.json && python3 check.py M posed_M.json`.
   It reports body parts running into each other (8 mm and up) and technique numbers over 15 moments.
4. Pictures: `python3 j5.py M && node shot5.js j5_M.json M`. `out5.py` builds the GIF from frames `f/<M|F>_gs##.png`
   and `_gl##.png` rendered with `draw("squat"|"latpulldown", t, 430)`.

Open: only squat and lat pulldown; wait for approval of the motion; export to a compressed skinned GLB for the app.
