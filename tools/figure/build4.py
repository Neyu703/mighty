"""MakeHuman CC0 body + rig, with muscle shapes transferred from the Z-Anatomy atlas (CC BY-SA 4.0)."""
from pathlib import Path
exec((Path(__file__).parent / 'base4.py').read_text(encoding='utf-8'))
LOOK = os.environ['LOOK']
from scipy.spatial import cKDTree
from scipy.optimize import least_squares
from scipy.spatial.transform import Rotation as R

atlas = json.loads((WORK / ('atlas.json' if SEX == 'M' else 'atlas_f.json')).read_text(encoding='utf-8'))
mus = [m for m in atlas if m['extras'].get('layer') == 'superficial' or m['extras'].get('group') == 'Spinal extensors']
def surf(m):
    p = np.array(m['p']).reshape(-1, 3); t = np.array(m['t']).reshape(-1, 3)
    return np.vstack([p, p[t].mean(axis=1)])
pts = [surf(m) for m in mus]
pts = [p[p[:, 2] > -.02] if m['extras']['key'] == 'serratus_anterior' else p for m, p in zip(mus, pts)]
AP = np.vstack(pts); AL = np.concatenate([np.full(len(p), i) for i, p in enumerate(pts)])

from scipy.spatial import ConvexHull
chest_y = (heads['upperarm01.L'][1] - .13)
ed = np.unique(np.sort(np.vstack([F[:, [0, 1]], F[:, [1, 2]], F[:, [2, 3]], F[:, [3, 0]]]), axis=1), axis=0)
soft = np.zeros(len(P))
for n_ in ('breast.L', 'breast.R'):
    soft = np.maximum(soft, np.clip((.06 - np.linalg.norm(P[:, :2] - tails[n_][:2], axis=1)) / .02, 0, 1) * (P[:, 2] > 0))
for _ in range(150 if os.environ.get('SEX', 'M') == 'M' else 40):
    P += (neighbours_mean(P, ed) - P) * .55 * soft[:, None]
    P -= (neighbours_mean(P, ed) - P) * .5 * soft[:, None]

bi = {n: i for i, n in enumerate(names)}
H_ = np.array([heads[n] for n in names])
par = [index.get(bones[n].get("parent") or "", -1) for n in names]
def pose(X, Wm, q):
    s, ty, tz, sa, sl = q[:5]
    local = {}
    for k, (bone, off) in enumerate([("upperarm01", 5), ("lowerarm01", 8), ("upperleg01", 11), ("lowerleg01", 14)]):
        rv = q[off:off + 3]
        local[bone + ".L"] = R.from_rotvec(rv).as_matrix()
        local[bone + ".R"] = R.from_rotvec(rv * [1, -1, -1]).as_matrix()
    scale = {"upperarm01.L": sa, "upperarm01.R": sa, "upperleg01.L": sl, "upperleg01.R": sl}
    T = []
    for i, n in enumerate(names):
        M = np.eye(4)
        if n in local or n in scale:
            A = local.get(n, np.eye(3)) * scale.get(n, 1.0)
            M[:3, :3] = A; M[:3, 3] = H_[i] - A @ H_[i]
        T.append(M if par[i] < 0 else T[par[i]] @ M)
    out = np.zeros_like(X)
    for i in np.nonzero(Wm.any(axis=0))[0]:
        sel = np.nonzero(Wm[:, i])[0]
        out[sel] += Wm[sel, i, None] * (X[sel] @ T[i][:3, :3].T + T[i][:3, 3])
    return out * s + [0, ty, tz]

def stem(n): return n.split(".")[0].rstrip("0123456789-_")
d0 = [names[i] for i in W0.argmax(axis=1)]
TRUNK = {"spine", "root", "pelvis", "clavicle", "shoulder", "breast", "neck", "upperarm", "lowerarm", "upperleg", "lowerleg"}
core0 = np.array([stem(n) in TRUNK for n in d0])
target_pts = AP[::7]
target_pts = target_pts[(target_pts[:, 1] > .12)]
def res(q):
    X = pose(P0, W0, q)
    t = cKDTree(X); _, j = t.query(target_pts)
    a = (target_pts - X[j]).ravel()
    ta = cKDTree(AP[::3]); _, k = ta.query(X[core0][::2])
    b = (X[core0][::2] - AP[::3][k]).ravel() * .7
    return np.concatenate([a, b])
