"""Builds body.json: CC0 MakeHuman body (male, athletic) with rig, weights and muscle labels taken from the atlas."""
import os
import gzip
import json
from pathlib import Path

import numpy as np

from paths import OUT, REPO, WORK

os.chdir(OUT)
MH = WORK / "mpfb2/src/mpfb/data"

verts: list[list[float]] = []
faces: list[list[int]] = []
groups: dict[str, set[int]] = {}
group = ""
for line in (MH / "3dobjs/base.obj").read_text().splitlines():
    if line.startswith("v "):
        verts.append([float(x) for x in line.split()[1:4]])
    elif line.startswith("g "):
        group = line[2:].strip()
    elif line.startswith("f "):
        idx = [int(part.split("/")[0]) - 1 for part in line.split()[1:]]
        groups.setdefault(group, set()).update(idx)
        if group == "body":
            faces.append(idx)
V = np.array(verts)


def target(name: str, weight: float) -> None:
    for line in gzip.open(MH / f"targets/macrodetails/{name}.target.gz", "rt").read().splitlines():
        parts = line.split()
        if len(parts) == 4 and parts[0].isdigit():
            V[int(parts[0])] += weight * np.array([float(x) for x in parts[1:]])


SEX = os.environ.get("SEX", "M")
g_ = "male" if SEX == "M" else "female"
target(f"caucasian-{g_}-young", 1.0)
target(f"universal-{g_}-young-maxmuscle-averageweight", 1.0 if SEX == "M" else .45)
target(f"universal-{g_}-young-averagemuscle-averageweight", 0.0 if SEX == "M" else .55)
V *= 0.1  # decimetres to metres
V[:, 1] -= V[sorted(groups["body"]), 1].min()

rig = json.loads((MH / "rigs/standard/rig.default.json").read_text())
bones = rig.get("bones", rig)


def joint(spec: dict) -> np.ndarray:
    if spec["strategy"] == "CUBE":
        return V[sorted(groups[spec["cube_name"]])].mean(axis=0)
    if spec["strategy"] == "VERTEX":
        return V[spec["vertex_index"]]
    return V[spec["vertex_indices"]].mean(axis=0)


heads = {n: joint(b["head"]) for n, b in bones.items()}
tails = {n: joint(b["tail"]) for n, b in bones.items()}
order: list[str] = []
while len(order) < len(bones):
    order += [n for n, b in bones.items() if n not in order and (not b.get("parent") or b["parent"] in order)]
names = order
index = {n: i for i, n in enumerate(names)}

raw = json.loads((MH / "rigs/standard/weights.default.json").read_text())["weights"]
nv = len(V)
W = np.zeros((nv, len(names)))
for bone, pairs in raw.items():
    for vi, w in pairs:
        W[vi, index[bone]] = w
body = sorted(groups["body"])
remap = {old: new for new, old in enumerate(body)}
P = V[body].copy()
W = W[body]
W /= np.maximum(W.sum(axis=1, keepdims=True), 1e-9)
F = np.array([[remap[i] for i in f] for f in faces])

dom = [names[i] for i in W.argmax(axis=1)]

# ---- faceless mannequin head: pull the head onto a fitted ellipsoid ----
neck_top = heads["head"][1]
headish = np.zeros(len(P))
for i, n in enumerate(names):
    if n == "head" or any(n.startswith(p) for p in ("jaw", "eye", "orbicularis", "oris", "levator", "oculi", "risorius", "temporalis", "tongue", "special")):
        headish += W[:, i]
top = P[:, 1].max()
blend = np.clip((headish - 0.2) / 0.5, 0, 1) * np.clip((P[:, 1] - (neck_top - 0.02)) / 0.04, 0, 1)

edges = set()
for f in F:
    for a, b in zip(f, np.roll(f, -1)):
        edges.add((min(a, b), max(a, b)))
E = np.array(sorted(edges))


def neighbours_mean(X: np.ndarray, E: np.ndarray) -> np.ndarray:
    total = np.zeros_like(X)
    count = np.zeros(len(X))
    for a, b in ((0, 1), (1, 0)):
        np.add.at(total, E[:, a], X[E[:, b]])
        np.add.at(count, E[:, a], 1)
    return total / np.maximum(count, 1)[:, None]


front = np.clip((P[:, 2] - heads["head"][2] - 0.01) / 0.04, 0, 1)
smooth_mask = (blend * (0.45 + 0.55 * front))[:, None]
for _ in range(45 if os.environ['LOOK'] == 'A' else 3):  # Taubin: smooth without shrinking
    P += (neighbours_mean(P, E) - P) * 0.55 * smooth_mask
    P -= (neighbours_mean(P, E) - P) * 0.53 * smooth_mask


# ---- Catmull-Clark subdivision (positions and weights) ----
def subdivide(P: np.ndarray, W: np.ndarray, F: np.ndarray) -> tuple[np.ndarray, np.ndarray, np.ndarray]:
    edge_id: dict[tuple[int, int], int] = {}
    edge_faces: list[list[int]] = []
    face_edges = np.zeros_like(F)
    for fi, f in enumerate(F):
        for k in range(4):
            key = tuple(sorted((int(f[k]), int(f[(k + 1) % 4]))))
            if key not in edge_id:
                edge_id[key] = len(edge_faces)
                edge_faces.append([])
            edge_faces[edge_id[key]].append(fi)
            face_edges[fi, k] = edge_id[key]
    E = np.array(list(edge_id))
    FP, FW = P[F].mean(axis=1), W[F].mean(axis=1)
    EP, EW = P[E].mean(axis=1), W[E].mean(axis=1)
    interior = np.array([len(x) == 2 for x in edge_faces])
    ef = np.array([x if len(x) == 2 else [x[0], x[0]] for x in edge_faces])
    EPs = np.where(interior[:, None], (EP * 2 + FP[ef[:, 0]] + FP[ef[:, 1]]) / 4, EP)
    n = len(P)
    fsum, fcnt, esum, ecnt = np.zeros((n, 3)), np.zeros(n), np.zeros((n, 3)), np.zeros(n)
    for k in range(4):
        np.add.at(fsum, F[:, k], FP)
        np.add.at(fcnt, F[:, k], 1)
    for k in range(2):
        np.add.at(esum, E[:, k], EP)
        np.add.at(ecnt, E[:, k], 1)
    boundary = np.zeros(n, bool)
    boundary[E[~interior].ravel()] = True
    m = np.maximum(fcnt, 1)
    VP = (fsum / m[:, None] + 2 * esum / np.maximum(ecnt, 1)[:, None] + (m - 3)[:, None] * P) / m[:, None]
    VP[boundary] = P[boundary]
    NF = []
    for fi, f in enumerate(F):
        for k in range(4):
            NF.append([f[k], n + face_edges[fi, k], n + len(E) + fi, n + face_edges[fi, k - 1]])
    return np.vstack([VP, EPs, FP]), np.vstack([W, EW, FW]), np.array(NF)


P0, W0 = P.copy(), W.copy()
P, W, F = subdivide(P, W, F)
dom = [names[i] for i in W.argmax(axis=1)]

