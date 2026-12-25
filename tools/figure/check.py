"""Measures how deep body parts run into each other, and the technique numbers of each lift."""
import json, os, sys
import numpy as np
from scipy.spatial import cKDTree

from paths import OUT

os.chdir(OUT)

d = json.load(open(f'body_{sys.argv[1]}.json'))
poses = json.load(open(sys.argv[2]))
names = [b['name'] for b in d['bones']]
rest = np.array(d['p']).reshape(-1, 3); tri = np.array(d['t']).reshape(-1, 3)
part = np.array(d['part'])
W = np.zeros((len(rest), len(names)))
np.add.at(W, (np.arange(len(rest))[:, None], np.array(d['si']).reshape(-1, 4)), np.array(d['sw']).reshape(-1, 4))
STEMS = {'torso': ('spine', 'root', 'pelvis', 'clavicle', 'shoulder', 'breast', 'neck'), 'uarm': ('upperarm',),
         'farm': ('lowerarm',), 'hand': ('wrist', 'finger', 'metacarpal'), 'thigh': ('upperleg',), 'shin': ('lowerleg',), 'head': ('head',)}
dom = np.array([names[i].split('.')[0].rstrip('0123456789-_') for i in W.argmax(axis=1)])
seg = {}
HIP = next(b['head'][1] for b in d['bones'] if b['name'] == 'upperleg01.L')
for k, stems in STEMS.items():
    m = np.isin(dom, stems) & (part == 0) & ~((np.abs(rest[:, 0]) < .055) & (rest[:, 1] < HIP + .03))
    if k in ('torso', 'head'):
        seg[k] = np.where(m)[0]
    else:
        seg[k + '.L'] = np.where(m & (rest[:, 0] > 0))[0]
        seg[k + '.R'] = np.where(m & (rest[:, 0] < 0))[0]
PAIRS = []
for s in 'LR':
    PAIRS += [('torso', f'thigh.{s}', f'upperleg01.{s}', .13), (f'thigh.{s}', f'shin.{s}', f'knee{s}', .10),
              (f'uarm.{s}', f'farm.{s}', f'elbow{s}', .09), ('torso', f'farm.{s}', None, 0), ('torso', f'hand.{s}', None, 0),
              ('head', f'farm.{s}', None, 0), ('head', f'hand.{s}', None, 0), ('torso', f'uarm.{s}', f'upperarm01.{s}', .17)]
PAIRS.append(('thigh.L', 'thigh.R', 'upperleg01.L', .14))


def normals(P):
    fn = np.cross(P[tri[:, 1]] - P[tri[:, 0]], P[tri[:, 2]] - P[tri[:, 0]])
    n = np.zeros_like(P)
    for k in range(3):
        np.add.at(n, tri[:, k], fn)
    return n / np.maximum(np.linalg.norm(n, axis=1, keepdims=True), 1e-12)


worst = {}
for key, pose in poses.items():
    P = np.array(pose['p']).reshape(-1, 3); N = normals(P); J = {k: np.array(v) for k, v in pose['j'].items()}
    for a, b, joint, skip in PAIRS:
        ia, ib = seg[a], seg[b]
        if joint:
            ia = ia[np.linalg.norm(P[ia] - J[joint], axis=1) > skip]; ib = ib[np.linalg.norm(P[ib] - J[joint], axis=1) > skip]
        if not len(ia) or not len(ib):
            continue
        dist, j = cKDTree(P[ia]).query(P[ib], distance_upper_bound=.07)
        ok = np.isfinite(dist)
        q = ia[j[ok]]
        depth = -np.einsum('ij,ij->i', P[ib[ok]] - P[q], N[q])
        deep = depth[depth > .008]
        if len(deep) > 8:
            ex = key.split(':')[0]; k = f'{ex} {a} x {b}'
            worst[k] = max(worst.get(k, (0, 0)), (round(float(np.percentile(deep, 95)) * 100, 1), len(deep)))
    bar = np.array(pose['bar'])
    near = np.linalg.norm(P[:, 1:] - bar[1:], axis=1)
    body = (part == 0) & (np.abs(P[:, 0]) < .2)
    inbar = int((near[body] < .012).sum())
    if inbar:
        print('bar inside body', key, inbar)
    if key.startswith('squat'):
        print(key, 'bar-midfoot cm', round((bar[2] - (J['foot.L'][2] + .06)) * 100, 1), 'hip-knee height cm', round((J['upperleg01.L'][1] - J['kneeL'][1]) * 100, 1))
    else:
        front = P[(np.abs(P[:, 0]) < .05) & (part == 0)]
        band = front[np.abs(front[:, 1] - bar[1]) < .03]
        print(key, 'bar below neck base cm', round((J['neck01'][1] - bar[1]) * 100, 1), 'clear of body cm', round((bar[2] - band[:, 2].max(initial=-1) - .016) * 100, 1))
        continue
        head = P[seg['head']]
        print(key, 'bar in front of face cm', round((bar[2] - head[np.abs(head[:, 1] - bar[1]) < .05][:, 2].max()) * 100, 1) if (np.abs(head[:, 1] - bar[1]) < .05).any() else '-')
print('penetrations (cm at 95th percentile, vertices):')
for k, v in sorted(worst.items()):
    print(' ', k, v)

if os.environ.get('DBG'):
    pose = poses['latpulldown:0']; P = np.array(pose['p']).reshape(-1, 3); N = normals(P); J = {k: np.array(v) for k, v in pose['j'].items()}
    ia, ib = seg['torso'], seg['thigh.L']
    ia = ia[np.linalg.norm(P[ia] - J['upperleg01.L'], axis=1) > .13]; ib = ib[np.linalg.norm(P[ib] - J['upperleg01.L'], axis=1) > .13]
    dist, j = cKDTree(P[ia]).query(P[ib], distance_upper_bound=.07); ok = np.isfinite(dist); q = ia[j[ok]]
    depth = -np.einsum('ij,ij->i', P[ib[ok]] - P[q], N[q]); m = depth > .008
    print('hip', J['upperleg01.L'].round(2), 'thigh pts', P[ib[ok]][m].mean(0).round(3), 'torso pts', P[q[m]].mean(0).round(3), 'rest', rest[ib[ok]][m].mean(0).round(3), rest[q[m]].mean(0).round(3))