def aim(a, b):
    a = a / np.linalg.norm(a); b = np.array(b) / np.linalg.norm(b)
    c = np.cross(a, b); n = np.linalg.norm(c)
    return c / n * np.arctan2(n, a @ b)
q0 = np.zeros(17); q0[0] = 1; q0[3] = 1; q0[4] = 1
ua = heads["lowerarm01.L"] - heads["upperarm01.L"]
q0[5:8] = aim(ua, [.17, -1, 0])
print('start', np.abs(res(q0)).mean())
lim = np.array([.15, .06, .06, .06, .06, 1.6, 1.6, 1.6, .9, .9, .9, .12, .12, .12, .08, .08, .08])
sol = least_squares(res, q0, bounds=(q0 - lim, q0 + lim), loss='soft_l1', f_scale=.015, max_nfev=60, x_scale=.1, diff_step=1e-6)
q = sol.x
print('fit', np.abs(res(q)).mean(), q.round(3))

X = pose(P, W, q)
json.dump({"x": np.round(X, 4).tolist()}, open('fit.json', 'w'))
tree = cKDTree(AP)
dist, j = tree.query(X)
dom = [names[i] for i in W.argmax(axis=1)]
skin_ok = np.array([stem(n) in TRUNK for n in dom])
def vn(Q):
    tri = np.vstack([F[:, [0, 1, 2]], F[:, [0, 2, 3]]])
    fn = np.cross(Q[tri[:, 1]] - Q[tri[:, 0]], Q[tri[:, 2]] - Q[tri[:, 0]])
    nn = np.zeros_like(Q)
    for k in range(3):
        np.add.at(nn, tri[:, k], fn)
    return nn / np.maximum(np.linalg.norm(nn, axis=1, keepdims=True), 1e-12)
# the outermost muscle above a skin point wins over a deeper one that happens to be nearer
NX = vn(X)
dk, jk = tree.query(X, k=160, distance_upper_bound=.05)
off = AP[np.minimum(jk, len(AP) - 1)] - X[:, None]
h = np.einsum('vkc,vc->vk', off, NX)
lat = np.linalg.norm(off - h[..., None] * NX[:, None], axis=2)
score = np.where((jk < len(AP)) & (lat < .012) & (np.abs(h) < .04), h, -np.inf)
pick = score.argmax(axis=1)
j = np.where(np.isfinite(score.max(axis=1)), jk[np.arange(len(X)), pick], j)
lab = np.where((dist < .045) & skin_ok, AL[np.minimum(j, len(AP) - 1)], -1)
tri_edges = np.unique(np.sort(np.vstack([F[:, [0, 1]], F[:, [1, 2]], F[:, [2, 3]], F[:, [3, 0]]]), axis=1), axis=0)
adj_i = np.concatenate([tri_edges[:, 0], tri_edges[:, 1]]); adj_j = np.concatenate([tri_edges[:, 1], tri_edges[:, 0]])
from scipy.sparse import csr_matrix
A = csr_matrix((np.ones(len(adj_i)), (adj_i, adj_j)), (len(X), len(X)))
A = A.multiply(1 / np.maximum(np.asarray(A.sum(axis=1)), 1)).tocsr()
onehot = np.zeros((len(X), len(mus) + 1)); onehot[np.arange(len(X)), lab] = 1
for _ in range(14):
    onehot = .4 * onehot + .6 * (A @ onehot)
lab = onehot.argmax(axis=1); lab[lab == len(mus)] = -1

