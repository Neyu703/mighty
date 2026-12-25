"""Writes the job list for the GIF frames of one sex: python frames.py M, then node shot5.cjs frames_M.json M"""
import json
import math
import os
import sys

from paths import OUT

os.chdir(OUT)
sex = sys.argv[1]
times = [(1 - math.cos(math.pi * i / 14)) / 2 for i in range(15)]
jobs = [
    [f"{sex}_g{short}{i:02d}", f'draw("{name}",{t},430)']
    for short, name in (("s", "squat"), ("l", "latpulldown"))
    for i, t in enumerate(times)
]
with open(f"frames_{sex}.json", "w", encoding="utf-8") as file:
    json.dump(jobs, file)
