# Anatomy model: source and licence

`full-body-male-mobile.glb` and `full-body-female-mobile.glb` are **not** part of this project's own work.
The female model is, according to its author, an illustrative, anatomically unreviewed variant of the male one.

|              |                                                                                                      |
| ------------ | ---------------------------------------------------------------------------------------------------- |
| Source       | https://github.com/slfresh/fitmitwith-anatomy-atlas                                                  |
| Commit       | `4120ee68b6604b8f2f69105d6de6166fad4734c4`                                                           |
| Derived from | Z-Anatomy (https://github.com/Z-Anatomy/Models-of-human-anatomy) and BodyParts3D (DBCLS)             |
| Licence      | [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/)                                      |
| Changes      | Losslessly re-encoded with `gltf-transform meshopt --level high`; materials are replaced at runtime. |

## Figure shown in the app

`figure-male.glb`, `figure-female.glb` and the matching `.json` files are written by `tools/figure`: the body, rig and
weights of [MakeHuman / MPFB2](https://github.com/makehumancommunity/mpfb2) (CC0), with the muscle shapes of the two
anatomy models above transferred onto it. Because of those shapes they are licensed
[CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/). The `full-body-*` files are only their source.

## Exercise animations

`public/motion-1/` holds the animations of 187 exercises with their body models and equipment, copied by
`tools/motion/build.py`. The app and its build never ask the other project for anything.

|         |                                                                                                       |
| ------- | ----------------------------------------------------------------------------------------------------- |
| Source  | https://github.com/cihataykas/talktofit-3d-exercises                                                  |
| Commit  | `bb23e63eb1ffb52d192842584e12abadb783ffe4`                                                            |
| Licence | MIT; the gym machines come from [gym3d](https://github.com/devteamdrew/gym3d), also MIT               |
| Texts   | [LICENSE.txt](../../public/motion-1/LICENSE.txt), next to the files so that it is published with them |
| Changes | Packed with gzip, rigs and equipment joined; `wrist.ts` straightens wrists                            |
| Code    | `src/shared/three/motion/` is adapted from its web player                                             |