import re, os
ts = (REPO / 'src/core/anatomy.ts').read_text(encoding='utf-8')
BY_GROUP = dict(re.findall(r'^  "?([A-Z][\w ]+?)"?: "(\w+)"', ts, re.M))
BY_KEY = dict(re.findall(r'^  (gluteus_\w+|tensor_\w+): "(\w+)"', ts, re.M))
SKIP = {'serratus_anterior', 'serratus_posterior_inferior', 'serratus_posterior_superior', 'pectoralis_minor'}
app = [None if m['extras']['key'] in SKIP else BY_KEY.get(m['extras']['key']) or BY_GROUP.get(m['extras']['group']) for m in mus]
vapp = np.array([app[l] if l >= 0 else None for l in lab], dtype=object)
# the lat mesh carries the lumbar aponeurosis; only the muscle belly is painted
low = (vapp == 'lats') & (X[:, 1] < np.interp(np.abs(X[:, 0]), [0, .11], [X[:, 1].max() * .71, X[:, 1].max() * .60]))
vapp[low] = None

sdf = {}
for g in sorted({a for a in app if a}):
    v = (vapp == g).astype(float)
    for _ in range(12):
        v = .4 * v + .6 * (A @ v)
    sdf[g] = (v - .5) * .02

# one muscle = one key and side; its border becomes a groove
key = np.array([(mus[l]['extras']['muscleId'] if l >= 0 else '') for l in lab])
diff = key[tri_edges[:, 0]] != key[tri_edges[:, 1]]
mid = X[tri_edges[diff]].mean(axis=1)
groove = np.minimum(cKDTree(mid).query(X)[0], .05)
for _ in range(2):
    groove = .5 * groove + .5 * (A @ groove)

def normals(P):
    tri = np.vstack([F[:, [0, 1, 2]], F[:, [0, 2, 3]]])
    fn = np.cross(P[tri[:, 1]] - P[tri[:, 0]], P[tri[:, 2]] - P[tri[:, 0]])
    n = np.zeros_like(P)
    for k in range(3):
        np.add.at(n, tri[:, k], fn)
    return n / np.maximum(np.linalg.norm(n, axis=1, keepdims=True), 1e-12)
inside = np.where(lab >= 0, groove, 0)
bulge = .0050 * np.sqrt(np.clip(inside / .018, 0, 1)) * (lab >= 0)
dent = .0030 * np.clip(1 - groove / .009, 0, 1) * (lab >= 0)
disp = bulge - dent
for _ in range(2):
    disp = .5 * disp + .5 * (A @ disp)
disp *= (1 - soft) * (1.0 if SEX == 'M' else .55)
groove = np.where(soft > .3, .05, groove)
P += normals(P) * disp[:, None]
groove = np.where(lab >= 0, groove, .05)

GROW = {'shoulders': .011, 'chest': .006, 'biceps': .006, 'triceps': .006, 'lats': .010, 'traps': .005, 'quads': .004, 'calves': .003, 'forearms': .0035, 'glutes': .002}
grow = np.zeros(len(P))
for g_, v_ in GROW.items():
    grow = np.maximum(grow, v_ * np.clip(sdf[g_] / .02 + .5, 0, 1))
for _ in range(60):
    grow = .4 * grow + .6 * (A @ grow)
P += normals(P) * (grow * (1 - soft) * (1.0 if SEX == 'M' else .3))[:, None]

head_y = heads['head'][1]
headmask = np.clip((P[:, 1] - head_y + .015) / .03, 0, 1) * (np.abs(P[:, 0]) < .13)
if LOOK == 'A':  # sculpted, featureless head
    m_ = headmask[:, None]
    for _ in range(500):
        P += (A @ P - P) * .6 * m_
        P -= (A @ P - P) * .57 * m_
else:  # hair with real volume
    top = P[:, 1].max(); z_ = P[:, 2] - heads['head'][2]; ax = np.abs(P[:, 0])
    front = np.clip((z_ - .02) / .07, 0, 1); back = np.clip(-z_ / .07, 0, 1)
    line = top - .068 + front * .030 - back * .075 + np.clip((ax - .05) / .03, 0, 1) * .016
    hair = np.clip((P[:, 1] - line) / .022, 0, 1) * (P[:, 1] > head_y)
    for _ in range(4):
        hair = .4 * hair + .6 * (A @ hair)
    crown = np.clip((P[:, 1] - (top - .06)) / .05, 0, 1)
    P += normals(P) * (hair * (.008 + .014 * crown * (.5 + front)))[:, None]
top4 = np.argsort(-W, axis=1)[:, :4]
w4 = np.take_along_axis(W, top4, axis=1); w4 /= w4.sum(axis=1, keepdims=True)
tris = np.vstack([F[:, [0, 1, 2]], F[:, [0, 2, 3]]])
# shoes are their own shells around each foot, bound to the foot bone
def shoe(pts, nu=48, nv=40):
    zs = pts[:, 2]; z0, z1 = zs.min() - .008, zs.max() + .012
    u = np.linspace(0, 1, nu); cx = np.zeros(nu); hw = np.zeros(nu); top = np.zeros(nu)
    for i, t in enumerate(u):
        near = pts[np.abs(zs - np.clip(z0 + t * (z1 - z0), zs.min() + .012, zs.max() - .015)) < .016]
        cx[i] = (near[:, 0].max() + near[:, 0].min()) / 2; hw[i] = (near[:, 0].max() - near[:, 0].min()) / 2 + .007
        top[i] = near[:, 1].max() + .01
    top = np.minimum(top, np.interp(u, [0, .2, .45, .75, 1], [.095, .105, .09, .062, .045]))
    for arr in (cx, hw, top):
        for _ in range(12):
            arr[1:-1] = (arr[:-2] + 2 * arr[1:-1] + arr[2:]) / 4
    end = np.clip(1 - np.abs(2 * u - 1) ** 5, 0, 1) ** .45
    V_ = []
    for i, t in enumerate(u):
        a_ = np.linspace(0, 2 * np.pi, nv, endpoint=False)
        c_, s_ = np.cos(a_), np.sin(a_)
        x = cx[i] + hw[i] * end[i] * np.sign(c_) * np.abs(c_) ** .7
        yy = np.where(s_ >= 0, .03 + (top[i] - .03) * np.abs(s_) ** .8 * end[i], .03 - .03 * np.abs(s_) ** .35 * (.6 + .4 * end[i]))
        V_ += list(np.stack([x, yy, np.full(nv, z0 + t * (z1 - z0))], axis=1))
    T_ = []
    for i in range(nu - 1):
        for k in range(nv):
            p0, p1, p2, p3 = i * nv + k, i * nv + (k + 1) % nv, (i + 1) * nv + (k + 1) % nv, (i + 1) * nv + k
            T_ += [[p0, p1, p2], [p0, p2, p3]]
    return np.array(V_), np.array(T_)
dom_i = [index[n] for n in dom]
extra = []
for side, s_ in (("L", 1), ("R", -1)):
    sel = np.where((P[:, 0] * s_ > 0) & (P[:, 1] < .088))[0]
    V_, T_ = shoe(P[sel])
    extra.append((V_, T_, index["foot." + side], 1))
    c = P[sel].mean(axis=0)
    w_ = np.clip((.088 - P[sel, 1]) / .03, 0, 1)[:, None]
    P[sel] = c + (P[sel] - c) * (1 - .45 * w_)
if LOOK == 'B':  # eyeballs from the MakeHuman helper meshes
    helpers = {}
    g_ = ""
    for line_ in (MH / "3dobjs/base.obj").read_text().splitlines():
        if line_.startswith("g "):
            g_ = line_[2:].strip()
        elif line_.startswith("f ") and g_ in ("helper-l-eye", "helper-r-eye"):
            helpers.setdefault(g_, []).append([int(x.split("/")[0]) - 1 for x in line_.split()[1:]])
    for quads in helpers.values():
        q_ = np.array(quads); used = np.unique(q_); m_ = np.zeros(used.max() + 1, int); m_[used] = np.arange(len(used))
        q_ = m_[q_]
        extra.append((V[used], np.vstack([q_[:, [0, 1, 2]], q_[:, [0, 2, 3]]]), index["head"], 2))
if SEX == 'F':
    hy = P[:, 1].max(); hz = heads['head'][2]
    near_ = P[(P[:, 1] > hy - .09) & (np.abs(P[:, 0]) < .02)]
    c_ = np.array([0, hy - .055, near_[:, 2].min() - .022])
    th, ph = np.meshgrid(np.linspace(0, np.pi, 24), np.linspace(0, 2 * np.pi, 32, endpoint=False), indexing='ij')
    V_ = c_ + np.stack([.052 * np.sin(th) * np.cos(ph), .050 * np.cos(th), .042 * np.sin(th) * np.sin(ph)], axis=-1).reshape(-1, 3)
    T_ = []
    for i in range(23):
        for k in range(32):
            p0, p1, p2, p3 = i * 32 + k, i * 32 + (k + 1) % 32, (i + 1) * 32 + (k + 1) % 32, (i + 1) * 32 + k
            T_ += [[p0, p1, p2], [p0, p2, p3]]
    extra.append((V_, np.array(T_), index["head"], 3))
part = [0] * len(P)
iris = [1.0] * len(P)
n0 = len(P)
for V_, T_, bone, kind in extra:
    part += [kind] * len(V_)
    if kind == 2:
        c_ = V_.mean(axis=0)
        front_ = c_ + [0, 0, (V_[:, 2] - c_[2]).max()]
        iris += np.round(np.linalg.norm(V_ - front_, axis=1), 4).tolist()
    else:
        iris += [1.0] * len(V_)
    tris = np.vstack([tris, T_ + len(P)])
    P = np.vstack([P, V_])
    k = len(V_)
    top4 = np.vstack([top4, np.tile([bone, 0, 0, 0], (k, 1))])
    w4 = np.vstack([w4, np.tile([1.0, 0, 0, 0], (k, 1))])
    W = np.vstack([W, np.eye(len(names))[[bone] * k]])
    groove = np.concatenate([groove, np.full(k, .05)])
    sdf = {g: np.concatenate([v, np.full(k, -.01)]) for g, v in sdf.items()}
    dom_i += [bone] * k
Path(f"body_{SEX}.json").write_text(json.dumps({
    "p": np.round(P, 5).ravel().tolist(), "n": np.round(pose(P, W, q), 5).ravel().tolist(), "t": tris.ravel().tolist(), "si": top4.ravel().tolist(), "sw": np.round(w4, 4).ravel().tolist(),
    "groove": np.round(groove, 4).tolist(), "sdf": {g: np.round(v, 4).tolist() for g, v in sdf.items()}, "dom": dom_i, "body": n0, "part": part, "iris": iris, "look": LOOK, "sex": SEX, "chest": float(tails["breast.L"][1]),
    "bones": [{"name": n, "parent": index.get(bones[n].get("parent") or "", -1), "head": heads[n].round(5).tolist(), "tail": tails[n].round(5).tolist()} for n in names],
}))
print(len(P), 'verts', len(tris), 'tris', 'labelled', (lab >= 0).mean().round(2), list(sdf))

if __import__('os').environ.get('DBG'):
    reg = (X[:, 2] < -.05) & (np.abs(X[:, 0]) < .09) & (X[:, 1] > 1.15) & (X[:, 1] < 1.38)
    print('back', reg.sum(), __import__('collections').Counter(mus[l]['extras']['muscleId'] if l >= 0 else None for l in lab[reg]), np.percentile(dist[reg], [10, 50, 90]))
    back = (X[:, 2] < -.03) & (vapp == 'chest') & (np.abs(X[:, 0]) < .14)
    print(__import__('collections').Counter(mus[l]['extras']['muscleId'] for l in lab[back]))
